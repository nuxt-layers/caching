# Caching public contract

| Item | Definition |
|---|---|
| Artefact | Caching, foundation service, in-process framework-independent TypeScript core with optional Nuxt layer |
| Package | `@nuxt-layers/caching` |
| Contract | 1.0.0-target (compatibility identifier 1); prospective package 0.0.0 |
| Status | Target contract only; no implementation, package release, runtime exports or independent verification exists. Not an accepted operational dependency. |

Caching owns disposable derived copies, namespace policy, isolation, validity, coalescing, capacity and invalidation, with optional protected administration and privacy custody. The source remains authoritative for correctness, permitted cacheability, revision, access, disclosure and change notification. Never use Caching as an authoritative read model, session or permission store, credential store, durable business record, CDN or browser cache. A failure must affect performance only; source access and correctness remain unchanged. No separate cache server.

## Install

After independent acceptance, select an exact compatible accepted Git revision under ADR-0008 and install with the host's genuine frozen lockfile. For Nuxt composition extend `@nuxt-layers/caching` once; the optional layer registers only the enabled routes/resources and presentation. The headless Node ESM entry is `@nuxt-layers/caching/core`; browser-safe types only are exported from `@nuxt-layers/caching/contracts`. The package root is the Nuxt layer, not a browser runtime. Node/Nuxt development baseline is Node 26.14.0, Nuxt 4.7.1, Vue 3.5.47, Vue Router 5.6.1; runtime compatibility must be independently established. Framework peers are optional for headless use. No provider-specific dependency enters consumer handles.

The host alone imports the composition factory, calling it once, not one time per namespace. Example of the target memory-only composition (the qualified clock and verified source contribution come from the host's selected public providers):
```ts
import { composeCaching } from '@nuxt-layers/caching/core'
import type { NamespaceDeclaration } from '@nuxt-layers/caching/contracts'
const declaration: NamespaceDeclaration = {
  namespace: 'booking.advisory', revision: 1, purpose: 'advisory-summary',
  classification: 'public', partitions: ['tenant'], audience: 'shared',
  keyInputs: [{ name: 'resource', type: 'string', required: true, maxLength: 96 }],
  revisionModel: 'ordered', ttlSeconds: { default: 30, maximum: 60 },
  consistency: 'instance', tier: 'memory', subjectTagged: false
}
const caching = await composeCaching({
  clock: qualifiedClock, // the host's qualified now() provider
  declarations: [{ owner: 'booking', declaration }]
})
const bookingCache = caching.cacheFor('booking.advisory')
// Bind bookingCache only to the declaring owner; it never imports Caching at runtime.
```
The host selects the declarations from trusted, public artefact contributions; the literal above illustrates their shape, not a second host-owned cache policy. Shared mode adds the scoped database and migrations, task registration, and settings; administration additionally supplies Audit and protected binding; optional workspace consumes UI, effective theme and temporal formatting. No custom host cache adapter, store or route implementation is permitted. Register returned tasks with the host's sole runner. The Nuxt plugin binds the same composed service; it does not initialise a second service. Route placement and presentation enablement are host choices; no dynamic runtime registry. Do not install a substitute as production.


## Settings

Caching declares these settings in namespace `caching`; the host resolves them through Configuration and passes effective values. None is sensitive.

| Setting | Type / default | Scope / constraints | Authority and activation |
|---|---|---|---|
| `caching.enabled` | Boolean / `true` | Deployment | Deployment controller; `false` makes every handle miss and skip storing |
| `caching.instances.multiple` | Boolean / `true` | Deployment | Declares whether several instances may run; drives activation refusals |
| `caching.memory.maxBytes`, `caching.memory.maxEntries` | Integers / 64 MiB, 100,000 | Deployment; 1 MiB–4 GiB, 1,000–10,000,000 | Startup |
| `caching.shared.enabled` | Boolean / `false` | Deployment; requires the database port | Startup |
| `caching.shared.maxBytes` | Integer / 1 GiB | Deployment; 64 MiB–64 GiB | Startup |
| `caching.shared.encryptedAtRest` | Boolean / `false` | Deployment; host's declaration of the provider's protection | Startup |
| `caching.layered.l1MaxAgeSeconds` | Integer / 5 | Deployment; 1–60 | Startup |
| `caching.maxTtlSeconds` | Integer / 86,400 | Deployment; 60–604,800 | Startup |
| `caching.personalMaxTtlSeconds` | Integer / 3,600 | Deployment; 60–3,600 | Startup |
| `caching.maxValueBytes` | Integer / 262,144 | Deployment; 1,024–1,048,576 | Startup |
| `caching.namespaces.<namespace>.maxTtlSeconds`, `.maxEntries` | Integers / declaration values | Installation; may only lower declared values | Installation administrator through Configuration; next activation (restart or settings reload) |
| `caching.sweep.intervalSeconds` | Integer / 300 | Deployment; 60–3,600 | Startup |
| `caching.operations.retentionDays` | Integer / 90 | Installation; 30–400 | Next sweep |
| `caching.signals.intervalSeconds` | Integer / 60 | Deployment; 10–600 | Startup |
| `caching.administration.enabled` | Boolean / `false` | Deployment; requires shared tier, Audit and route binding | Startup |

Precedence, most restrictive wins: the source's declaration bounds; mandatory deployment ceilings; installation namespace overrides; declaration defaults. No setting can loosen a declaration. An invalid value fails startup with `CACHING_INVALID_CONFIG` and is never partly applied; a missing value uses its default. Namespace suspension is an operational state, not a setting, so it is immediate and audited. Settings changes take effect at the activation point shown; a reload re-evaluates activation and reports the new effective policy.

## Host passes

| Dependency or contribution | Public contract / resource | Required or optional | Behaviour when unavailable or failing |
|---|---|---|---|
| Clock | `current-time` through the host clock provider; `temporal-formatting` for the workspace | Required; formatting optional with the workspace | Without trusted time nothing can be judged fresh: lookups miss, stores return `unavailable`, invalidations return a `failed` receipt and administration fails with `CACHING_TIME_UNAVAILABLE`; never an exception into the source |
| Cryptographic | `content-digests` (SHA-256 profile) | Required | Not composable without it |
| Error Normalisation | Catalogue schema 1 and normalisation | Required | Not composable without it |
| UUID Generator | `generate-uuid` (UUIDv4) | Required for durable operations | Administration and durable custodian operations unavailable |
| Database (`cache-database`) | ADR-0012 `pg`-compatible pool scoped to schema `caching`; Infrastructure `application-postgresql` | Optional; required for shared and layered tiers and administration | Shared tier unavailable; memory tier and sources unaffected |
| Host task runner | ADR-0012 `tasks` shape, run by Scheduler or the host's own scheduler | Required when the shared tier is enabled | Readiness `degraded`; entries still expire on read; space reclaimed only by eviction |
| Audit | `evidence-intake`, through the signal sink | Required when administration is enabled | Not composed: startup refuses administration. Unavailable at runtime: operations proceed with evidence `pending` and the sweep retries |
| Logging | `diagnostic-intake`, through the signal sink | Optional | Diagnostics dropped and counted |
| Observability | Collects Caching's published metric signals through the host-composed sink | Contribution only; not a Caching requirement | Metrics unavailable; live status unaffected |
| Configuration | Caching's `settings-declaration`, contributed; effective values passed by the host | Optional | Host values or defaults |
| Authentication, Authorisation (IAM Integration) | Verified caller and decision at the application composition boundary | Required for enabled routes; not Caching service dependencies | Routes not registered without binding; failures fail closed |
| Identity | Opaque tenant, group and personal group identifiers in partitions | Information only | Not applicable |
| UI, Theme Manager | `component-library`, `effective-theme` | Optional; workspace only | Workspace not rendered; headless unaffected |
| Help and message resources | Native resources contributed under ADR-0011 | Contribution only | No runtime dependency |

Caching uses no external system and no Integrations connection; the shared tier is the installation's own database.

**Dependency direction.** Caching imports no consumer, never queries Configuration, Identity or IAM, and its signal sink is a host-composed hand-off. Artefacts that Caching requires (Clock, Cryptographic, Error Normalisation, UUID Generator, Audit, Logging, Scheduler) must not require Caching; their designs use only internal caching. Observability is not a Caching requirement: it collects Caching's metric signals as a source contribution, so it may optionally use Caching for its own derived queries. Any other artefact, including Authorisation, Identity and Configuration, may consume Caching as an optional acceleration, keeping the graph acyclic (ADR-0016). A source must remain correct with Caching absent, refused or suspended.

### Composition input and contribution shapes

```ts
export type CachingSettings = Partial<{
  'caching.enabled': boolean; 'caching.instances.multiple': boolean
  'caching.memory.maxBytes': number; 'caching.memory.maxEntries': number
  'caching.shared.enabled': boolean; 'caching.shared.maxBytes': number
  'caching.shared.encryptedAtRest': boolean; 'caching.layered.l1MaxAgeSeconds': number
  'caching.maxTtlSeconds': number; 'caching.personalMaxTtlSeconds': number
  'caching.maxValueBytes': number; 'caching.sweep.intervalSeconds': number
  'caching.operations.retentionDays': number; 'caching.signals.intervalSeconds': number
  'caching.administration.enabled': boolean
} & Record<`caching.namespaces.${string}.maxTtlSeconds` |
  `caching.namespaces.${string}.maxEntries`, number>>
export interface ClockPort { now(): Instant }
export interface DatabaseQueryResult { rows: readonly Record<string, unknown>[]; rowCount: number | null }
export interface DatabaseClient {
  query(text: string, values?: readonly unknown[]): Promise<DatabaseQueryResult>
  release(): void
  on(event: 'notification'|'error'|'end', listener: (...args: any[]) => void): unknown
}
export interface DatabasePool { connect(): Promise<DatabaseClient> }
export interface DatabaseBinding {
  pool: DatabasePool; migrationPool: DatabasePool; runtimeRole: string
}
export interface DiagnosticSignal {
  code: string; severity: 'debug'|'info'|'warn'|'error'; observedAt: Instant
  namespace?: string; operationId?: Ref; correlationId?: Ref
  context: Readonly<Record<string, string|number|boolean>>
}
export interface MetricSignal {
  name: string; kind: 'counter'|'histogram'|'gauge'; value: number; observedAt: Instant
  labels: Readonly<Partial<Record<'namespace'|'tier'|'status'|'outcome'|'reason'|'selector', string>>>
}
export interface EvidenceSignal {
  type: string; version: 1; scope: Scope; actor: Ref; service: Ref
  operationId: Ref; purpose: Token; requestId: Ref; correlationId?: Ref
  occurredAt: Instant; outcome: Outcome; receipt?: Receipt; requestReference?: Ref
}
export interface SignalSink {
  diagnostics?(batch: readonly DiagnosticSignal[]): Promise<void>
  metrics?(batch: readonly MetricSignal[]): Promise<void>
  // True only for confirmed, durable Audit custody, never transport delivery.
  evidence?(signal: EvidenceSignal): Promise<{ recorded: boolean }>
}
export interface CachingContributions {
  readonly settings: readonly { key: string; type: 'boolean'|'integer'; default?: boolean|number;
    scope: 'deployment'|'installation'; minimum?: number; maximum?: number }[]
  readonly permissions: readonly { permission: string; risk: 'low'|'medium'|'high';
    effect: 'view'|'change'; description: string }[]
  readonly diagnostics: readonly { code: string; severity: DiagnosticSignal['severity'] }[]
  readonly metrics: readonly { name: string; kind: MetricSignal['kind'] }[]
  readonly evidence: readonly { type: string; version: 1; families: readonly number[] }[]
  readonly help: readonly { topic: string; locale: 'en-GB'; path: string }[]
  readonly messages: Readonly<Record<string, Readonly<Record<string,string>>>>
}
// Opaque composition-owned authority/binding tokens, never JSON inputs.
// Only trusted canonical composition can construct or verify these values.
declare const authorityBrand: unique symbol
declare const bindingBrand: unique symbol
export type BoundAuthority = { readonly [authorityBrand]: never }
export type ProtectedBinding = { readonly [bindingBrand]: never }
export interface CachingInputs {
  clock: ClockPort
  declarations: readonly NamespaceContribution[]
  settings?: CachingSettings
  database?: DatabaseBinding
  signals?: SignalSink
  // Optional protected composition contribution, required for enabled routes.
  // Canonical authority contract reconciliation required before production use.
  protectedBinding?: ProtectedBinding
  presentation?: false | { paths?: Partial<Record<'overview'|'namespaces'|'namespace'|'operations'|'operation', string>> }
}
```

The database connection shape is the applicable structural subset of ADR-0012's pg-compatible pool, not a new database SDK. Host owns pools, credentials, transport security and connection lifetime; Caching owns migrations and releases its acquired clients, not the host's shared pool. Separate migration and runtime identities; application PostgreSQL 18 with owner schema `caching`, owner-local grants and policies. Supply dedicated listening connections when shared tier enabled. Runtime cannot run DDL. The host verifies encrypted-at-rest protection before enabling sensitive shared copies. No Redis/Valkey, Temporal, external object storage or external HTTP dependency.

Clock must be trustworthy server time (`now(): string` UTC); do not use default clock fallback if assurance is missing. Source observation times cannot replace Clock. Direct library dependencies: Cryptographic root `generateDigest` with approved `sha256-v1` profile and exact encoded bytes (`kind: 'bytes'`), never raw provider SDK or implicit conversion; use public result and treat digest failure as unavailable. Error Normalisation root `normaliseError(raw, inputCode, catalogue, context?, disclosure?)`, schema 1, package 0.1.0; only its safe public projection may be disclosed. Caching owns classification and RFC 9457 mapping. UUID Generator supplies UUIDv4 for durable operation identifiers; exact provider API not yet published. No fabricated UUID provider API or production substitute.

The signal shapes above are Caching-owned hand-off facts, not definitions of other artefacts' APIs. Host composition binds the approved providers using their public contracts; Caching supplies any reusable adapter within the artefact composition boundary, not the host's business code. Audit evidence requires durable custody receipt (not an acknowledgement of transport); unavailable delivery stays pending. Scheduler consumes returned task registration with `name/every/run` as ADR-0012. `every` represents the configured period in seconds; validate actual runner binding before enabling shared production mode.

The protected binding must implement ADR-0012 verified caller and decision semantics (`resolveCaller(event)`, `decide(caller,action,resource)`) at the composition boundary; authority is request- and operation-bound, includes tenant/subject, assurance/recency, action, resource and explicit allowed decision. No caller-provided token, tenant selector or client header alone establishes authority. Exact canonical `ProtectedBinding` and `BoundAuthority` signatures remain unresolved because IAM Integration's published contract has not implemented the single-call standard. No new IAM provider interface is prescribed here. Protected routes cannot operate before that binding is reconciled.

### Provider and consumer reconciliation

| Provider or relationship | Published evidence and compatibility | Outstanding prerequisite |
|---|---|---|
| Clock | Contract 1.3, compatibility 1; `ClockPort.now(): string` and provider-required mode. | Verify trusted qualification and workspace formatting; no fallback for freshness. |
| Cryptographic | Target contract 1; `generateDigest`, `sha256-v1` explicit data/profile. | Reconcile exact approved policy and limits; no accepted runtime yet. |
| Error Normalisation | Published package 0.1.0, catalogue schema 1; root mapping/normalisation. | Catalogue schema 1 is known; no separately declared capability version. |
| UUID Generator | No root contract retrieved. | UUIDv4 signature, failure/secure randomness and capability version must be published. |
| Audit | Published development candidate, native evidence intake and durable receipt; no explicit compatibility version found. | Reconcile native source facts, producer identity, accepted receipt and evidence taxonomy before administration. |
| Logging, Scheduler | No root contracts retrieved. | Reconcile sink diagnostic schema and task cadence/run binding; host's conforming runner may schedule. |
| Configuration | Published version 1, effective settings and declarations. | Register Caching-owned settings, no runtime query dependency; confirm canonical contribution mapping. |
| UI / Theme Manager | Published development contracts; UI component discovery and semantic theme; Theme Manager documents composition blockers. | Verify selected public components and effective theme, revisions and workspace acceptance; headless unaffected. |
| IAM Integration / Authorisation | Published IAM legacy adapter contract (single-call binding not built); Authorisation development contract 4. | Reconcile protected authority and assurance semantics, tenant and service scopes; no direct service dependency. |
| Privacy / Observability | No root contracts retrieved. | Custody and telemetry hand-off require reconciliation; they remain independent owners. |
| Location | Published target, optional cache-read/write/invalidation; no precise cache provider API assumed there. | Adopt namespace-bound handle and compatibility 1 after acceptance; no consumer change here. |
| Billing, Booking, Reporting, Search | No root contracts retrieved. | Their optional acceleration must use this contract, remain source-authorised and correct with cache bypassed. |

All other catalogue-listed cache consumers follow the same owner-bound handle; no bespoke public contract per consumer. Do not claim cross-artefact compatibility until independently demonstrated. No imported dependency on UI, Theme Manager, Configuration, Identity, IAM or Scheduler for memory-only headless mode.


### Composition and lifecycle

A host composes Caching with one documented operation within the ADR-0012 50-line ceiling: extend the Caching layer (or call the framework-independent factory), pass settings, the clock provider, the optional database pool, the signal sink and the selected declarations. Declarative composition collects declarations from the selected artefacts' public contributions and binds each consumer's `cacheFor` handle. Enabling administration adds the route binding and workspace placement.

| Phase | Behaviour |
|---|---|
| Startup | Validate settings and declarations; with the shared tier, run pending migrations with the migration role, verify the schema version and generation tables, commit a barrier for `installation` namespaces whose stored declaration digest changed, and start hint listening. Activate namespaces. Shared-tier failure leaves the service `degraded`, not failed, unless a required namespace needs it |
| Ready | Handles operate; routes open when bound |
| Settings reload | Re-activate; changed effective policies apply to later operations; existing entries keep their stored expiry but never beyond a lowered maximum |
| Shutdown | Refuse new administrative commands with `CACHING_NOT_READY`; let in-flight calls finish for up to 5 s; stop revalidation and hints; flush signals once; release connections. Memory entries are discarded |

Provider change or restore: the shared tier is rebuilt by use; operators may run reset to clear memory copies in surviving instances.

## Client and server functions

### Public TypeScript surface

The following named types are exported by `/contracts` and re-exported by `/core`. Only `composeCaching`, `errorCatalogue`, `normaliseCachingError` and `contributions` (described below) are runtime exports from `/core`. No browser-facing cache read/write endpoint, client composable or private store export. All asynchronous operations return promises; only invalid input/programming errors reject with a declared safe code, except a loader's own exception is unchanged. JSON values and result objects are deeply readonly, independent copies; undefined, non-finite numbers, class instances, cycles and executable data are refused.

```ts
export type Instant = string // UTC ISO 8601 instant
export type Ref = string
export type Token = string
export type Json = null | boolean | number | string | readonly Json[] |
  { readonly [name: string]: Json }
export type Tier = 'memory' | 'shared' | 'layered'
export type Classification = 'public' | 'internal' | 'personal' | 'confidential'
export type Partition =
  | { kind: 'installation' }
  | { kind: 'tenant'; tenantId: Ref }
  | { kind: 'group'; tenantId: Ref; groupId: Ref }
  | { kind: 'personal'; groupId: Ref; tenantId?: Ref }
export type Audience = 'shared' | 'principal' | 'access-profile'
export type KeyInput = {
  name: string; required: boolean
} & ({ type: 'string'; maxLength: number } |
  { type: 'enum'; values: readonly string[] } |
  { type: 'integer' | 'boolean' | 'locale' | 'revision' })
export interface NamespaceDeclaration {
  namespace: string; revision: number; purpose: Token
  classification: Classification; partitions: readonly Partition['kind'][]
  audience: Audience; keyInputs: readonly KeyInput[]
  revisionModel: 'ordered' | 'opaque' | 'none'
  ttlSeconds: { default: number; maximum: number }
  stale?: { whileRevalidateSeconds?: number; ifErrorSeconds?: number }
  negativeTtlSeconds?: number; consistency: 'instance' | 'installation'
  invalidationBoundSeconds?: number; revocationSensitive?: boolean
  tier: Tier; maxValueBytes?: number; maxEntries?: number; subjectTagged: boolean
}
export interface NamespaceContribution {
  owner: string; declaration: NamespaceDeclaration; required?: boolean
}
export interface CacheKey {
  inputs: Readonly<Record<string, string | number | boolean>>
  partition: Partition; audience?: string
}
export type Revision = number | string
export type FillTicket = string // opaque, namespace/key/generation bound, non-portable
export interface FillFacts {
  sourceRevision?: Revision; ttlSeconds?: number; tags?: readonly string[]
  observedAt?: Instant; fillTicket?: FillTicket
}
export type CacheValue<T extends Json = Json> =
  | { value: T; absent?: false } | { absent: true; value?: never }
export interface EntryFacts {
  tier: 'memory' | 'shared'; sourceRevision?: Revision; observedAt?: Instant
  storedAt: Instant; freshUntil: Instant; staleUntil: Instant; ageSeconds: number
}
export type MissReason = 'absent' | 'expired' | 'invalidated' | 'suspended' |
  'refused' | 'disabled' | 'unavailable'
export type LookupResult<T extends Json = Json> =
  | ({ status: 'hit' | 'stale' } & CacheValue<T> & EntryFacts)
  | { status: 'miss'; reason: MissReason; tier?: 'memory'|'shared'; fillTicket?: FillTicket }
export type StoreResult =
  | { outcome: 'stored'; expiresAt: Instant }
  | { outcome: 'superseded' | 'fenced' | 'refused' | 'suspended' | 'unavailable'; reason?: Token }
export type LoaderResult<T extends Json = Json> = CacheValue<T> & FillFacts & { cacheable?: boolean }
export type LoadResult<T extends Json = Json> =
  | (Extract<LookupResult<T>, {status: 'hit' | 'stale'}> & { revalidationFailed?: boolean })
  | ({ status: 'loaded' | 'loaded-not-stored'; store: StoreResult;
       sourceRevision?: Revision; observedAt?: Instant } & CacheValue<T>)
export type SelectorScope = { partition: Partition } | { tenantId: Ref } | { all: true }
export type Selector =
  | { selector: 'keys'; keys: readonly CacheKey[] }
  | ({ selector: 'tags'; tags: readonly string[]; minRevision?: number } & SelectorScope)
  | ({ selector: 'partition' } & Exclude<SelectorScope, {all: true}>)
  | { selector: 'namespace' }
export type InvalidateRequest = Selector & { reason: Token; idempotencyKey?: string }
export type Outcome = 'applied' | 'partial' | 'failed'
export type TierOutcome = 'applied' | 'failed' | 'not-applicable'
export interface Receipt {
  id?: Ref; selectorSummary: { selector: string; count?: number; namespace?: string }
  outcome: Outcome; tiers: { memory: TierOutcome; shared: TierOutcome }
  peersNotified: boolean; unreadableAt?: Instant; fullyEffectiveBy?: Instant
  removedBy?: Instant; removedCount?: number
}
export interface CacheHandle<T extends Json = Json> {
  lookup(key: CacheKey): Promise<LookupResult<T>>
  store(key: CacheKey, value: CacheValue<T>, facts: FillFacts): Promise<StoreResult>
  readThrough(key: CacheKey, loader: () => Promise<LoaderResult<T>>,
    options?: { allowStale?: false }): Promise<LoadResult<T>>
  invalidate(request: InvalidateRequest): Promise<Receipt>
}
export type NamespaceState = 'declared' | 'active' | 'refused' | 'suspended' | 'retired'
export type Health = 'unknown' | 'available' | 'degraded' | 'unavailable'
export type ServiceState = 'starting' | 'ready' | 'degraded' | 'stopping' | 'stopped'
export interface Statistics {
  window: { from: Instant; to: Instant }
  lookups: Readonly<Record<'hit'|'stale'|'miss', number>>
  stores: Readonly<Record<StoreResult['outcome'], number>>
  evictions: number; fencedFills: number; hitRatio: number
  tiers: Readonly<Partial<Record<'memory'|'shared', { entries: number; bytes: number }>>>
  oldestEntryAgeSeconds?: number; lastInvalidationAt?: Instant
}
export interface EffectivePolicy extends NamespaceDeclaration {
  sources: Readonly<Record<string, 'declaration'|'deployment'|'installation'>>
}
export interface NamespaceView extends EffectivePolicy {
  owner: string; state: NamespaceState; stateRevision: number
  refusalReason?: Token; statistics: Statistics
}
export type ActivationResult =
  | { state: 'active'; policy: EffectivePolicy }
  | { state: 'refused'; reason: Token }
export interface SweepResult {
  outcome: 'completed'|'skipped'|'partial'; removedEntries: number
  removedBarriers: number; removedOperations: number; evidenceRetried: number
}
export interface Status {
  state: ServiceState
  tiers: Readonly<Record<'memory'|'shared', { health: Health; observedAt?: Instant; reason?: Token }>>
  lastSweepAt?: Instant; lastSweepResult?: SweepResult; hintLagSeconds?: number
  namespaces: Readonly<Record<NamespaceState, number>>
  settingsRevision: string; droppedSignalBatches: number
}
export type Scope = { kind: 'installation' } | { kind: 'tenant'; tenantId: Ref }
export type OperationKind = 'invalidate'|'suspend'|'resume'|'reset'|'purge'|'erase'
export interface OperationView {
  id: Ref; kind: OperationKind; scope: Scope; namespace?: string
  selectorSummary: Receipt['selectorSummary']; actor?: Ref; purpose: Token
  state: 'accepted'|'applying'|'completed'|'partial'|'failed'
  receipt?: Receipt; evidence: 'pending'|'recorded'|'failed'
  createdAt: Instant; completedAt?: Instant; expiresAt: Instant
}
export type Page<T> = { items: readonly T[]; nextCursor?: string }
export interface NamespaceQuery {
  owner?: string; state?: NamespaceState; tier?: Tier; classification?: Classification
  prefix?: string; sort?: 'namespace'|'hitRatio'|'entries'|'bytes'; direction?: 'asc'|'desc'
  limit?: number; cursor?: string
}
export interface OperationQuery {
  kind?: OperationKind; outcome?: Outcome; namespace?: string; from?: Instant; to?: Instant
  sort?: 'createdAt'; direction?: 'asc'|'desc'; limit?: number; cursor?: string
}
export type AdminInvalidation = Exclude<Selector, {selector:'keys'}> &
  { reason: Token; idempotencyKey: string }
export type PurgeRequest = ({ partition: Partition } | { tenantId: Ref }) &
  { reason: Token; idempotencyKey: string }
export type EraseRequest = ({ tenantId: Ref } | { all: true }) &
  { subject: Ref; requestReference: Ref; idempotencyKey: string }
// This interface is obtainable only through a verified composition-bound authority.
export interface ScopedAdministration {
  readStatus(): Promise<Status>
  listNamespaces(query?: NamespaceQuery): Promise<Page<NamespaceView>>
  readNamespace(namespace: string): Promise<NamespaceView>
  invalidate(namespace: string, request: AdminInvalidation): Promise<Receipt>
  setNamespaceState(namespace: string, request: { state: 'active'|'suspended';
    expectedRevision: number; reason: Token; idempotencyKey: string }): Promise<NamespaceView>
  reset(request: { reason: Token; idempotencyKey: string }): Promise<Receipt>
  purge(request: PurgeRequest): Promise<Receipt>
  eraseSubject(request: EraseRequest): Promise<Receipt>
  listOperations(query?: OperationQuery): Promise<Page<OperationView>>
  readOperation(id: Ref): Promise<OperationView>
}
export interface CachingTask {
  name: 'caching.sweep'; every: number // seconds, runner binds registered execution identity
  run(): Promise<SweepResult>
}
export interface CachingService {
  cacheFor<T extends Json = Json>(namespace: string): CacheHandle<T>
  readonly activation: Readonly<Record<string, ActivationResult>>
  readonly tasks: readonly CachingTask[]
  // Bound only by trusted composition; no raw request-supplied authority.
  forAuthority(authority: BoundAuthority): ScopedAdministration
  reload(settings: CachingSettings): Promise<Readonly<Record<string, ActivationResult>>>
  shutdown(): Promise<void>
}
export function composeCaching(inputs: CachingInputs): Promise<CachingService>
export const contributions: Readonly<CachingContributions>
export const errorCatalogue: import('@nuxt-layers/error-normalisation').Catalogue
export function normaliseCachingError(raw: unknown, inputCode: unknown,
  context?: Parameters<typeof import('@nuxt-layers/error-normalisation').normaliseError>[3],
  disclosure?: Parameters<typeof import('@nuxt-layers/error-normalisation').normaliseError>[4]): ReturnType<typeof import('@nuxt-layers/error-normalisation').normaliseError>
```

`cacheFor` is host-only: unknown or undeclared names cannot be used; a refused declared namespace returns its bypass handle. Types do not grant authority. The composition boundary owns the creation and validation of the opaque `BoundAuthority` (verified caller and decision for the operation and requested resource); exact canonical binding remains subject to the IAM reconciliation below. The callable service must reject a forged, expired, mismatched or missing bound authority even if structurally similar. The same rule governs typed custodian calls, with verified service identity instead of human assurance.


### Namespaces and declarations

A source opts in by contributing one immutable declaration per use case. All required fields must be present; optional fields use the documented defaults. Namespace and owner identifiers match the catalogue identifier; declaration revisions are positive safe integers. Token fields use 1–96 ASCII letters, digits, underscore, dot, colon or hyphen, starting alphanumerically. The namespace is `<owner>.<use-case>`, where `<owner>` is the declaring artefact's identifier and `<use-case>` is 1–48 lowercase letters, digits and hyphens. A declaration is the source's statement of what is cached and what freshness it permits; Caching can only tighten it.

| Field | Type / default | Rules |
|---|---|---|
| `namespace` | Namespace | Required; owner must equal the contributing artefact as recorded by declarative composition |
| `revision` | Positive safe integer | Required. Any change to key inputs, value meaning, classification, scope or audience needs a new revision; entries of other revisions are unreachable |
| `purpose` | Token | Required; short reason code shown to operators |
| `classification` | `public`, `internal`, `personal` or `confidential` | Required. Secrets, credentials, keys, tokens and restricted evidence may never be cached |
| `partitions` | Set of `installation`, `tenant`, `group`, `personal` | Required, at least one; the partition kinds lookups may use |
| `audience` | `shared`, `principal` or `access-profile` | Required. `shared`: identical for every authorised reader of the partition; `principal`: per principal; `access-profile`: per effective-access fingerprint the source computes |
| `keyInputs` | 0–16 named inputs | Each: name (lower camelCase), type (`string`, `integer`, `boolean`, `enum`, `locale`, `revision`), required flag, `maxLength` (string, ≤ 512) or `values` (enum, ≤ 64). Every input that changes the result must be declared |
| `revisionModel` | `ordered`, `opaque` or `none` | Required. `ordered`: source revisions are non-negative integers that only increase; `opaque`: equality only |
| `ttlSeconds` | Default and maximum | Required; 1 ≤ default ≤ maximum ≤ ceiling (Settings) |
| `stale` | Optional: `whileRevalidateSeconds`, `ifErrorSeconds` | Each 1–3600. Only for `public` or `internal`, `shared` audience, not revocation-sensitive |
| `negativeTtlSeconds` | Optional, 1–60 | Allows caching a source's authoritative "absent" result |
| `consistency` | `instance` or `installation` | `installation` requires `invalidationBoundSeconds` 1–300 |
| `revocationSensitive` | Boolean / false | True when the value depends on current access or standing. Forces `installation` consistency, no `stale`, no negative caching and a tier able to honour the bound |
| `tier` | `memory`, `shared` or `layered` | Required preference; see activation |
| `maxValueBytes` | Integer / global limit | ≤ global limit |
| `maxEntries` | Integer / 10,000 | Per namespace; per-partition cap is 10 % of it, minimum 100 |
| `subjectTagged` | Boolean | Required true for `personal`; every stored value must carry a `subject:` tag for each data subject it describes |

**Activation.** At startup Caching validates every selected declaration, computes its effective policy and activates it, or refuses it with a reason. A declaration is refused when it is invalid, conflicts with another (same namespace and revision but different content, or a namespace claimed by another owner), or needs a guarantee the bound tiers cannot give:

- `installation` consistency with the `memory` tier when more than one application instance may run (the host declares `caching.instances.multiple`);
- `shared` or `layered` tier when the shared tier is not enabled;
- `personal` or `confidential` values in the shared tier when the host has not declared the database encrypted at rest;
- an `invalidationBoundSeconds` smaller than the layered L1 maximum age.

A refused namespace is not an application failure: its handle works and every call behaves as a miss that is never stored, so the source simply reads its own data. A declaration marked `required` by the host makes refusal fail startup instead. The effective policy is the most restrictive of the declaration, the deployment ceilings and any installation override; effective values are reported with their source.

**Tiers.** `memory` keeps entries in the process, invisible to other instances. `shared` keeps them in the installation database, visible to all instances. `layered` keeps a short-lived process copy (L1, at most `caching.layered.l1MaxAgeSeconds`) in front of the shared copy. Values are stored as canonical JSON (RFC 8259: objects, arrays, strings, finite numbers, booleans, null) and returned as independent, deeply immutable copies, so no consumer can alter another's view.

### Partitions, audiences and keys

Every operation names a partition:

| Partition kind | Identifiers | Used for |
|---|---|---|
| `installation` | None | Genuinely installation-wide information, including public installation content |
| `tenant` | `tenantId` | Tenant-wide information, including a tenant's public resources |
| `group` | `tenantId`, `groupId` | Information owned by a group; the group must belong to the tenant |
| `personal` | Personal `groupId`, optional `tenantId` | Information owned by one person's personal group |

Identifiers are Identity's opaque references (1–96 characters: letters, digits, `_`, `.`, `:`, `-`, starting alphanumerically). The audience is absent for `shared`, a principal reference for `principal`, or a source-computed fingerprint of at most 128 characters for `access-profile`; Caching treats it as opaque and stores only its digest.

The entry key is a SHA-256 digest (through Cryptographic's content-digest profile, whose identifier is part of the key space) of an unambiguous encoding of: digest profile, namespace, declaration revision, partition kind and identifiers, audience, and every declared key input in declared order, each type-tagged and length-prefixed. Missing required inputs, undeclared inputs or values outside their declared type are refused before any work. Raw key inputs are never stored, logged or returned. Besides the digest, an entry stores its partition identifiers and audience digest, and a lookup returns an entry only when these match the request exactly, so even a digest collision cannot cross a boundary.

**Isolation invariants.**

1. No operation reads, counts or invalidates across partitions except the purge and administrative operations in the operation catalogue, which act only on an explicitly authorised scope.
2. No interface lists, enumerates or exposes keys, key inputs or values. Administrators see policy, counts and receipts only.
3. Hierarchy confers nothing: a tenant partition never contains or reveals a group or personal partition of that tenant, and no partition of a parent tenant covers a child tenant.
4. A hit is a copy, never a permission. Sources authorise the caller before lookup and decide disclosure themselves.

### Entry lifecycle

```text
absent → fresh → stale (only if declared) → expired
any state → invalidated | evicted
```

| Function / transition | Trigger and preconditions | Behaviour and invariants | Result and certainty |
|---|---|---|---|
| Lookup | Handle, key inputs, partition, audience | Validate; if the namespace is suspended, refused, disabled or the tier unavailable, return a miss with that reason. Otherwise return the entry only if it matches exactly, is not expired, is not behind a barrier (below) and its store time is not more than 5 s after the current time (a backwards clock step makes it expired) | `hit`, `stale` (permitted stale, labelled) or `miss` with reason; a miss carries a fill ticket when a later store is allowed |
| Store | Value and fill facts | Reject undeclared shapes as errors. Clamp the requested TTL to the effective maximum. Refuse the store, as an outcome, when the value exceeds its size limit, a personal value lacks a subject tag, an `ordered` source revision is older than the current entry or a revision barrier (`superseded`), or the fill ticket is older than any barrier now covering the key or its tags (`fenced`) | `stored` with expiry, or `superseded`, `fenced`, `refused`, `suspended`, `unavailable`; never an error for runtime conditions |
| Read-through | Lookup inputs and a source loader | On hit return it. On miss, coalesce concurrent calls for the identical full key in the process into one loader call; all waiters receive its result. Store the loader's result with the ticket taken before loading. A loader failure is never cached and propagates unchanged to every waiter, unless `ifErrorSeconds` permits returning a still-held stale value, labelled as such | `hit`, `stale`, `loaded` or `loaded-not-stored` with the store outcome |
| Background revalidation | A `stale` result returned under `whileRevalidateSeconds` | One in-process revalidation per key using the loader of the call that found it stale; at most 4 concurrent per process; dropped, not queued, beyond that | Next lookup sees the refreshed entry; failures only diagnosed |
| Negative entry | Loader reports the source result as authoritatively absent and the namespace allows it | Stored like a value with `absent: true` for at most `negativeTtlSeconds` | Lookups return `hit` with `absent: true` |
| Expiry | Current time passes fresh, then stale, limit | Entry is no longer returned; physical removal is lazy (memory) or by the sweep (shared) | `miss` reason `expired` |
| Eviction | Namespace, partition or tier capacity reached on store | Memory: least recently used within the namespace, then across namespaces in proportion to use over quota. Shared: earliest expiry first within the namespace, then the partition. A partition over its cap evicts only its own entries | Store succeeds; evictions are counted |

**Invalidation barriers.** Every store receives a sequence number from its tier (a database sequence in the shared tier, a process counter in memory). Invalidation does not search for entries; it commits a barrier recording the current sequence for a scope:

| Selector | Scope covered |
|---|---|
| `keys` | Up to 100 exact keys (inputs, partition, audience) |
| `tags` | Up to 100 tags, within one partition, all partitions of one tenant, or the whole namespace |
| `partition` | One partition, or every partition of one tenant |
| `namespace` | Every entry of the namespace |
| `installation` | Every namespace (reset) |

An entry is invalid when any barrier covering its key, one of its tags, its partition or its namespace has a sequence greater than the entry's. A store whose fill ticket predates a covering barrier is fenced, so a slow fill started before an invalidation can never write the old value back. A `tags` barrier may also carry `minRevision` for `ordered` sources: entries and later stores with an older revision are invalid even without a ticket. Duplicate and out-of-order invalidations are harmless: barriers only ever make entries less visible. Barriers are kept until the effective maximum TTL plus one hour, and at least 24 hours, after which no entry they could affect can exist; a ticketless store with a revision older than a removed barrier is the source's defect, and the contract states this limit.

Tags are source-chosen strings of 1–200 characters, at most 32 per entry, such as `booking:resource:r-81`. The reserved family `subject:<opaque subject reference>` identifies data subjects for erasure. Only digests of tags are stored.

**Propagation across instances.** Shared-tier barriers are committed in one transaction and apply to every instance's next shared read. Each commit also publishes a best-effort hint (PostgreSQL `LISTEN/NOTIFY`) so other instances apply the barrier to their memory and L1 copies at once; a lost hint is covered because no L1 copy outlives its maximum age, which is never longer than the namespace's invalidation bound. Memory-tier namespaces with `instance` consistency receive hints when the shared tier is enabled; otherwise other instances' copies end at their TTL, and receipts say so.

**Consistency guarantee.** For an `installation` namespace, once `invalidate` returns `applied`, no instance returns a covered entry after the namespace's `invalidationBoundSeconds`, and none from the shared tier at all. For an `instance` namespace, the invalidating instance is immediately consistent and others within the entry TTL. Caching promises no exactly-once fill, no global atomic purge and no zero-lag propagation beyond these.

### Operational states

| State machine | States and transitions |
|---|---|
| Namespace | `declared → active` or `refused` at activation; `active ⇄ suspended` by administrators (a suspended namespace bypasses all reads and stores); `active` or `suspended → retired` when a later composition no longer declares it (its entries become unreachable and are swept) |
| Tier health | `unknown → available ⇄ degraded → unavailable → available`. Degraded: latency over target or hints lost; unavailable: operations failing or timing out (100 ms per shared-tier call). While unavailable, its lookups miss with reason `unavailable` and stores return `unavailable` |
| Service | `starting → ready` or `degraded → stopping → stopped`. `degraded` when the shared tier is enabled but unavailable, or the sweep is overdue; the memory tier keeps working |
| Administrative operation | `accepted → applying → completed`, `partial` or `failed`; evidence `pending → recorded` or `failed` |

**Recovery of the shared tier.** When the shared tier returns to `available` after being unavailable, Caching commits a namespace barrier for every `installation` namespace before serving shared reads, because invalidations may have been refused meanwhile. Sources must retry invalidations that returned `failed`; their committed outbox delivery normally does this. After a database crash or restore, the entry table is empty by design (below); barriers, namespace state and operation history are durable.

### Administrative and custodian operations

These change no source data; they make copies unreadable.

| Operation | Who | Effect | Result |
|---|---|---|---|
| Invalidate | Source handle; administrator within scope | Barrier for the selector | Receipt (below) |
| Suspend / resume namespace | Installation administrator | Namespace bypassed or restored; optimistic `expectedRevision` | New state and revision |
| Reset | Installation administrator | Installation barrier: every entry invalid | Receipt |
| Purge tenant or partition | Tenant lifecycle owner, Privacy, administrator in scope | Partition barrier in every namespace, then physical removal | Receipt with `removedBy` |
| Erase subject | Privacy custodian request | `subject:<ref>` barrier in every `personal` and `confidential` namespace for the stated tenant (or all tenants when Privacy states the subject is installation-wide), then physical removal | Receipt with `unreadableAt`, `removedBy` and memory coverage |

A **receipt** states: operation identifier (for durable operations), selector summary (counts, never raw tags or subjects), `outcome` (`applied`, `partial`, `failed`), per-tier result (`applied`, `failed`, `not-applicable`), whether peer instances were notified, `unreadableAt` (the shared-tier commit), `fullyEffectiveBy` (the latest moment any memory copy could still be returned: commit time plus the longest L1 age or, for unnotified memory namespaces, their maximum TTL) and, for purges, `removedBy` (at most two sweep intervals). `partial` means at least one tier applied and another failed; the source or administrator retries. A receipt never claims more than was observed.

Durable operations (all administrative and custodian operations when the shared tier is enabled) are recorded before they take effect, are idempotent by an idempotency key (24 hours; the same key with a different request is refused), and are kept for `caching.operations.retentionDays`. Without the shared tier, custodian operations apply to the local process and return `fullyEffectiveBy` based on maximum TTLs; administration cannot be enabled.

### Scheduled and asynchronous work

| Activity | Trigger and constraints | Behaviour | Failure, overlap and recovery |
|---|---|---|---|
| `caching.sweep` | Host task every `caching.sweep.intervalSeconds` (default 300 s); shared tier only | In batches of at most 5,000 rows and 30 s per run: delete expired, invalidated, retired and purged entries; delete expired barriers and operation records past retention; retry pending Audit hand-offs | Overlap prevented by a database advisory lock: a second run exits as `skipped`. Missed runs are not replayed; the next run continues. Readiness is `degraded` if no run completed for three intervals. Each run is idempotent |
| Background revalidation | Stale read | As above | Bounded, best effort, never retried |
| Signal flush | Every `caching.signals.intervalSeconds` (default 60 s) | Hand aggregated metrics and batched diagnostics to the signal sink | Dropped batches counted in health; never blocks cache operations |
| Invalidation hints | Each committed barrier | Publish and receive hints | Lost hints covered by the L1 bound |

Caching publishes no business events and needs no outbox: cache contents and operations are not facts other artefacts must learn about. It consumes no events itself; sources subscribe to their own or others' events and call `invalidate`.

### Operating envelope

Representative workload: up to 16 application instances per installation, 500 namespaces, 1,000,000 shared entries, 5,000 lookups and 500 stores per second per instance.

| Limit | Default (setting) | When exceeded |
|---|---|---|
| Value size | 256 KiB serialised (`caching.maxValueBytes`, ≤ 1 MiB) | Store `refused`, reason `value-too-large` |
| Key inputs | 16 inputs; string ≤ 512 characters; encoded total ≤ 4 KiB | `CACHING_INVALID_KEY` |
| Tags | 32 per entry, 200 characters each; 100 per invalidation | `CACHING_INVALID_REQUEST` |
| Memory tier | 64 MiB and 100,000 entries per process | Eviction |
| Shared tier | 1 GiB of values per installation | Eviction |
| TTL ceiling | 86,400 s (`caching.maxTtlSeconds`, ≤ 7 days); 3,600 s for `personal` and `confidential` (`caching.personalMaxTtlSeconds`) | Clamped |
| Administrative commands | 30 per minute per actor; 600 per minute per custodian service | `CACHING_RATE_LIMITED` with `Retry-After` |

| Operational concern | Requirement | Failure and recovery |
|---|---|---|
| Latency | On the reference environment (CI runner; Desktop PostgreSQL for the shared tier), at 99th percentile: memory hit including key digest ≤ 0.2 ms; shared lookup ≤ 5 ms; shared store ≤ 10 ms; invalidation commit ≤ 20 ms; read-through overhead beyond the loader ≤ 0.5 ms (memory) | A shared-tier call exceeding 100 ms is abandoned as a miss or `unavailable` outcome; tier marked degraded after 5 % slow calls in a minute |
| Throughput | One core: ≥ 50,000 memory hits per second; coalescing reduces 1,000 concurrent misses on one key to one loader call | Not applicable |
| Propagation | Hint delivery to peers within 1 s at 99th percentile; bound guaranteed by L1 maximum age without hints | Hint loss counted and diagnosed |
| Isolation of load | Per-namespace and per-partition caps; sweep batches and time limits; revalidation concurrency 4 | Caps evict within the offender's own allocation |
| Correctness under failure | Any tier failure yields misses or explicit store outcomes, never an exception into the source and never a stale or foreign value | Automatic recovery when the tier returns |

### Information models

| Model | Fields and constraints |
|---|---|
| Declaration | As in the entry and namespace rules |
| Partition | `kind`; `tenantId`, `groupId` as the kind requires |
| Key | `inputs`: map of declared input names to values; `partition`; `audience` (required unless `shared`) |
| Fill facts | `sourceRevision` (required unless model `none`; integer for `ordered`, opaque token ≤ 128 for `opaque`); `ttlSeconds` (optional, positive integer); `tags` (optional list); `observedAt` (optional instant, the source's observation time); `fillTicket` (optional) |
| Lookup result | `status`: `hit`, `stale`, `miss`; `value` and `absent` on hit or stale; `reason` on miss: `absent`, `expired`, `invalidated`, `suspended`, `refused`, `disabled`, `unavailable`; `tier`; `sourceRevision`, `observedAt`, `storedAt`, `freshUntil`, `staleUntil`, `ageSeconds` where held; `fillTicket` on miss when storing is allowed |
| Store result | `outcome`: `stored`, `superseded`, `fenced`, `refused`, `suspended`, `unavailable`; `reason`; `expiresAt` when stored |
| Load result | Lookup fields plus `status` `loaded` or `loaded-not-stored`, the store result and `revalidationFailed` when a stale value was returned after loader failure |
| Loader result | `value` or `absent: true`; fill facts; `cacheable` (default true) |
| Invalidation request | `selector` (Client and server functions), its `keys`, `tags` and `partition` or `tenantId` or `all`; optional `minRevision`; `reason` token; `idempotencyKey` for durable operations |
| Receipt | As in the entry and namespace rules |
| Namespace view | Namespace, owner, revision, purpose, classification, partitions, audience, tier, consistency and bound, effective TTLs and stale windows, caps, revocation sensitivity, state and state revision, refusal reason, effective policy sources, statistics |
| Statistics | Window (since process start for memory; current for shared), lookups by status, stores by outcome, evictions, fenced fills, hit ratio, entry count and bytes per tier, oldest entry age, last invalidation time. Tenant-scoped views count only that tenant's partitions in the shared tier |
| Status | Service state, tier health with observed time and reason code, last sweep time and result, hint lag, namespace counts by state, settings revision |
| Operation view | `CacheOperation` fields, excluding digests, with actor shown only as the opaque reference the viewer may resolve |

### Typed operations

| Interface | Typed operation | Permission | Input → Output |
|---|---|---|---|
| `cache-read` | lookup | Not applicable (handle) | Key → lookup result |
| `cache-read` | read through | Not applicable | Key, loader, optional `allowStale: false` → load result |
| `cache-write` | store | Not applicable | Key, value, fill facts → store result |
| `cache-invalidation` | invalidate | Not applicable (handle; own namespace only) | Invalidation request → receipt |
| `namespace-declaration` | declare | Not applicable (composition contribution) | Declaration → activation result: active with effective policy, or refused with reason |
| `cache-status` | read status; list namespaces; read namespace | `caching.status:read` | Scope, filters, cursor → status, page of namespace views, namespace view |
| `cache-administration` | invalidate by administrator | `caching.entries:invalidate` | Scope, namespace, selector (`tags`, `partition` or `namespace`), reason, idempotency key → receipt |
| `cache-administration` | suspend or resume namespace | `caching.namespaces:suspend` | Namespace, target state, expected revision, reason → namespace view |
| `cache-administration` | reset | `caching:reset` | Reason, idempotency key → receipt |
| `cache-administration` | list operations; read operation | `caching.operations:read` | Scope, filters, cursor → page of operation views, operation view |
| `privacy-custodian` | purge partition or tenant | `caching.partitions:purge` | Partition or tenant, reason, idempotency key → receipt |
| `privacy-custodian` | erase subject | `caching.subjects:erase` | Subject reference, tenant or all, request reference, idempotency key → receipt |
| `task-handlers` | sweep | Registered execution identity | Invocation → run result: completed, skipped, partial with counts |
| `settings-declaration` | settings declaration | Not applicable | → declaration resource |
| `operational-signals` | definitions | Not applicable | → diagnostic, evidence and metric definitions |
| `error-definitions` | error catalogue; normalise | Not applicable | Failure, context, disclosure → normalised view |

Handle operations need no permission: the host binds each handle to the namespaces the consumer declared, and the consumer authorises its own callers. A handle cannot name another owner's namespace. A read-through result from the source itself is not a cache hit; source value disclosure remains the source's responsibility. Handle operations are asynchronous and await bounded cache I/O, return no partial effects and are safe to repeat: lookups are reads, stores are guarded upserts, invalidations are idempotent barriers. Administrative and custodian operations run with the bound authority the composition boundary supplies; scope is checked again before any effect. All list queries use opaque cursors bound to scope, filters and sort, with `limit` 1–100 (default 25).

| Query | Filters | Sort |
|---|---|---|
| List namespaces | `owner`, `state`, `tier`, `classification`, namespace prefix | `namespace` (default), `hitRatio`, `entries`, `bytes`, each ascending or descending, namespace as tie-breaker |
| List operations | `kind`, `outcome`, `namespace`, `from`, `to` (half-open, on `createdAt`) | `createdAt` descending (default) or ascending, identifier as tie-breaker |

### HTTP API

The `cache-http` routes exist only when `caching.administration.enabled` is true. The host composes Caching's protected route declarations through the application composition boundary, which resolves the verified caller and Authorisation decision before invoking Caching's handler with the bound authority; an enabled route without a conforming binding fails startup with `CACHING_INVALID_CONFIG`. Caching calls no IAM provider itself. Every response carries `Cache-Control: no-store`; errors use Error Normalisation's Problem Details projection (RFC 9457). Commands require an `Idempotency-Key` header (1–96 characters) and accept JSON bodies of at most 64 KiB.

| Method and path | Operation | Request | Responses |
|---|---|---|---|
| `GET /api/caching/status` | read status | Optional `tenantId` for tenant scope | `200` status |
| `GET /api/caching/namespaces` | list namespaces | Query filters, `sort`, `cursor`, `limit`, optional `tenantId` | `200` page with `nextCursor` |
| `GET /api/caching/namespaces/{namespace}` | read namespace | Optional `tenantId` | `200` view with `ETag` of state revision; `404` |
| `POST /api/caching/namespaces/{namespace}/invalidations` | invalidate by administrator | `selector`, `tags`, `partition` or `tenantId` or `all`, `minRevision`, `reason` | `200` receipt (applied or partial); `503` with receipt when failed |
| `PUT /api/caching/namespaces/{namespace}/state` | suspend or resume | `If-Match` required; `state`, `reason` | `200` view; `412` revision conflict; `428` missing `If-Match` |
| `POST /api/caching/reset` | reset | `reason` | `200` receipt |
| `POST /api/caching/purges` | purge partition or tenant | `partition` or `tenantId`, `reason` | `200` receipt |
| `POST /api/caching/erasures` | erase subject | `subject`, `tenantId` or `all`, `requestReference` | `200` receipt |
| `GET /api/caching/operations` | list operations | Query filters, `sort`, `cursor`, `limit`, optional `tenantId` | `200` page |
| `GET /api/caching/operations/{id}` | read operation | — | `200` view; `404` |

Common responses: `400` `CACHING_INVALID_REQUEST`; `401` `CACHING_UNAUTHENTICATED`; `403` `CACHING_FORBIDDEN`; `404` `CACHING_NOT_FOUND` (also for resources outside the caller's scope); `409` `CACHING_IDEMPOTENCY_CONFLICT`; `413` request too large; `429` `CACHING_RATE_LIMITED`; `503` `CACHING_AUTHORISATION_UNAVAILABLE`, `CACHING_STORE_UNAVAILABLE` or `CACHING_NOT_READY`; `405` with `Allow` for other methods. A repeated command with the same key and body returns the original receipt and status. `GET` and `HEAD` are safe to retry; commands may be retried with the same key after `503`.

### Errors

Caching publishes one immutable catalogue conforming to Error Normalisation schema 1: source `caching`, revision `1`, each code its own input code, message key `caching.error.<code without the CACHING_ prefix, in kebab case>`, plus `caching.error.unknown`. Raw exceptions never cross the interface; loader errors are the source's own and pass through untouched. Runtime cache conditions (misses, refusals, fencing, tier outages on handle operations) are result values, not errors.

| Code | Condition / category | Outcome and retry | Disclosure |
|---|---|---|---|
| `CACHING_INVALID_CONFIG` | Invalid setting, missing required port or route binding, administration without shared tier or Audit / invalid | Startup refused; no | Setting name only |
| `CACHING_INVALID_DECLARATION` | Declaration fails declaration rules / invalid | Namespace refused (startup refused if required); no | Namespace and rule |
| `CACHING_DECLARATION_CONFLICT` | Same namespace and revision with different content, or owner mismatch / conflict | As above; no | Namespace |
| `CACHING_UNSUPPORTED_GUARANTEE` | Required namespace needs a guarantee the bound tiers cannot give / conflict | Startup refused; no | Namespace and guarantee |
| `CACHING_INVALID_KEY` | Missing, undeclared, mistyped or oversized key input; audience missing or present against the declaration / invalid | Rejected; no | Input name only, never value |
| `CACHING_INVALID_PARTITION` | Partition kind not declared or identifiers missing or malformed / invalid | Rejected; no | Kind only |
| `CACHING_INVALID_VALUE` | Value not JSON-serialisable, fill facts malformed, revision of the wrong type / invalid | Rejected; no | Field name only |
| `CACHING_INVALID_REQUEST` | Malformed administrative request, selector or limits / invalid | Rejected; no | Field name |
| `CACHING_NOT_FOUND` | Namespace or operation absent or outside scope / not_found | Rejected; no | Never reveals existence |
| `CACHING_REVISION_CONFLICT` | `expectedRevision` or `If-Match` stale / conflict | Rejected; yes after rereading | None |
| `CACHING_IDEMPOTENCY_CONFLICT` | Idempotency key reused with a different request / conflict | Rejected; no | None |
| `CACHING_RATE_LIMITED` | Command rate exceeded / throttled | Rejected; yes after `Retry-After` | None |
| `CACHING_STORE_UNAVAILABLE` | Shared tier needed for an administrative operation is unavailable / unavailable | Not applied or partial with receipt; conditional | None |
| `CACHING_TIME_UNAVAILABLE` | Clock provider failed during an administrative operation / unavailable | Not applied; conditional | None |
| `CACHING_NOT_READY` | Operation before readiness or during shutdown / unavailable | Rejected; yes | None |
| `CACHING_UNAUTHENTICATED` | No verified caller bound to a protected route / unauthenticated | Rejected; yes after signing in | None |
| `CACHING_FORBIDDEN` | Decision denies the permission or scope / forbidden | Rejected; no | None |
| `CACHING_AUTHORISATION_UNAVAILABLE` | Caller or decision could not be obtained / unavailable | Failed closed; conditional | None |
| `CACHING_UNSUPPORTED_OPERATION` | Server-only operation off the server, or method not allowed / invalid | Rejected; no | None |

## Permissions

Caching declares these permissions to Authorisation's catalogue in its `<resource>:<action>` syntax and enforces the decisions the composition boundary supplies. Decision resources are `caching.installation`, `caching.tenant` with `tenantId`, and `caching.namespace` with `namespace` within either scope.

| Permission | Risk / effect | Purpose / action | Resource and scope | Authority / constraints |
|---|---|---|---|---|
| `caching.presentation:read` | low / view | Open the workspace | Installation or tenant | Grants no data by itself |
| `caching.status:read` | low / view | Status, namespaces, policy and statistics | Installation; or tenant (own tenant's partitions only) | No keys or values ever |
| `caching.operations:read` | medium / view | Operation history and receipts | Installation; or tenant (operations scoped to that tenant) | Actor references disclosed only as permitted |
| `caching.entries:invalidate` | medium / change | Invalidate by tag, partition or namespace | Namespace-wide and cross-tenant selectors need installation scope; tenant scope is limited to that tenant's partitions | AAL2 for humans |
| `caching.namespaces:suspend` | high / change | Suspend or resume a namespace | Installation | AAL2 and authentication within 15 minutes |
| `caching:reset` | high / change | Invalidate everything | Installation | AAL2 and authentication within 15 minutes |
| `caching.partitions:purge` | high / change | Purge a partition or tenant | Installation, or the tenant for its own partitions | Tenant lifecycle and Privacy services, or AAL2 administrators |
| `caching.subjects:erase` | high / change | Erase a subject's derived copies | Installation, or tenant | Privacy custodian service; no human route requirement |

| Role profile | Permissions needed |
|---|---|
| Installation cache operator | `caching.presentation:read`, `caching.status:read`, `caching.operations:read`, `caching.entries:invalidate`, and as assigned `caching.namespaces:suspend`, `caching:reset` |
| Tenant administrator supporting their organisation | The same read permissions and `caching.entries:invalidate` in tenant scope |
| Privacy custodian service | `caching.subjects:erase`, `caching.partitions:purge`, `caching.operations:read` |
| Tenant lifecycle service | `caching.partitions:purge` |
| Sweep execution identity | Registered task identity only |

These profiles guide IAM composition; they are not fixed roles, and organisations assign them as they choose. Source artefacts need no permission to use their own handles.

### Identity, authorisation and operating contexts

Caching owns no principals, tenants, groups or grants and copies no membership. Identity's opaque identifiers enter only as partition and audience values supplied by trusted sources, and as tenant scope bound by the composition boundary. For protected routes, an absent, failed, expired or negative decision fails closed with no data; a tenant-scoped caller who supplies another `tenantId` receives `CACHING_NOT_FOUND`. Tenant scope is never inferred from hierarchy, payment, creator or an installation role; cross-tenant administration needs an explicit installation-scope grant under ADR-0017, and is recorded.

| Context | Treatment |
|---|---|
| Platform-wide (Domain 1) | No access. Infrastructure operators see database objects but never receive Caching permissions by that fact; values in the shared tier are derived copies already within their custody boundary |
| Installation (Domain 2) | `installation` partitions; installation-scope administration sees aggregate statistics across tenants without per-tenant identification unless separately granted |
| Public and guest (Domain 3) | Public information is cached in the owning `installation` or `tenant` partition with `public` classification and `shared` audience; anonymity is the source's audience decision, never a partition |
| Personal (Domain 3) | `personal` partition keyed by the personal group; `principal` or `access-profile` audience for anything that differs by viewer. No personal self-service interface is needed: a person's derived copies follow source changes and erasure |
| Organisational and group (Domain 3) | `group` partition with tenant; group membership changes reach copies through the source's `access-profile` fingerprint and invalidation, not through Caching |
| Tenant (Domain 3) | `tenant` partition; never covers group or personal partitions except through the explicit tenant-wide purge and invalidation selectors |

Several memberships, accounts or tenant roles never merge contexts: each lookup has one partition and one audience. Revocation reaches copies in three ways, all source-driven: the changed access-profile fingerprint makes old entries unreachable at once; the source invalidates affected tags; and revocation-sensitive namespaces bound any remaining copy by their invalidation bound, which the source sets no longer than Authorisation's consistency bound (Security §16.3.8, Identity and Access §8). Tenant closure and group deletion are handled by the lifecycle owner purging the partition.

### Security

| Threat | Control |
|---|---|
| Cross-tenant, cross-group or cross-viewer disclosure | Partition and audience in the key digest and compared on read; declared key inputs; no enumeration; per-namespace handles |
| Stale disclosure after change or revocation | Barriers, fencing, revision ordering, invalidation bounds, revocation-sensitive rules and no stale reads for sensitive classes |
| Cache poisoning | Only the owning source's handle can store; values are JSON data, never executed; sources never cache unvalidated input as authoritative |
| Fail-open on outage | Every tier failure is a miss; misses go to the source's authorised path |
| Inference through statistics | No per-tenant labels in metrics; tenant views see only their own counts; installation views aggregate |
| Resource exhaustion | Size limits, caps, per-partition shares, coalescing, bounded revalidation and sweep, command rate limits |
| Hash collisions or algorithm change | SHA-256 via a named Cryptographic profile, profile in the key space (ADR-0020), exact partition and audience match |
| Exposure through observability | Keys, tags, subjects and values never appear in logs, metrics, receipts or errors; only counts, namespaces and codes |

Secrets and credentials are never cached (Security §16.4.2); Caching holds no secrets of its own, and the host's database credentials stay in the host. Shared-tier `personal` and `confidential` values require a database encrypted at rest by the provider, which the host declares in the binding. Connections follow Security §16.2.

### Privacy and retention

Caching processes personal data only as copies sources choose to store, and only for the purpose of serving the same authorised reads faster. Minimisation is the source's duty: cache the smallest representation needed. Caching's retention is the effective TTL (at most one hour for `personal` and `confidential`), barriers for at least 24 hours (digests only) and operation records for 90 days by default (no subject references in clear). Copies stay inside the installation's own process memory and database, so they follow the installation's data region (Security §16.6.4); a source whose tenant data must stay in a store other than the installation database must not use the shared tier for that tenant.

Erasure reaches copies through the subject operation: unreadable at commit, physically removed within two sweep intervals, memory copies gone by `fullyEffectiveBy`. Backups hold no entries, because the entry table is unlogged and restored empty; restore therefore cannot revive an erased copy. Legal holds never require keeping a derived copy: holds preserve authoritative records with their owners. Caching reports its own custody outcome to Privacy and never claims the source's erasure.

### Accountable evidence and diagnostics

Caching emits three kinds of signal through a host-composed signal sink; Logging, Audit and Observability store them under their own contracts. Signal failure never affects cache operations, and Caching never reports a failure to submit a signal through the same sink.

**Audit evidence** (Audit Evidence Schema v1, standard capture tier). The durable `CacheOperation` row is committed first; hand-off to Audit follows and is retried by the sweep for up to 7 days, after which evidence is `failed` and diagnosed. Each event carries trusted scope (installation or tenant), actor and acting service, operation identifier, outcome, receipt facts, reason, request and correlation identifiers and occurrence time. Handle invalidations by sources are not audited: they are routine source behaviour.

| Event type | Family | Trigger |
|---|---|---|
| `caching.entries.invalidated` | 4, 8 | Administrator invalidation applied, partial or failed |
| `caching.namespace.suspended`, `caching.namespace.resumed` | 13 | Namespace state change |
| `caching.installation.reset` | 13 | Reset |
| `caching.partition.purged` | 8 | Partition or tenant purge |
| `caching.subject.erased` | 9 | Subject erasure, with request reference |

Denials are recorded by the authority that denies them, not by Caching.

**Diagnostics** (Logging `DiagnosticInput` v1, source `caching`, codes `caching.<code>`). Repetitive observations are aggregated per signal interval; no keys, tags, values or identifiers beyond namespace, operation and correlation references.

| Code | Severity | Trigger / safe context |
|---|---|---|
| `lifecycle.started`, `lifecycle.ready`, `lifecycle.stopped` | info | Service transition; tiers enabled |
| `lifecycle.failed`, `configuration.invalid` | error | Startup refused; setting or reason code |
| `namespace.activated`, `namespace.suspended`, `namespace.resumed`, `namespace.retired` | info | Namespace transition |
| `namespace.refused` | warn | Activation refused; namespace and reason |
| `store.unavailable` | error | Shared tier became unavailable; reason code |
| `store.degraded`, `store.recovered` | warn, info | Tier health transition; slow-call ratio |
| `invalidation.failed` | error | Barrier not committed; namespace, selector kind |
| `invalidation.hint_lost` | warn | Hint channel lost or gap detected; duration |
| `capacity.evicting` | warn | Evictions above 5 % of stores in an interval; namespace and count |
| `value.refused` | warn | Stores refused in an interval; namespace, reason, count |
| `fill.fenced` | debug | Fenced stores in an interval; namespace, count |
| `revalidation.failed` | warn | Background revalidations failed; namespace, count |
| `sweep.completed`, `sweep.skipped` | info | Run result; counts, duration |
| `sweep.failed`, `sweep.overdue` | error, warn | Run failure or three missed intervals |
| `operation.partial`, `operation.failed` | warn, error | Administrative or custodian operation outcome |
| `evidence.failed` | error | Audit hand-off abandoned after 7 days |
| `signal.dropped` | warn | Signal batches dropped; count (reported through health, not recursively) |

**Metrics** (published for Observability's collection; OpenTelemetry semantic conventions where applicable). Labels are namespace, tier, status, outcome and reason only; never tenant, group, audience or key.

| Metric | Kind | Meaning |
|---|---|---|
| `caching.lookups` | Counter | Lookups by namespace, tier, status, miss reason |
| `caching.stores` | Counter | Stores by namespace, tier, outcome |
| `caching.evictions` | Counter | Evictions by namespace, tier |
| `caching.invalidations` | Counter | Barriers by namespace, selector kind, outcome |
| `caching.lookup.duration`, `caching.load.duration` | Histogram | Lookup and loader time by tier, namespace |
| `caching.entries`, `caching.bytes` | Gauge | Entries and value bytes by namespace, tier |
| `caching.hint.lag` | Histogram | Barrier commit to peer application |
| `caching.tier.available` | Gauge | 1 or 0 by tier |
| `caching.sweep.age` | Gauge | Seconds since last completed sweep |

Live statistics come from Caching (Client and server functions); history, alerting and trends are Observability's, and analytical reports Reporting's, using these metrics. Caching offers no report definitions of its own.

**Not Applicable — CDC-11:** Caching imports and exports nothing. Entries are disposable copies, not portable data; operation history is available through its queries and as Audit evidence. **CDC-18:** Caching applies no policy, commercial or procedural authority; freshness ceilings are technical settings, and every access or procedural decision stays with its owner.

## Screens

Caching is headless by default. One optional, embeddable administration workspace (`administration-workspace`) follows the Presentation Standard's operational workspace reference (Logging), using UI components and the effective theme. The host places it and shows its navigation entry only to holders of `caching.presentation:read`. In tenant context every view is limited to the selected tenant; the tenant is the one the host bound, never a selector in the page.

| Screen and default route | Purpose and presentation | Interaction and behaviour | Operations and permissions |
|---|---|---|---|
| Overview — `/admin/caching` | Service state, tier health with observed time, hit ratio, entries and bytes per tier, last sweep, hint lag, namespaces by state, recent failed or partial operations | Refreshes every 15 s while visible and on demand; health labels never shown as current once older than two refreshes (marked stale) | `cache-status`; `caching.status:read` |
| Namespaces — `/admin/caching/namespaces` | Table: namespace, owner, classification, tier, consistency, state, hit ratio, entries, bytes, refusal reason | Filters and sorts of the operation catalogue; paginated; empty state explains that sources opt in | `caching.status:read` |
| Namespace detail — `/admin/caching/namespaces/:namespace` | Effective policy with the source of each value, statistics, state and revision, recent operations | Actions: invalidate (by tags, tenant or whole namespace), suspend, resume. Each action opens a confirmation describing scope, `fullyEffectiveBy` and impact (entries affected, approximate), requires a reason, and shows the receipt | `caching.entries:invalidate`, `caching.namespaces:suspend` |
| Operations — `/admin/caching/operations` | Operation history: time, kind, namespace, scope summary, outcome, evidence state | Filters and sorts of the operation catalogue; paginated | `caching.operations:read` |
| Operation detail — `/admin/caching/operations/:id` | Receipt with per-tier results, `unreadableAt`, `fullyEffectiveBy`, `removedBy`, removed count, evidence state | Retry of a partial or failed invalidation (new idempotency key, same selector) where permitted | `caching.operations:read`; retry needs the original permission |
| Reset (dialog from Overview) | Explains that every copy becomes unreadable and sources will reload | Typed confirmation of the installation name; reason required | `caching:reset` |

Common behaviour: loading, empty, unavailable (with retry), no-access (`401`/`403`, no data shown) and partial states are distinct and announced. Actions the user lacks are hidden, and the server enforces them anyway. Validation messages appear beside the field and are announced; a failed command keeps the dialog open with the safe error and its correction. Revision conflicts reload the namespace and explain the change. The workspace never shows keys, tags previously submitted, subjects or values. It meets WCAG 2.2 AA, works by keyboard and screen reader with focus returned after dialogs, reflows by container down to 320 CSS pixels, supports light and dark modes, and times and numbers are formatted through Clock and the effective locale. Administration pages are never framed or cached.

### Help

| Context / topic | Audience and access | Required coverage | Locale / contribution constraints |
|---|---|---|---|
| `caching.overview` | Workspace users | What the service does and does not do; tiers; health states; why a cache fault only slows things down | `en-GB` initially; source-owned `help/` resources under ADR-0011; no Help runtime dependency |
| `caching.namespaces`, `caching.namespace-detail` | Workspace users | Declarations, effective policy and its sources, classifications, audiences, consistency and bounds, refusals and what to tell the source owner | As above |
| `caching.invalidation`, `caching.suspension`, `caching.reset` | Holders of the corresponding permission | When to use each, scope, `fullyEffectiveBy`, partial outcomes and retry, effect on load | As above |
| `caching.operations`, `caching.erasure` | Holders of `caching.operations:read` | Receipts, evidence states, subject erasure coverage and timing | As above |
| `caching.errors` | Workspace users | Each administrative error and its correction | As above |

Developer documentation is the root `CONTRACT.md`, maintained with each contract revision: composition example; settings and precedence; every export with inputs, outputs and codes; declaring a namespace, choosing key inputs, partitions, audiences and tags, and common mistakes; read-through, fencing and invalidation from an outbox subscriber; revocation-sensitive and personal namespaces; limits, guarantees and what is not guaranteed; permissions and routes; storage register and infrastructure requirement. Operators' runbook content (shared-tier outage, restore, reset) is part of the help topics above.

### Interface messages

| Message key / key family | Usage and coverage | Approved parameters | Locale / formatting constraints |
|---|---|---|---|
| `caching.error.*` | One key per error code plus `caching.error.unknown` | Field or setting name where listed | `en-GB` initially; fallback exact locale, language, `en-GB`, key |
| `caching.workspace.*` | Every heading, label, column, filter, action, confirmation, hint, empty, loading, stale, unavailable and no-access text and announcement | Named typed values: counts, durations, namespace, instant | Numbers, durations and times through the effective locale and Clock; pluralisation by CLDR; no concatenated sentences |
| `caching.status.*`, `caching.outcome.*`, `caching.reason.*` | Labels for every service, tier, namespace and operation state, store outcome and miss or refusal reason | None | As above |

Namespaces, codes, identifiers and declaration purposes are shown as codes, not translated. Caching caches no translations of its own; content translation is out of scope (Localisation).

## Headless surface

All service operations, protected status/admin/custody and error definitions work without Vue or Nuxt, subject to the same authority, settings and enabled modes; only HTTP and embedded workspace require Nuxt. Headless consumers must honour the same scope, no-store disclosure and receipt semantics. No direct browser cache handle, component events or slots beyond the host's route placement; the workspace owns its workflow. Native help and messages are contributed from owner resources via the governing composition mechanism; no receiving-service runtime import. The capability declaration exposes all 15 named conceptual interfaces. `errorCatalogue` is the immutable source catalogue using the Error Normalisation root's Catalogue type; `normaliseCachingError` accepts the same raw/code/context/disclosure inputs as normaliseError with this catalogue pre-bound, returning the provider's Result. The settings, signals, help and message definitions are declarative public contributions (no network access to discover them); exact canonical contribution registration must be reconciled with the selected composition tooling before integrated acceptance; source contributions use NamespaceContribution. Public task registration returns only the sweep task when shared enabled.

### Storage and host obligations

Memory copies are process-local, discard on shutdown and subject to TTL and eviction. The optional shared database uses disposable unlogged derived entries, and durable barriers, namespace state and operation receipts. Source data is never owned or mutated. The host supplies restricted owner-scoped migration/runtime connections; separate credentials, regional isolation, encryption at rest for personal/confidential copies, no secrets in source or client. Ensure backups and restores exclude derived entry content (UNLOGGED alone does not establish logical-backup exclusion); verify restoration empty and durable control records preserved. No other capability may read the schema. No browser storage or cookies. Physical sweep and retention bounds are defined above; host must arrange sweep and monitor failure. The host determines applicable notices, consent and lawful processing; no optional telemetry containing personal identifiers. See the owner-maintained storage register for inventory; consumers need no private schema knowledge.

## You will hit this

Source integration: choose a namespace that contains every factor affecting the outcome, obtain authorised partition and audience before lookup and again before returning any result, supply source revision when required, and tag all applicable subjects. Store only an explicitly cacheable, source-authorised JSON projection; use a fill ticket acquired before the source read. For example a source can call `readThrough(key, async () => ({value: await readAuthorisedSummary(), sourceRevision: currentSourceRevision, tags: ['booking:resource:r-81']}))` after authorisation; before disclosure recheck source authority. A committed source event triggers `invalidate({selector:'tags',partition:key.partition,tags:['booking:resource:r-81'],minRevision:nextRevision,reason:'source-changed'})`; retry failed/partial effects via the source's existing outbox. Never infer permission from a cache result. Do not share loaders between different full keys, use cache as an access-decision authority, or use staleness for revocation-sensitive values. A loader that returns authoritative absence uses `{absent:true,sourceRevision:...}`; absence is not an error or permission denial. No scope widening during outage.

All commands validate before effects. Optional absent properties are omitted, not null; reject unknown key inputs and contradictory selectors. Identifiers are case-sensitive opaque strings; no coercion. JSON representation for HTTP uses identical field names, UTF-8, finite numbers, integer revisions and UTC instant strings. Scope comes from the trusted bound authority, not HTTP query/body; query tenantId only selects within its explicit grant. For command idempotency preserve the original receipt/status on exact replay within 24 hours; a new operation attempting to complete a known partial/failed effect requires new key and original authorised selector. Unknown completion may be queried/replayed with the original key. Do not expose selector digests or raw tags to reconstruct a retry; the authorised initiator resubmits its original facts. Reject stale or invalid tickets instead of trusting an age supplied by a consumer. A returned error or receipt never claims effects not established. Cancellation of a waiter never cancels another caller's source operation; no public cancellation token was approved; bounded shared calls and shutdown apply as specified, source owns loader deadlines. No automatic loader retry. Shutdown/failure does not close host-owned pools.

### Open architectural reconciliation (not a weakened guarantee)

The approved design has the following observable edge cases requiring owner resolution before the affected production acceptance. The target contract retains the published guarantees and deliberately does not choose a less secure interpretation.

- Erasure is stated as immediately unreadable at shared commit but layered and instance memory copies can remain visible up to a stated bound, especially when hints fail. The receipt distinguishes the shared commit from full effectiveness; do not claim immediate installation-wide erasure or enable a privacy-sensitive mode where that requirement cannot be proven. An approved clarification of sensitive tier eligibility/propagation is necessary.
- Subject tags are mandatory for personal classification, while subject erasure covers personal *and confidential* namespaces. Confidential projections containing personal data must not be accepted for production until tag requirements and erasure coverage are reconciled.
- Physical removal within two sweep intervals and bounded batches of 5,000/30 s may conflict at the million-entry workload or during outage. Do not assert a removal deadline without a feasible, qualified bound; resolve capacity and failure semantics with the owner.
- Source revision floors outlive entries by the barrier retention rule, but unrestricted fill-ticket lifetime and a later delayed write could defeat reclaimed barriers. The implementation must fail closed for unprovable ticket validity; ticket expiry and exact fencing retention need owner confirmation, not a speculative time limit.
- Typed authority binding and durable UUID generation require the provider reconciliation listed above. No protected/durable operational claim until resolved. The design permits memory-only local custody with no administration; typed service authority still must be verified.
- The governing native export rule permits justified exceptions; the design excludes cache export/import entirely. Retain no key/value enumeration; clarify whether operation receipt export is required independently of Audit evidence before accepting native-interrogation completeness.

These matters are raised against the authoritative design and provider owners; no other repository is changed by this preparation. Unaffected memory-only contract development and independent consumer doubles can proceed. Do not treat a mock as authorisation to deploy any unresolved operation.

### Compatibility and verification

Maintain contract version 1 through compatible additions only after consumer impact review. Removed members, changed meanings, narrowed inputs, weaker safety or changed observable effects are breaking; use governing ADR-0008 review, migration and independent consumer evidence. No runtime compatibility promise before acceptance. Keep the typed definitions, runtime validation, machine declarations and error/message resources aligned. Contract-conformant doubles use deterministic Clock, controlled loader interleavings, isolated namespace/partition/audience, immutable JSON snapshots, TTL, barrier/fencing, ordered revision and negative/stale rules; reproduce refusal, outage, scope and permissions, state conflicts, receipt certainty and idempotency. Never emulate a permission grant or silently simplify the guarantees. Use synthetic data, test-only provider fixtures, and no production security bypass. A mock cannot prove shared PostgreSQL durability, distributed propagation, security, performance or provider acceptance.

### Acceptance and mock conformance

Apply the governing standards and normative resources in RESOURCES.md. The following are future acceptance obligations, not executed evidence.

| Gate | Outcome / requirement reference | Acceptance condition |
|---|---|---|
| G2 | Complete contract (Settings, Host passes, operations and Permissions) | Every model, operation, outcome, reason, limit, setting, permission, route, response, error, diagnostic, evidence event and metric must be implemented and documented in root `CONTRACT.md`, with `STORAGE-REGISTER.md` and `infrastructure-requirements.json`. No undocumented export; consumers need no import of Caching |
| G2 | Messages and help (Screens) | `en-GB` catalogue covers every key used; help exists for every listed context; no hard-coded interface text |
| G3 | Declarations (Client and server functions) | Each validation rule and each activation refusal is produced by its condition; refused namespaces behave as never-stored misses; required namespaces fail startup; effective policy reports the most restrictive value and its source |
| G3 | Isolation (entry rules and Permissions) | With synthetic tenants A and B, groups, personal groups and two audiences, no lookup, statistic, receipt or error discloses or infers another partition's or audience's entries, including with crafted digest collisions in a test profile and with identical key inputs; tenant-scoped routes return `404` for other tenants |
| G3 | Freshness and staleness (Client and server functions) | Entries expire at TTL; stale results appear only within declared windows for eligible classes; backwards clock steps expire entries; negative entries respect their limit |
| G3 | Invalidation and fencing (Client and server functions) | Every selector invalidates exactly its scope; a fill started before an invalidation is fenced; duplicate and reordered invalidations and revision barriers never restore a superseded value; receipts report tier results truthfully |
| G3 | Cross-instance bound (Client and server functions) | With three instances on a real PostgreSQL, invalidation in an `installation` namespace is never followed by a covered hit after the bound, with hints delivered and with the hint channel cut; hint delivery within 1 s at 99th percentile |
| G3 | Read-through (Client and server functions) | 1,000 concurrent misses on one key cause one loader call; waiters with different partition or audience never share a result; loader errors propagate unchanged and are not cached; `ifErrorSeconds` behaviour labelled |
| G3 | Failure behaviour (entry rules and Host passes) | With the shared tier stopped, slowed beyond 100 ms or failing, handle operations return misses or outcomes within 100 ms and raise no exception; recovery commits namespace barriers before serving shared reads; crash empties entries while barriers, state and operations persist; clock failure yields misses |
| G3 | Capacity and limits (Client and server functions) | Each limit refuses or evicts as stated; one partition filling its namespace evicts only its own entries; sweep respects batch and time limits, skips overlapping runs and reports overdue |
| G3 | Performance (Client and server functions) | The latency and throughput targets are met on the reference environment |
| G3 | Administration and custodian (operations and Permissions) | Each route response is produced by its condition with `no-store`; idempotent replay returns the original receipt; conflicts return `409`/`412`/`428`; rate limits apply; subject erasure makes copies unreadable at commit and removes them within two sweep intervals, with no subject reference stored in clear |
| G3 | Evidence and signals (Permissions) | Each auditable operation commits its record before effect and reaches Audit or retries; diagnostics and metrics carry no keys, tags, subjects, tenants or values; sink failure never affects caching |
| G3 | Errors (Client and server functions) | Every reachable failure maps to its code with the stated category, retry and message key; default projection discloses no input |
| G3 | Independent consumption (Settings) | A minimal host built from `CONTRACT.md` alone composes Caching within 50 lines in memory-only mode and with the shared tier and administration; a framework-independent consumer uses the core without Nuxt |
| G3 | Workspace (Screens) | Each screen and state, permission-aware presentation, keyboard and screen-reader operation, WCAG 2.2 AA in light and dark modes and container reflow; owner visual approval against the reference composition |
| G4 | Representative consumers (Install and Host passes) | Reporting caches an eligible result with an access-profile audience and invalidates it from a committed source event; a revoked grant changes the fingerprint so the old entry is not returned; consumer behaviour is unchanged with Caching absent, refused or suspended |
| G4 | Privacy and tenant lifecycle (Permissions) | A Privacy rights request erases a subject's copies across namespaces and records Caching's custody receipt; tenant closure purges every partition of that tenant; restore from backup returns no erased copy |
| G4 | Administration in a composed host (operations, Permissions and Screens) | Installation and tenant administrators see only their scope; reset and suspension require recent AAL2 authentication; evidence appears in Audit and diagnostics in Logging, and metrics in Observability |

Shared-tier acceptance uses the Infrastructure `application-postgresql` resource; environments other than Docker Desktop development have no catalogued connection contract yet.
