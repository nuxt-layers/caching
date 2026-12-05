/** @typedef {import('./types.js').Entry} Entry */
/** @typedef {import('./types.js').Provider} Provider */
/** @typedef {import('./types.js').ProviderSelector} Selector */

/** @param {Entry} entry @param {Selector} selector @param {string} key */
function matches(entry, selector, key) {
  return entry.namespace === selector.namespace && entry.scope.tenantId === selector.tenantId
    && (selector.groupId === undefined || entry.scope.groupId === selector.groupId)
    && (selector.subjectId === undefined || entry.scope.subjectId === selector.subjectId)
    && (selector.key === undefined || key === selector.key)
}

/** @param {string} region @param {{maxEntries:number,maxBytes:number,maxEntryBytes:number}} capacity @param {()=>number} now @param {(entry:Entry)=>void} onEviction @returns {Provider} */
export function memoryProvider(region, capacity, now, onEviction) {
  /** @type {Map<string,{entry:Entry,bytes:number,deadline:number,token:string}>} */
  const entries = new Map()
  let generation = crypto.randomUUID()
  let bytes = 0
  let closed = false
  /** @param {string} key */
  function remove(key) {
    const item = entries.get(key)
    if (item) { bytes -= item.bytes; entries.delete(key) }
  }
  function sweep() {
    const time = now()
    for (const [key, item] of entries) {
      if (!Number.isSafeInteger(time) || time < item.entry.validatedAt
        || time >= item.entry.discardAt || performance.now() >= item.deadline) remove(key)
    }
  }
  const timer = setInterval(() => {
    try { sweep() } catch { entries.clear(); bytes = 0; generation = crypto.randomUUID() }
  }, 1000)
  // Node's timer need not keep a terminated consumer alive.
  /** @type {{unref?:()=>void}} */ (/** @type {unknown} */ (timer)).unref?.()
  return {
    region, consistency: 'local',
    snapshot(key) {
      if (closed) throw new Error('closed')
      sweep()
      const item = entries.get(key)
      return { generation, ...(item ? { entry: structuredClone(item.entry), entryToken:item.token } : {}) }
    },
    compareAndStore(key, expected, entryToken, entry) {
      if (closed) return 'unavailable'
      sweep()
      if (expected !== generation || entryToken !== entries.get(key)?.token) return 'superseded'
      const time = now()
      if (!Number.isSafeInteger(time) || time < entry.validatedAt || time >= entry.discardAt) return 'superseded'
      const size = new TextEncoder().encode(JSON.stringify(entry)).length
      if (size > capacity.maxEntryBytes || size > capacity.maxBytes) return 'unavailable'
      const previous = entries.get(key)?.entry
      if (previous && previous.validatedAt > entry.validatedAt) return 'superseded'
      remove(key)
      while (entries.size >= capacity.maxEntries || bytes + size > capacity.maxBytes) {
        const oldest = entries.keys().next()
        if (oldest.done) return 'unavailable'
        const evicted = entries.get(oldest.value)
        if (evicted) onEviction(evicted.entry)
        remove(oldest.value)
      }
      entries.set(key, { entry: structuredClone(entry), bytes: size, deadline: performance.now() + entry.discardAt - time, token:crypto.randomUUID() })
      bytes += size
      return 'stored'
    },
    invalidate(selector) {
      if (closed) throw new Error('closed')
      // An instance-wide generation conservatively fences every outstanding fill;
      // only the authorised selector's entries are removed.
      generation = crypto.randomUUID()
      let removed = 0
      for (const [key, item] of entries) {
        if (matches(item.entry, selector, key)) { remove(key); removed++ }
      }
      return { generation, removed, coverage: 'local' }
    },
    inspect(selector) {
      if (closed) throw new Error('closed')
      sweep()
      let count = 0, size = 0
      for (const [key, item] of entries) {
        if (matches(item.entry, selector, key)) { count++; size += item.bytes }
      }
      return { entries: count, bytes: size, coverage: 'local' }
    },
    close() {
      closed = true; clearInterval(timer); entries.clear(); bytes = 0; generation = crypto.randomUUID()
    }
  }
}
