import { memoryProvider } from './memory.js'

/** @typedef {import('./types.js').Declaration} Declaration */
/** @typedef {import('./types.js').Caller} Caller */
/** @typedef {import('./types.js').Scope} Scope */
/** @typedef {import('./types.js').Key} Key */
/** @typedef {import('./types.js').Selector} Selector */
/** @typedef {import('./types.js').Resource} Resource */
/** @typedef {import('./types.js').Policy} Policy */
/** @typedef {import('./types.js').Failure} Failure */
/** @typedef {import('./types.js').Action} Action */
/** @typedef {import('./types.js').SourceEvidence} Evidence */
/** @typedef {import('./types.js').ProviderSelector} ProviderSelector */
/** @typedef {import('./types.js').Json} Json */
/** @typedef {import('./types.js').AuditEvent} AuditEvent */
/** @typedef {{caller:Caller,declaration:Declaration,scope:Scope,resource:Resource,policy:Policy,key:string,inputs:Readonly<Record<string,string>>}} Context */
/** @typedef {{context:Context,generation:string,entryToken?:string,key:Key,deadline:number}} TicketState */

const MAX_TTL = 86_400_000
/** @param {unknown} value @returns {value is string} */
const id = value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(value)
/** @param {unknown} value @param {number} min @param {number} max @returns {value is number} */
const integer = (value, min, max) => typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max
/** @param {Failure['status']} status @param {string} reason @returns {Failure} */
const fail = (status, reason) => ({ status, reason })
/** @param {unknown} value @returns {value is Evidence} */
function evidenceValid(value) {
  if (!value || typeof value !== 'object') return false
  const e = /** @type {Evidence} */ (value)
  return id(e.version) && integer(e.validatedAt, 0, Number.MAX_SAFE_INTEGER - MAX_TTL)
}
/** @param {unknown} value @param {number} [depth] @param {{remaining:number}} [budget] @returns {value is Json} */
function jsonValue(value, depth = 0, budget = {remaining:65536}) {
  if (depth > 32 || --budget.remaining < 0) return false
  if (typeof value === 'string') { budget.remaining -= value.length; return budget.remaining >= 0 }
  if (value === null || typeof value === 'boolean') return true
  if (typeof value === 'number') return Number.isFinite(value)
  if (typeof value !== 'object') return false
  if (Array.isArray(value)) return value.length <= 4096 && value.every(v => jsonValue(v, depth + 1, budget))
  if (Object.getPrototypeOf(value) !== Object.prototype && Object.getPrototypeOf(value) !== null) return false
  const fields = Object.entries(value)
  return fields.length <= 4096 && fields.every(([k,v]) => { budget.remaining -= k.length; return k.length <= 256 && budget.remaining >= 0 && jsonValue(v, depth + 1, budget) })
}
/** @param {string} value */
async function digest(value) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('')
}
/** @param {Policy} p */
function validPolicy(p) {
  return p?.allowed === true && id(p.revision) && id(p.region)
    && integer(p.maxTtlMs, 1, MAX_TTL) && integer(p.maxStaleMs, 0, MAX_TTL)
}

/**
 * @template Event
 * @param {import('./types.js').Options<Event>} options
 * @returns {import('./types.js').Caching<Event>}
 */
export function composeCaching(options) {
  if (!id(options.region) || !Array.isArray(options.declarations) || options.declarations.length > 128
    || typeof options.resolveCaller !== 'function' || typeof options.decide !== 'function'
    || typeof options.policy !== 'function' || typeof options.source !== 'function') throw new TypeError('invalid caching composition')
  const capacity = Object.freeze({ ...(options.capacity ?? { maxEntries: 512, maxBytes: 8_388_608, maxEntryBytes: 65_536 }) })
  if (!integer(capacity.maxEntries, 1, 10000) || !integer(capacity.maxBytes, 1, 67_108_864)
    || !integer(capacity.maxEntryBytes, 1, capacity.maxBytes)) throw new TypeError('invalid caching capacity')
  /** @type {Map<string,Declaration>} */
  const declarations = new Map()
  for (const d of options.declarations) {
    if (!id(d.namespace) || !id(d.owner) || typeof d.purpose !== 'string' || !d.purpose.trim() || d.purpose.length > 256
      || !['public','non-sensitive'].includes(d.classification) || !['group','subject'].includes(d.audience)
      || !['local','distributed'].includes(d.consistency) || typeof d.validate !== 'function'
      || !Array.isArray(d.keyFields) || d.keyFields.length < 1 || d.keyFields.length > 32 || !d.keyFields.every(id)
      || new Set(d.keyFields).size !== d.keyFields.length || declarations.has(d.namespace)
      || !integer(d.maxTtlMs, 1, MAX_TTL) || !integer(d.maxStaleMs ?? 0, 0, MAX_TTL)
      || ((d.maxStaleMs ?? 0) > 0 && d.classification !== 'public') || d.maxTtlMs + (d.maxStaleMs ?? 0) > MAX_TTL) throw new TypeError('invalid cache declaration')
    declarations.set(d.namespace, Object.freeze({ ...d, keyFields: Object.freeze([...d.keyFields]) }))
  }
  const wall = options.now ?? Date.now
  let anchor = 0, anchorMono = performance.now()
  function now() {
    const raw = wall()
    if (!integer(raw,0,Number.MAX_SAFE_INTEGER)) return NaN
    const mono = performance.now()
    const floor = anchor + Math.floor(mono-anchorMono)
    if (raw > floor) { anchor = raw; anchorMono = mono; return raw }
    return floor
  }
  // Only per-instance aggregates, with bounded cardinality and an idle lifetime.
  /** @type {Map<string,{namespace:string,scope:Scope,until:number,counts:Record<keyof import('./types.js').Counts,number>}>} */
  const stats = new Map()
  const emptyCounts = () => ({hit:0,miss:0,stale:0,invalidated:0,stored:0,superseded:0,rejected:0,unavailable:0,evicted:0})
  /** @param {string} namespace @param {Scope} scope */
  const statKey = (namespace,scope) => JSON.stringify([namespace,scope.tenantId,scope.groupId,scope.subjectId])
  function sweepStats() {
    const mono = performance.now()
    for (const [key,row] of stats) if (row.until <= mono) stats.delete(key)
  }
  /** @param {string} namespace @param {Scope} scope @param {keyof import('./types.js').Counts} kind */
  function count(namespace,scope,kind) {
    sweepStats()
    const key = statKey(namespace,scope)
    let row = stats.get(key)
    if (!row) {
      if (stats.size >= capacity.maxEntries) {
        const oldest = stats.keys().next()
        if (!oldest.done) stats.delete(oldest.value)
      }
      row = {namespace,scope:{...scope},until:0,counts:emptyCounts()}
      stats.set(key,row)
    }
    row.until = performance.now()+3600000
    row.counts[kind] = Math.min(Number.MAX_SAFE_INTEGER,row.counts[kind]+1)
  }
  /** @param {ProviderSelector} selector */
  function clearStats(selector) {
    for (const [key,row] of stats) if (row.namespace === selector.namespace && row.scope.tenantId === selector.tenantId
      && (selector.groupId === undefined || row.scope.groupId === selector.groupId)
      && (selector.subjectId === undefined || row.scope.subjectId === selector.subjectId)) stats.delete(key)
  }
  const provider = options.provider ?? memoryProvider(options.region,capacity,now,entry => count(entry.namespace,entry.scope,'evicted'))
  const statsTimer = setInterval(() => { sweepStats(); sweepTickets() },1000)
  /** @type {{unref?:()=>void}} */ (/** @type {unknown} */ (statsTimer)).unref?.()
  if (provider.region !== options.region) { clearInterval(statsTimer); throw new TypeError('cache region mismatch') }
  // Distributed coherence has not been independently qualified. Do not infer it
  // from an adapter's self-description.
  let closed = false
  let unsafe = false
  /** @type {Map<object,TicketState>} */
  const tickets = new Map()
  const invalidatedTickets = new WeakSet()
  const ticketCapacity = Math.min(capacity.maxEntries,512)
  function sweepTickets() {
    const mono = performance.now()
    for (const [ticket,state] of tickets) if (state.deadline <= mono) {
      tickets.delete(ticket); invalidatedTickets.add(ticket)
    }
  }
  /** @param {ProviderSelector} selector */
  function clearTickets(selector) {
    for (const [ticket,state] of tickets) {
      const c = state.context
      if (c.declaration.namespace === selector.namespace && c.scope.tenantId === selector.tenantId &&
        (selector.groupId === undefined || c.scope.groupId === selector.groupId) &&
        (selector.subjectId === undefined || c.scope.subjectId === selector.subjectId) &&
        (selector.key === undefined || c.key === selector.key)) {
        tickets.delete(ticket); invalidatedTickets.add(ticket)
      }
    }
  }
  let diagnosticInFlight = 0
  /** @param {string} namespace @param {string} operation @param {string} status */
  function signal(namespace, operation, status) {
    if (!options.diagnostic || diagnosticInFlight >= 8) return
    diagnosticInFlight++
    try {
      void Promise.resolve(options.diagnostic({namespace,operation,status})).catch(() => {}).finally(() => { diagnosticInFlight-- })
    } catch { diagnosticInFlight-- }
  }
  /** @param {Event} event @returns {Promise<Caller|null>} */
  async function callerFor(event) {
    const c = await options.resolveCaller(event)
    return c && id(c.tenantId) && (c.subjectId === null || id(c.subjectId)) && id(c.assurance) ? { ...c } : null
  }
  /** @param {Caller} caller @param {Action} action @param {Resource} resource */
  async function allowed(caller, action, resource) {
    return (await options.decide(caller, action, resource))?.allowed === true
  }
  /** @param {Event} event @param {Key} request @param {Action} action @returns {Promise<Context|Failure>} */
  async function context(event, request, action) {
    if (closed) return fail('unavailable','closed')
    if (unsafe && action !== 'caching.invalidate') return fail('unavailable','invalidation-uncertain')
    const declaration = declarations.get(request?.namespace)
    if (!declaration || !id(request.groupId) || !request.inputs || typeof request.inputs !== 'object') return fail('rejected','invalid-key')
    if (declaration.consistency !== 'local' || provider.consistency !== 'local') return fail('unavailable','unsupported-consistency')
    const caller = await callerFor(event)
    if (!caller || (declaration.audience === 'subject' && caller.subjectId === null)) return fail('rejected','access-denied')
    const fields = Object.keys(request.inputs)
    if (fields.length !== declaration.keyFields.length || !declaration.keyFields.every(k => Object.hasOwn(request.inputs,k) &&
      typeof request.inputs[k] === 'string' && request.inputs[k].length <= 512)) return fail('rejected','invalid-key')
    const inputs = Object.freeze(Object.fromEntries(declaration.keyFields.map(k => [k,request.inputs[k]])))
    const scope = Object.freeze({ tenantId: caller.tenantId, groupId: request.groupId, subjectId: declaration.audience === 'subject' ? caller.subjectId : null })
    const key = await digest(JSON.stringify([declaration.namespace,declaration.owner,scope.tenantId,scope.groupId,scope.subjectId,Object.entries(inputs)]))
    const resource = Object.freeze({ namespace: declaration.namespace, owner: declaration.owner, ...scope, key })
    if (!await allowed(caller,action,resource)) {
      if (action === 'caching.invalidate') await deniedAudit(caller,action,resource)
      return fail('rejected','access-denied')
    }
    const policy = await options.policy(caller,declaration,scope)
    if (!validPolicy(policy) || policy.region !== provider.region) return fail('rejected','policy-denied')
    return { caller,declaration,scope,resource,policy:{...policy},key,inputs }
  }
  /** @param {Context} c @param {Action} action */
  async function stillAllowed(c, action) {
    const p = await options.policy(c.caller,c.declaration,c.scope)
    return validPolicy(p) && p.region === c.policy.region && p.revision === c.policy.revision
      && p.maxTtlMs === c.policy.maxTtlMs && p.maxStaleMs === c.policy.maxStaleMs
      && await allowed(c.caller,action,c.resource)
  }
  /** @param {Context} c */
  const ttl = c => Math.min(c.declaration.maxTtlMs,c.policy.maxTtlMs)
  /** @param {Context} c */
  const stale = c => Math.min(c.declaration.maxStaleMs ?? 0,c.policy.maxStaleMs)
  /** @param {Context} c */
  async function current(c) {
    const e = await options.source(c.declaration,c.scope,c.inputs)
    return evidenceValid(e) ? e : null
  }
  /** @param {Event} event @param {Selector} selector @param {Action} action */
  async function scoped(event, selector, action) {
    const declaration = declarations.get(selector?.namespace)
    if (closed) return fail('unavailable','closed')
    if (!declaration || (selector.groupId !== undefined && !id(selector.groupId)) ||
      (selector.subjectId !== undefined && (!id(selector.subjectId) || declaration.audience !== 'subject'))) return fail('rejected','invalid-selector')
    const caller = await callerFor(event)
    if (!caller) return fail('rejected','access-denied')
    const resource = { namespace:declaration.namespace,owner:declaration.owner,tenantId:caller.tenantId,
      ...(selector.groupId !== undefined ? {groupId:selector.groupId}:{}),
      ...(selector.subjectId !== undefined ? {subjectId:selector.subjectId}:{}) }
    if (!await allowed(caller,action,resource)) {
      if (action === 'caching.inspect' || action === 'caching.purge') await deniedAudit(caller,action,resource)
      return fail('rejected','access-denied')
    }
    return { caller,declaration,resource }
  }
  /** @param {AuditEvent} e */
  async function audit(e) {
    if (!options.audit) return false
    /** @type {ReturnType<typeof setTimeout>|undefined} */
    let timer
    try {
      const timeout = new Promise(resolve => { timer = setTimeout(() => resolve({acknowledged:false}),1000) })
      const result = await Promise.race([options.audit(e),timeout])
      return !!result && typeof result === 'object' && 'acknowledged' in result && result.acknowledged === true
    } catch { return false }
    finally { if (timer !== undefined) clearTimeout(timer) }
  }
  /** @param {Caller} caller @param {'caching.inspect'|'caching.invalidate'|'caching.purge'} action @param {Resource} resource */
  async function deniedAudit(caller,action,resource) {
    await audit({action,phase:'outcome',namespace:resource.namespace,tenantId:caller.tenantId,actorId:caller.subjectId,
      correlationId:crypto.randomUUID(),outcome:'rejected',
      ...(resource.groupId !== undefined ? {groupId:resource.groupId}:{}),
      ...(typeof resource.subjectId === 'string' ? {subjectId:resource.subjectId}:{})})
  }
  /** @param {Caller} caller @param {Resource} resource @param {'caching.invalidate'|'caching.purge'} action @param {ProviderSelector} selector @returns {Promise<import('./types.js').Invalidation>} */
  async function remove(caller, resource, action, selector) {
    const correlationId = crypto.randomUUID()
    /** @type {AuditEvent} */
    const evidence = { action,phase:'requested',namespace:resource.namespace,tenantId:caller.tenantId,actorId:caller.subjectId,correlationId,
      ...(selector.groupId !== undefined ? {groupId:selector.groupId}:{}),
      ...(selector.subjectId !== undefined ? {subjectId:selector.subjectId}:{}) }
    const requested = await audit(evidence)
    // Erasure and invalidation must not be prevented by an unavailable evidence sink.
    if (!await allowed(caller,action,resource)) {
      await audit({...evidence,phase:'outcome',outcome:'rejected'})
      return fail('rejected','access-denied')
    }
    clearTickets(selector)
    clearStats(selector)
    try {
      const result = await provider.invalidate(selector)
      const status = result.coverage === 'local' ? 'completed' : 'uncertain'
      if (status === 'uncertain') unsafe = true
      const recorded = await audit({...evidence,phase:'outcome',outcome:status})
      signal(resource.namespace,action,status)
      return {status,generation:result.generation,removed:result.removed,coverage:result.coverage,
        audit:requested && recorded ? 'acknowledged':'unconfirmed',correlationId}
    } catch {
      unsafe = true
      const recorded = await audit({...evidence,phase:'outcome',outcome:'uncertain'})
      signal(resource.namespace,action,'uncertain')
      return {status:'uncertain',coverage:'uncertain',audit:requested && recorded ? 'acknowledged':'unconfirmed',correlationId}
    }
  }
  return {
    async describe(event, selector) {
      try {
        const c = await scoped(event,selector,'caching.inspect')
        if ('status' in c) return c
        // Inspect is deliberately restricted to an exact group. Subject-specific
        // aggregates require an explicitly authorised subject selector.
        if (!id(selector.groupId) || (c.declaration.audience === 'subject' && !id(selector.subjectId))) return fail('rejected','invalid-selector')
        const scope = { tenantId:c.caller.tenantId,groupId:selector.groupId,subjectId:selector.subjectId ?? null }
        const p = await options.policy(c.caller,c.declaration,scope)
        if (!validPolicy(p) || p.region !== provider.region) return fail('rejected','policy-denied')
        if (unsafe) return fail('unavailable','invalidation-uncertain')
        if (c.declaration.consistency !== 'local' || provider.consistency !== 'local') return fail('unavailable','unsupported-consistency')
        const result = await provider.inspect({namespace:c.declaration.namespace,tenantId:scope.tenantId,groupId:scope.groupId,
          ...(scope.subjectId ? {subjectId:scope.subjectId}:{})})
        if (!await allowed(c.caller,'caching.inspect',c.resource)) return fail('rejected','access-denied')
        sweepStats()
        return {status:'available',...result,counts:{...(stats.get(statKey(c.declaration.namespace,scope))?.counts ?? emptyCounts())},region:provider.region,maxTtlMs:Math.min(p.maxTtlMs,c.declaration.maxTtlMs),
          maxStaleMs:Math.min(p.maxStaleMs,c.declaration.maxStaleMs ?? 0)}
      } catch { return fail('unavailable','provider-or-context-unavailable') }
    },
    async lookup(event, request) {
      try {
        const c = await context(event,request,'caching.lookup')
        if ('status' in c) return c
        const first = await provider.snapshot(c.key)
        const entry = first.entry
        if (!entry) { count(c.declaration.namespace,c.scope,'miss'); signal(c.declaration.namespace,'lookup','miss'); return fail('miss','absent') }
        const source = await current(c)
        if (!source) { count(c.declaration.namespace,c.scope,'unavailable'); return fail('unavailable','source-unqualified') }
        if (!await stillAllowed(c,'caching.lookup')) return fail('rejected','access-denied')
        const last = await provider.snapshot(c.key)
        if (closed || unsafe || first.generation !== last.generation || first.entryToken !== last.entryToken || JSON.stringify(entry) !== JSON.stringify(last.entry)) { count(c.declaration.namespace,c.scope,'invalidated'); return fail('invalidated','changed-during-read') }
        const time = now()
        if (!integer(time,0,Number.MAX_SAFE_INTEGER) || !evidenceValid(entry) || time < entry.validatedAt || source.validatedAt > time
          || source.validatedAt < entry.validatedAt || !integer(entry.expiresAt,entry.validatedAt+1,entry.validatedAt+MAX_TTL)
          || !integer(entry.discardAt,entry.expiresAt,entry.validatedAt+MAX_TTL)
          || entry.version !== source.version || entry.policyRevision !== c.policy.revision || entry.region !== c.policy.region
          || entry.namespace !== c.declaration.namespace || JSON.stringify(entry.scope) !== JSON.stringify(c.scope)) { count(c.declaration.namespace,c.scope,'miss'); return fail('miss','unqualified-copy') }
        const effectiveExpiry = Math.min(entry.expiresAt,entry.validatedAt + ttl(c))
        if (time >= Math.min(entry.discardAt,effectiveExpiry + stale(c))) { count(c.declaration.namespace,c.scope,'miss'); return fail('miss','expired') }
        if (typeof entry.payload !== 'string' || entry.payload.length > capacity.maxEntryBytes) return fail('miss','invalid-copy')
        const value = JSON.parse(entry.payload)
        if (!jsonValue(value,0,{remaining:capacity.maxEntryBytes}) || !c.declaration.validate(value)) { count(c.declaration.namespace,c.scope,'miss'); return fail('miss','invalid-copy') }
        const status = time < effectiveExpiry ? 'hit' : 'stale-permitted'
        count(c.declaration.namespace,c.scope,status === 'hit' ? 'hit':'stale')
        signal(c.declaration.namespace,'lookup',status)
        return {status,value,version:entry.version,validatedAt:entry.validatedAt,expiresAt:effectiveExpiry,ageMs:time-entry.validatedAt,scope:{...c.scope}}
      } catch { return fail('unavailable','provider-or-context-unavailable') }
    },
    async beginFill(event, request) {
      try {
        const c = await context(event,request,'caching.fill')
        if ('status' in c) return c
        const snapshot = await provider.snapshot(c.key)
        if (closed || unsafe) return fail('unavailable','invalidation-uncertain')
        sweepTickets()
        if (tickets.size >= ticketCapacity) return fail('unavailable','fill-capacity')
        const ticket = Object.freeze({})
        tickets.set(ticket,{context:c,generation:snapshot.generation,entryToken:snapshot.entryToken,key:{namespace:c.declaration.namespace,groupId:c.scope.groupId,inputs:{...c.inputs}},
          deadline:performance.now()+ttl(c)})
        return {status:'ready',ticket}
      } catch { return fail('unavailable','provider-or-context-unavailable') }
    },
    async store(event,ticket,evidence,value,ttlMs) {
      try {
        if (closed || unsafe) return fail('unavailable',closed ? 'closed':'invalidation-uncertain')
        if (invalidatedTickets.has(ticket)) { invalidatedTickets.delete(ticket); return fail('superseded','invalidated-ticket') }
        const state = tickets.get(ticket)
        if (!state) return fail('rejected','invalid-ticket')
        tickets.delete(ticket)
        if (performance.now() >= state.deadline) return fail('superseded','expired-ticket')
        const c = await context(event,state.key,'caching.fill')
        if ('status' in c) return c
        if (c.key !== state.context.key || c.caller.subjectId !== state.context.caller.subjectId || c.policy.revision !== state.context.policy.revision)
          return fail('rejected','context-changed')
        if (!integer(ttlMs,1,ttl(c)) || !evidenceValid(evidence) || !jsonValue(value,0,{remaining:capacity.maxEntryBytes}))
          return fail('rejected','invalid-fill')
        const payload = JSON.stringify(value)
        const copy = JSON.parse(payload)
        if (!jsonValue(copy,0,{remaining:capacity.maxEntryBytes}) || !c.declaration.validate(copy)) return fail('rejected','invalid-fill')
        if (new TextEncoder().encode(payload).length > capacity.maxEntryBytes) return fail('rejected','entry-too-large')
        const source = await current(c)
        if (!source) return fail('unavailable','source-unqualified')
        if (source.version !== evidence.version || source.validatedAt < evidence.validatedAt) return fail('superseded','source-changed')
        if (!await stillAllowed(c,'caching.fill')) return fail('rejected','access-denied')
        const time = now(), expiresAt = evidence.validatedAt+ttlMs, discardAt = expiresAt+stale(c)
        if (!integer(time,0,Number.MAX_SAFE_INTEGER) || evidence.validatedAt > time || source.validatedAt > time || time >= expiresAt || closed || unsafe)
          return fail('rejected','invalid-freshness')
        const result = await provider.compareAndStore(c.key,state.generation,state.entryToken,{scope:c.scope,namespace:c.declaration.namespace,
          version:evidence.version,validatedAt:evidence.validatedAt,expiresAt,discardAt,policyRevision:c.policy.revision,region:c.policy.region,payload})
        count(c.declaration.namespace,c.scope,result)
        signal(c.declaration.namespace,'store',result)
        return result === 'stored' ? {status:'stored',version:evidence.version,generation:state.generation,expiresAt} : fail(result,'provider-store')
      } catch { return fail('unavailable','provider-or-context-unavailable') }
    },
    async invalidate(event,request) {
      try {
        const c = await context(event,request,'caching.invalidate')
        if ('status' in c) return c
        return await remove(c.caller,c.resource,'caching.invalidate',{namespace:c.declaration.namespace,tenantId:c.scope.tenantId,groupId:c.scope.groupId,key:c.key,
          ...(c.scope.subjectId ? {subjectId:c.scope.subjectId}:{})})
      } catch { return fail('unavailable','provider-or-context-unavailable') }
    },
    async purge(event,selector) {
      try {
        const c = await scoped(event,selector,'caching.purge')
        if ('status' in c) return c
        return await remove(c.caller,c.resource,'caching.purge',{namespace:c.declaration.namespace,tenantId:c.caller.tenantId,
          ...(selector.groupId !== undefined ? {groupId:selector.groupId}:{}),
          ...(selector.subjectId !== undefined ? {subjectId:selector.subjectId}:{})})
      } catch { return fail('unavailable','provider-or-context-unavailable') }
    },
    async close() { closed = true; clearInterval(statsTimer); stats.clear(); tickets.clear(); await provider.close() }
  }
}
