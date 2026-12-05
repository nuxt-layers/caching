export type Awaitable<T> = T | Promise<T>
export type Json = null | boolean | number | string | Json[] | { [key: string]: Json }
export interface Caller { tenantId: string; subjectId: string | null; assurance: string }
export interface Scope { tenantId: string; groupId: string; subjectId: string | null }
export interface Declaration {
  namespace: string; owner: string; purpose: string; classification: 'public' | 'non-sensitive'
  audience: 'group' | 'subject'; keyFields: readonly string[]; maxTtlMs: number; maxStaleMs?: number
  consistency: 'local' | 'distributed'; validate(value: Json): boolean
}
export interface Key { namespace: string; groupId: string; inputs: Record<string, string> }
export interface Selector { namespace: string; groupId?: string; subjectId?: string }
export interface Resource { namespace: string; owner: string; tenantId: string; groupId?: string; subjectId?: string | null; key?: string }
export type Action = 'caching.lookup' | 'caching.fill' | 'caching.invalidate' | 'caching.purge' | 'caching.inspect'
export interface Policy { allowed: boolean; revision: string; region: string; maxTtlMs: number; maxStaleMs: number }
export interface SourceEvidence { version: string; validatedAt: number }
export interface Entry {
  scope: Scope; namespace: string; version: string; policyRevision: string; region: string
  validatedAt: number; expiresAt: number; discardAt: number; payload: string
}
export interface ProviderSnapshot { generation: string; entryToken?: string; entry?: Entry }
export interface ProviderSelector { namespace: string; tenantId: string; groupId?: string; subjectId?: string; key?: string }
export interface Provider {
  readonly region: string
  readonly consistency: 'local' | 'distributed'
  snapshot(key: string): Awaitable<ProviderSnapshot>
  compareAndStore(key: string, generation: string, entryToken: string | undefined, entry: Entry): Awaitable<'stored' | 'superseded' | 'unavailable'>
  invalidate(selector: ProviderSelector): Awaitable<{ generation: string; removed: number; coverage: 'local' | 'uncertain' }>
  inspect(selector: ProviderSelector): Awaitable<{ entries: number; bytes: number; coverage: 'local' | 'uncertain' }>
  close(): Awaitable<void>
}
export interface AuditEvent {
  action: 'caching.invalidate' | 'caching.purge' | 'caching.inspect'; phase: 'requested' | 'outcome'
  namespace: string; tenantId: string; groupId?: string; subjectId?: string
  actorId: string | null; correlationId: string; outcome?: 'completed' | 'uncertain' | 'rejected'
}
export type Counts = Readonly<{ hit: number; miss: number; stale: number; invalidated: number; stored: number; superseded: number; rejected: number; unavailable: number; evicted: number }>
export interface Diagnostic { namespace: string; operation: string; status: string }
export interface Options<Event> {
  declarations: readonly Declaration[]
  region: string
  resolveCaller(event: Event): Awaitable<Caller | null>
  decide(caller: Caller, action: Action, resource: Resource): Awaitable<{ allowed: boolean; reason: string }>
  policy(caller: Caller, declaration: Declaration, scope: Scope): Awaitable<Policy>
  source(declaration: Declaration, scope: Scope, inputs: Readonly<Record<string, string>>): Awaitable<SourceEvidence | null>
  provider?: Provider
  now?: () => number
  capacity?: { maxEntries: number; maxBytes: number; maxEntryBytes: number }
  audit?(event: AuditEvent): Awaitable<{ acknowledged: boolean }>
  diagnostic?(event: Diagnostic): Awaitable<void>
}
export type Failure = { status: 'rejected' | 'unavailable' | 'miss' | 'invalidated' | 'superseded'; reason: string }
export type Lookup = Failure | { status: 'hit' | 'stale-permitted'; value: Json; version: string; validatedAt: number; expiresAt: number; ageMs: number; scope: Scope }
export type FillTicket = object
export type Begin = Failure | { status: 'ready'; ticket: FillTicket }
export type Store = Failure | { status: 'stored'; version: string; generation: string; expiresAt: number }
export type Invalidation = Failure | { status: 'completed' | 'uncertain'; generation?: string; removed?: number; coverage: 'local' | 'uncertain'; audit: 'acknowledged' | 'unconfirmed'; correlationId: string }
export type Inspection = Failure | { status: 'available'; entries: number; bytes: number; coverage: 'local' | 'uncertain'; counts: Counts; region: string; maxTtlMs: number; maxStaleMs: number }
export interface Caching<Event> {
  describe(event: Event, selector: Selector): Promise<Inspection>
  lookup(event: Event, key: Key): Promise<Lookup>
  beginFill(event: Event, key: Key): Promise<Begin>
  store(event: Event, ticket: FillTicket, evidence: SourceEvidence, value: Json, ttlMs: number): Promise<Store>
  invalidate(event: Event, key: Key): Promise<Invalidation>
  purge(event: Event, selector: Selector): Promise<Invalidation>
  close(): Promise<void>
}
export function composeCaching<Event>(options: Options<Event>): Caching<Event>
