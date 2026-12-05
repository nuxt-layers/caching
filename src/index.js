import { memoryProvider } from './memory.js'

/** @typedef {import('./index.js').Declaration} Declaration */
/** @typedef {import('./index.js').Caller} Caller */
/** @typedef {import('./index.js').Scope} Scope */
/** @typedef {import('./index.js').Key} Key */
/** @typedef {import('./index.js').Selector} Selector */
/** @typedef {import('./index.js').Resource} Resource */
/** @typedef {import('./index.js').Policy} Policy */
/** @typedef {import('./index.js').Failure} Failure */
/** @typedef {import('./index.js').Action} Action */
/** @typedef {import('./index.js').SourceEvidence} Evidence */
/** @typedef {import('./index.js').ProviderSelector} ProviderSelector */
/** @typedef {import('./index.js').Json} Json */
/** @typedef {import('./index.js').AuditEvent} AuditEvent */
/** @typedef {{caller:Caller,declaration:Declaration,scope:Scope,resource:Resource,policy:Policy,key:string,inputs:Readonly<Record<string,string>>}} Context */
/** @typedef {{context:Context,generation:string,key:Key,deadline:number}} TicketState */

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
/** @param {unknown} value @param {number} [depth] @returns {value is Json} */
function jsonValue(value, depth = 0) {
  if (depth > 32) return false
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return true
  if (typeof value === 'number') return Number.isFinite(value)
  if (typeof value !== 'object') return false
  if (Array.isArray(value)) return value.length <= 4096 && value.every(v => jsonValue(v, depth + 1))
  if (Object.getPrototypeOf(value) !== Object.prototype && Object.getPrototypeOf(value) !== null) return false
  const fields = Object.entries(value)
  return fields.length <= 4096 && fields.every(([k,v]) => k.length <= 256 && jsonValue(v, depth + 1))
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
 * @param {import('./index.js').Options<Event>} options
 * @returns {import('./index.js').Caching<Event>}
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
      || ((d.maxStaleMs ?? 0) > 0 && d.classification !== 'public')) throw new TypeError('invalid cache declaration')
    declarations.set(d.namespace, Object.freeze({ ...d, keyFields: Object.freeze([...d.keyFields]) }))
  }
  const now = options.now ?? Date.now
  const provider = options.provider ?? memoryProvider(options.region, capacity, now)
  if (provider.region !== options.region) throw new TypeError('cache region mismatch')
  // Distributed coherence has not been independently qualified. Do not infer it
  // from an adapter's self-description.
  let closed = false
  /** @type {WeakMap<object,TicketState>} */
  const tickets = new WeakMap()
  /** @param {string} namespace @param {string} operation @param {string} status */
  function signal(namespace, operation, status) {
    try { void Promise.resolve(options.diagnostic?.({ namespace, operation, status })).catch(() => {}) } catch {}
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
    if (!await allowed(caller,action,resource)) return fail('rejected','access-denied')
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
      (selector.subjectId !== undefined && !id(selector.subjectId))) return fail('rejected','invalid-selector')
    const caller = await callerFor(event)
    if (!caller) return fail('rejected','access-denied')
    const resource = { namespace:declaration.namespace,owner:declaration.owner,tenantId:caller.tenantId,
      ...(selector.groupId !== undefined ? {groupId:selector.groupId}:{}),
      ...(selector.subjectId !== undefined ? {subjectId:selector.subjectId}:{}) }
    if (!await allowed(caller,action,resource)) return fail('rejected','access-denied')
    return { caller,declaration,resource }
  }
  /** @param {AuditEvent} e */
  async function audit(e) {
    try { return (await options.audit?.(e))?.acknowledged === true } catch { return false }
  }
  /** @param {Caller} caller @param {Resource} resource @param {'caching.invalidate'|'caching.purge'} action @param {ProviderSelector} selector @returns {Promise<import('./index.js').Invalidation>} */
  async function remove(caller, resource, action, selector) {
    const correlationId = crypto.randomUUID()
    /** @type {AuditEvent} */
    const evidence = { action,phase:'requested',namespace:resource.namespace,tenantId:caller.tenantId,actorId:caller.subjectId,correlationId,
      ...(selector.groupId !== undefined ? {groupId:selector.groupId}:{}),
      ...(selector.subjectId !== undefined ? {subjectId:selector.subjectId}:{}) }
    const requested = await audit(evidence)
    // Erasure and invalidation must not be prevented by an unavailable evidence sink.
    if (!await allowed(caller,action,resource)) return fail('rejected','access-denied')
    try {
      const result = await provider.invalidate(selector)
      const status = result.coverage === 'local' ? 'completed' : 'uncertain'
      const recorded = await audit({...evidence,phase:'outcome',outcome:status})
      signal(resource.namespace,action,status)
      return {status,generation:result.generation,removed:result.removed,coverage:result.coverage,
        audit:requested && recorded ? 'acknowledged':'unconfirmed',correlationId}
    } catch {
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
        if (c.declaration.consistency !== 'local' || provider.consistency !== 'local') return fail('unavailable','unsupported-consistency')
        const result = await provider.inspect({namespace:c.declaration.namespace,tenantId:scope.tenantId,groupId:scope.groupId,
          ...(scope.subjectId ? {subjectId:scope.subjectId}:{})})
        if (!await allowed(c.caller,'caching.inspect',c.resource)) return fail('rejected','access-denied')
        return {status:'available',...result,region:provider.region,maxTtlMs:Math.min(p.maxTtlMs,c.declaration.maxTtlMs),
          maxStaleMs:Math.min(p.maxStaleMs,c.declaration.maxStaleMs ?? 0)}
      } catch { return fail('unavailable','provider-or-context-unavailable') }
    },
    async lookup(event, request) {
      try {
        const c = await context(event,request,'caching.lookup')
        if ('status' in c) return c
        const first = await provider.snapshot(c.key)
        const entry = first.entry
        if (!entry) { signal(c.declaration.namespace,'lookup','miss'); return fail('miss','absent') }
        const source = await current(c)
        if (!source) return fail('unavailable','source-unqualified')
        if (!await stillAllowed(c,'caching.lookup')) return fail('rejected','access-denied')
        const last = await provider.snapshot(c.key)
        if (closed || first.generation !== last.generation || JSON.stringify(entry) !== JSON.stringify(last.entry)) return fail('invalidated','changed-during-read')
        const time = now()
        if (!integer(time,0,Number.MAX_SAFE_INTEGER) || !evidenceValid(entry) || time < entry.validatedAt || source.validatedAt > time
          || entry.version !== source.version || entry.policyRevision !== c.policy.revision || entry.region !== c.policy.region
          || entry.namespace !== c.declaration.namespace || JSON.stringify(entry.scope) !== JSON.stringify(c.scope)) return fail('miss','unqualified-copy')
        const effectiveExpiry = Math.min(entry.expiresAt,entry.validatedAt + ttl(c))
        if (time >= Math.min(entry.discardAt,effectiveExpiry + stale(c))) return fail('miss','expired')
        const value = JSON.parse(entry.payload)
        if (!jsonValue(value) || !c.declaration.validate(value)) return fail('miss','invalid-copy')
        const status = time < effectiveExpiry ? 'hit' : 'stale-permitted'
        signal(c.declaration.namespace,'lookup',status)
        return {status,value,version:entry.version,validatedAt:entry.validatedAt,expiresAt:effectiveExpiry,ageMs:time-entry.validatedAt,scope:{...c.scope}}
      } catch { return fail('unavailable','provider-or-context-unavailable') }
    },
    async beginFill(event, request) {
      try {
        const c = await context(event,request,'caching.fill')
        if ('status' in c) return c
        const snapshot = await provider.snapshot(c.key)
        const ticket = Object.freeze({})
        tickets.set(ticket,{context:c,generation:snapshot.generation,key:{namespace:c.declaration.namespace,groupId:c.scope.groupId,inputs:{...c.inputs}},
          deadline:performance.now()+ttl(c)})
        return {status:'ready',ticket}
      } catch { return fail('unavailable','provider-or-context-unavailable') }
    },
    async store(event,ticket,evidence,value,ttlMs) {
      try {
        const state = tickets.get(ticket)
        if (!state) return fail('rejected','invalid-ticket')
        tickets.delete(ticket)
        if (performance.now() >= state.deadline) return fail('superseded','expired-ticket')
        const c = await context(event,state.key,'caching.fill')
        if ('status' in c) return c
        if (c.key !== state.context.key || c.caller.subjectId !== state.context.caller.subjectId || c.policy.revision !== state.context.policy.revision)
          return fail('rejected','context-changed')
        if (!integer(ttlMs,1,ttl(c)) || !evidenceValid(evidence) || !jsonValue(value) || !c.declaration.validate(value))
          return fail('rejected','invalid-fill')
        const payload = JSON.stringify(value)
        if (new TextEncoder().encode(payload).length > capacity.maxEntryBytes) return fail('rejected','entry-too-large')
        const source = await current(c)
        if (!source) return fail('unavailable','source-unqualified')
        if (source.version !== evidence.version || source.validatedAt < evidence.validatedAt) return fail('superseded','source-changed')
        if (!await stillAllowed(c,'caching.fill')) return fail('rejected','access-denied')
        const time = now(), expiresAt = evidence.validatedAt+ttlMs, discardAt = expiresAt+stale(c)
        if (!integer(time,0,Number.MAX_SAFE_INTEGER) || evidence.validatedAt > time || source.validatedAt > time || time >= expiresAt || closed)
          return fail('rejected','invalid-freshness')
        const result = await provider.compareAndStore(c.key,state.generation,{scope:c.scope,namespace:c.declaration.namespace,
          version:evidence.version,validatedAt:evidence.validatedAt,expiresAt,discardAt,policyRevision:c.policy.revision,region:c.policy.region,payload})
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
    async close() { closed = true; await provider.close() }
  }
}
