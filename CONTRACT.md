# Caching public contract

| Item | Definition |
|---|---|
| Artefact | Caching, foundation service, in-process framework-independent TypeScript core with optional Nuxt layer |
| Package | `@nuxt-layers/caching` |
| Contract | 1.0.0-target (compatibility identifier 1); current native development package 0.1.0 |
| Status | Approved target contract; the merged 0.1.0 development candidate implements a narrower native memory-only surface, documented in the current baseline appendix below. Target exports, shared storage, administrative and integration behaviour are not established as implemented or independently accepted. |

Caching owns disposable derived copies, namespace policy, isolation, validity, coalescing, capacity and invalidation, with optional protected administration and privacy custody. The source remains authoritative for correctness, permitted cacheability, revision, access, disclosure and change notification. Never use Caching as an authoritative read model, session or permission store, credential store, durable business record, CDN or browser cache. A failure must affect performance only; source access and correctness remain unchanged. No separate cache server.

**Development distinction:** the target examples and signatures below specify intended behaviour, not the exports of the current native package. For the existing package use the [current native consumer contract](#current-native-consumer-contract-010); this does not constitute acceptance of the target or current operational readiness.

## Install

After independent acceptance, select an exact compatible accepted Git revision under ADR-0008 and install with the host's genuine frozen lockfile. For Nuxt composition extend `@nuxt-layers/caching` once; the optional layer registers only the enabled routes/resources and presentation. The headless Node ESM entry is `@nuxt-layers/caching/core`; browser-safe types only are exported from `@nuxt-layers/caching/contracts`. The package root is the Nuxt layer, not a browser runtime. Node/Nuxt development baseline is Node 26.14.0, Nuxt 4.7.1, Vue 3.5.47, Vue Router 5.6.1; runtime compatibility must be independently established. Framework peers are optional for headless use. No provider-specific dependency enters consumer handles.

The host alone imports the composition factory, calling it once, not one time per namespace. Example of the target memory-only composition (the qualified clock and verified source contribution come from the host's selected public providers):
```ts
import { composeCaching } from '@nuxt-layers/caching/core'
import type { NamespaceDeclaration } from '@nuxt-layers/caching/contracts'
const declaration: NamespaceDeclaration = {
  namespace: 'booking.advisory', revision: 1, purpose: 'advisory-summary',
  classification: 'public', partitions: ['group'], audience: 'shared',
  keyInputs: [
    { name: 'query', type: 'string', required: true, maxLength: 512 },
    { name: 'ruleRevision', type: 'revision', required: true },
    { name: 'sourceRevision', type: 'revision', required: true },
    { name: 'locale', type: 'locale', required: true }
  ],
  revisionModel: 'opaque', ttlSeconds: { default: 30, maximum: 30 },
  consistency: 'instance', tier: 'memory', subjectTagged: false
}
const caching = await composeCaching({
  installationId, cryptoPolicy, cryptoAuthority, // trusted host context and approved digest policy
  clock: qualifiedClock, // the host's qualified now() provider
  declarations: [{ owner: 'booking', declaration }]
})
const bookingCache = caching.cacheFor('booking.advisory')
// Bind bookingCache only to the declaring owner; it never imports Caching at runtime.
```
This Booking example is limited to explicitly public, non-personal advisory projections in the verified owning-group partition. The query key is a canonical bounded representation of every filter (resource, interval, quantity, pagination and category/location); if not representable within its declaration, bypass rather than truncate. Require current known source and rule revisions. Restricted or revocation-sensitive results require a separately accepted declaration and qualified audience/consistency, or bypass. No stale, negative, entitlement, receipt, hold or access-decision cache; use a fill ticket, recheck authority on return, invalidate after source commits and never authorise a Booking mutation from a hit. The host selects the declarations from trusted, public artefact contributions; the literal above illustrates their shape, not a second host-owned cache policy. Shared mode adds the scoped database and migrations, task registration, and settings; administration additionally supplies Audit and protected binding; optional workspace consumes UI, effective theme and temporal formatting. No custom host cache adapter, store or route implementation is permitted. Register returned tasks with the host's sole runner. The Nuxt plugin binds the same composed service; it does not initialise a second service. Route placement and presentation enablement are host choices; no dynamic runtime registry. Do not install a substitute as production.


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
  removalCapacityEntries: number // positive validated envelope, at most 1,000,000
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
  operationId: Ref; purpose: Token; reason?: Token; requestId: Ref; correlationId?: Ref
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
// Server-only ADR-0012 input shapes. The host provides verified facts; Caching
// binds each operation and scope using its own route/typed-call adapter.
export type CachingPermission = 'caching.presentation:read' | 'caching.status:read' |
  'caching.operations:read' | 'caching.entries:invalidate' | 'caching.namespaces:suspend' |
  'caching:reset' | 'caching.partitions:purge' | 'caching.subjects:erase'
export interface VerifiedCaller {
  tenantId: Ref | null; subjectId: Ref | null
  assurance: { level: 'aal1'|'aal2'|null; phishingResistant: boolean; authenticatedAt?: Instant }
  actor: { kind: 'human' } | { kind: 'service'; serviceId: Ref; source: string }
}
export interface CachingResource {
  type: 'caching.installation'|'caching.tenant'|'caching.namespace';
  id: Ref; scope: Scope; namespace?: string; partition?: Partition
}
export interface AccessDecision {
  allowed: boolean; reason: string
  requirement?: { minimumLevel: 'aal1'|'aal2'; phishingResistant: boolean; maxAuthenticationAgeSeconds?: number }
}
export interface ProtectedBinding {
  resolveCaller(event: unknown): Promise<VerifiedCaller | null>
  decide(caller: VerifiedCaller, action: CachingPermission, resource: CachingResource): Promise<AccessDecision>
}

export interface CachingInputs {
  installationId: Ref
  cryptoPolicy: import('@nuxt-layers/cryptographic').Policy
  cryptoAuthority: import('@nuxt-layers/cryptographic').Authority
  clock: ClockPort
  declarations: readonly NamespaceContribution[]
  settings?: CachingSettings
  database?: DatabaseBinding
  signals?: SignalSink
  // Optional protected composition contribution, required for enabled routes.
  protectedBinding?: ProtectedBinding
  presentation?: false | { paths?: Partial<Record<'overview'|'namespaces'|'namespace'|'operations'|'operation', string>> }
}
```

The database connection shape is the applicable structural subset of ADR-0012's pg-compatible pool, not a new database SDK. Host owns pools, credentials, transport security and connection lifetime; Caching owns migrations and releases its acquired clients, not the host's shared pool. Separate migration and runtime identities; application PostgreSQL 18 with owner schema `caching`, owner-local grants and policies. Supply dedicated listening connections when shared tier enabled. Runtime cannot run DDL. The host verifies encrypted-at-rest protection before enabling sensitive shared copies. The host supplies the provider's independently verified removalCapacityEntries envelope for the selected sweep cadence and resource allocation; Caching enforces the smaller of that count and configured quotas across the installation atomically. Refuse shared operation if the envelope is missing, invalid, exceeded without safe eviction, or no longer qualified; do not assume a throughput number. Requalification is required if provider capacity or sweep cadence changes. No Redis/Valkey, Temporal, external object storage or external HTTP dependency.

Clock must be trustworthy server time (`now(): string` UTC); no default fallback where assurance is missing. Source observation times cannot replace Clock. Host supplies installation identity and independently approved Cryptographic policy and authority. Direct library dependencies:
 
- Cryptographic contract 1, root `generateDigest(Request & {content: Content})`, profile `sha256-v1`. Caching constructs context from verified namespace/partition facts: installation is the host installationId, source is caching, purpose identifies cache-key, cache-tag, cache-audience or cache-command, resource is the namespace or installation operation type, resourceVersion is the declaration revision where applicable. Translate installation scope to platform/installation ownership; tenant, group and personal to the corresponding Cryptographic scope, tenant ownership when tenantId exists, installation ownership otherwise; group and personal include groupId. Installation-wide control digests use platform scope; tenant selectors remain tenant-scoped. Use exact typed length-prefixed bytes as content `{kind:'bytes',bytes}`. Pass current cryptoPolicy and cryptoAuthority unchanged; require approved create-and-read profile and valid authority for that context; accept only status success with profile sha256-v1, version 1, algorithm SHA-256 and exactly 32 bytes. Digest elsewhere is no proof of identity or authority. Refuse startup if required digest policy missing/disabled; runtime failure produces unavailable/miss or qualified command failure. No fallback digest.
- Error Normalisation root `normaliseError(raw,inputCode,catalogue,context?,disclosure?)`, schema 1, package 0.1.0. Use only safe public projection; Caching owns its code catalogue and HTTP mapping.
- UUID Generator's approved design defines synchronous generate-uuid of numeric literal 4 returning either `{ok:true,value:{text:string,bytes:Uint8Array,version:4,variant:2}}` or `{ok:false,error:{source:'uuid-generator',revision:string,inputCode:string,outcome:'rejected'|'failed'}}`. The Caching-owned library integration consumes precisely that semantic interface; bind the published root `generateUuid(4)` and narrow to version 4 only after verifying the result. Accept lower-case canonical v4 text with RFC variant and matching 16 octets, enforce uniqueness in the durable owner store, at most three allocation attempts, never reuse or fall back to v7/time/random strings. Missing provider or failed allocation refuses durable operations with CACHING_STORE_UNAVAILABLE before effect; memory without durable operations does not allocate. Implement independent test doubles at this owner-local dependency boundary; these are not production providers or additional host APIs.

The `SignalSink` is a Caching-owned hand-off, not a provider API. It never delivers keys, subject references, raw tags or values. For native Audit contract 1 use `submit(event, assertion): Promise<AuditReceipt>` with a host-verified registered Caching producer context. Map EvidenceSignal to schemaVersion 1, sourceEventId equal to durable operation id for one terminal outcome (stable on retries), type and version as declared, action equal to event type, target `{owner:'caching',type:'cache-operation',id:operationId}`, occurrenceTime and observationTime from qualified occurrence fact, correlationId where permitted. Map applied to committed, failed to failed and partial to unconfirmed; preserve exact cache outcome as a declared token fact. Register approved field rules for outcome, reason/purpose, per-tier outcomes, notification and qualified unreadability/full-effect/removal timing, counts and opaque Privacy case reference; omit absent fields. Only approved scalar facts in the definition, never nested receipts, subject identifiers, raw selectors or keys. Source, actor, service and scope come from registered verified producer/context, not assertion claims; delegated or machine proof and applicable admission/retention policy must be preserved in the hand-off across retries. Sink returns recorded true only on matching sourceEventId, status accepted, retained disposition and evidenceId; a matching accepted duplicate qualifies. Pending, rejected, uncertain, unavailable and mismatched receipt remain pending, with stable retry identity, then fail after seven days. Audit owns independent custody and export, not the cache effect. A source's durable cache receipt is never itself Audit acceptance. Freeze the evidence assertion at the barrier outcome, including the initial removal deadline and any confirmed removal facts at that point; subsequent removal progress belongs to the durable operation view, never mutate a retried assertion or claim completion in Audit unless actually observed. The existing event is evidence of the cache barrier outcome, not proof of later physical erasure.

Logging's approved diagnostic-intake design accepts DiagnosticInput v1 and reports qualified hand-off. The host-bound sink maps each approved code/severity/time to version 1, definitionVersion 1, stable bounded eventId, occurrenceTime, context.operation, approved category/classification/purpose and retention/disclosure/preservation policy references. Only approved attributes from safe declared counts, flags and bounded tokens; no identifiers or payload beyond permitted references. Retain producer context independently, never infer scope from diagnostic content. Use local submit or batch hand-off where available; drop unaccepted/unavailable diagnostics and count them. Observability accepts the published signal facts via its source registration; timestamps and instrument labels remain bounded; collection failure has no effect. No new transport or Logging/Observability export name is assumed. The registered runner consumes the exact returned `tasks: {name,every,run}[]` ADR-0012 structure; `every` is seconds, run only under registered Caching sweep identity. When Scheduler is selected, bind schedule-registration/occurrence-dispatch to this task; otherwise the host's single conforming runner invokes it. No second scheduler or host-owned sweep logic.

Protected binding implements the ADR-0012 caller and access shapes above; it is supplied by the trusted application composition boundary. Caching owns the mapping from its operations to permissions and scopes: installation resource id is installationId, tenant resource id is tenantId, namespace resource id is namespace; scope always supplied separately, explicit partition when selected. Every selector is validated against the granted scope (tenant-wide for that tenant explicitly, no all/install selectors for tenant callers). A permission decision for one resource, action or scope cannot be reused for another. The host maps these facts to the existing IAM public provider contracts and registers the permission vocabulary. Current IAM Integration does not yet return the common ports; the composition boundary can bind published Authentication and Authorisation operations with verified Identity scope, but must fail closed if it cannot establish the full facts. No private source import, reverse dependency or presumed provider export. The common shape is sufficient to implement and double Caching independently. Production integration remains subject to canonical provider acceptance.

### Provider and consumer reconciliation

| Provider or relationship | Required interface / reconciliation | Binding and failure |
|---|---|---|
| Clock | Published contract 1.3, compatibility 1: qualified `now(): string`, optional formatting | ClockPort; no clock fallback for cache validity |
| Cryptographic | Target contract 1: generateDigest, sha256-v1 and approved Request | Exact inputs/results above; no operational guarantee prior to acceptance |
| Error Normalisation | Published package 0.1.0, catalogue schema 1 | Direct public normaliseError; capability version not separately published |
| UUID Generator | Published target contract 1, `generateUuid(4)` | Owner-local synchronous v4 binding above; fail durable operations if unavailable |
| Audit | Published target contract 1, submit and AuditReceipt | Verified producer, stable assertion/receipt mapping above; mandatory when administration enabled |
| Logging | Approved diagnostic-intake, root contract unpublished | Optional SignalSink boundary; missing or refused hand-off drops and counts |
| Scheduler | Approved schedule-registration/occurrence-dispatch, root contract unpublished | ADR-0012 task registration, host runner alternative |
| Configuration | Published contract 1, declaration/effective settings | Host contributes settings and supplies values; no runtime query dependency |
| UI / Theme Manager | Published development contracts; UI component discovery and effective theme | Optional workspace supplied only when accepted presentation binding is available |
| IAM Integration / Authorisation / Authentication | Common ADR-0012 resolveCaller/decide shapes; legacy IAM lacks combined ports; Authorisation development contract 4 | Explicit Caching-owned protected binding; conforming provider or fail closed; no runtime IAM import |
| Privacy | Approved custodian coordination, root contract unpublished | Calls Caching's protected purge/eraseSubject and reads its qualified receipt; verified Privacy service grant |
| Observability | Approved signal-intake, root contract unpublished | Consumes Caching's safe metrics through sink; no dependency |
| Location | Published target contract, optional cache-read/write/invalidation | Caching's owner-bound cacheFor handle, compatibility 1; source remains authoritative |
| Billing, Booking, Reporting, Search | No accepted root contract retrieved | Same optional namespace-bound handle; approved conceptual interactions suffice for independent work |

All other catalogue-listed consumers use the same owner-bound handle. Provider authors retain future package entry point ownership. Published compatible versions are declared where known; an unpublished contract version is explicitly null, not a promise of compatibility. The typed Caching boundary is complete for independent production core and doubles without needing provider implementation or private code. Binding unavailable providers is an integration/operational acceptance step, not further Caching conceptual design. No framework, Configuration, IAM or Scheduler runtime import in memory-only mode.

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
  removalStatus?: 'pending'|'completed'|'overdue'|'unconfirmed'; removedAt?: Instant
  removalDeadlineMissed?: boolean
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
  forAuthority(event: unknown, scope: Scope): ScopedAdministration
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

`cacheFor` is host-only: unknown or undeclared names cannot be used; a refused declared namespace returns its bypass handle. `forAuthority(event, scope)` is the server composition adapter, not a token-issuing API. It accepts only a trusted request or verified machine execution context. Each method freshly resolves the caller and checks the precise permission and resource through the supplied ports before execution and before protected disclosure; do not expose a resolved caller object as a credential. Neither the scope selection nor an event property authorises a caller. The adapter passes verified authority internally to handlers; no raw client event, caller assertion or fabricated decision is accepted by a handler. A null caller gives CACHING_UNAUTHENTICATED, absent/failed/expired/ambiguous decision gives CACHING_AUTHORISATION_UNAVAILABLE or CACHING_FORBIDDEN as applicable. A mismatched tenant or out-of-scope resource gives CACHING_NOT_FOUND. Missing binding refuses protected methods; enabling protected routes without the binding fails startup. Human assurance must meet both the permission table and any stricter decision requirement, using qualified Clock for recency; never turn a service grant into human AAL. Service identity must be independently verified as the registered Privacy or tenant lifecycle owner for the corresponding custodian action, with explicit scoped permission. Installation scope is a separate decision, not inferred from a null tenant. A service with null subjectId is permitted only with verified service identity and explicit service permission; anonymous humans are refused.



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
| `subjectTagged` | Boolean | Required true for `personal` and any `confidential` declaration eligible to contain personal data; every subject-bearing stored value must carry a `subject:` tag for each data subject it describes. Public/internal declarations must not contain personal data; classify subject-bearing projections as personal or confidential regardless of public disclosure. |

**Activation.** At startup Caching validates every selected declaration, computes its effective policy and activates it, or refuses it with a reason. A declaration is refused when it is invalid, conflicts with another (same namespace and revision but different content, or a namespace claimed by another owner), or needs a guarantee the bound tiers cannot give:

- `installation` consistency with the `memory` tier when more than one application instance may run (the host declares `caching.instances.multiple`);
- `shared` or `layered` tier when the shared tier is not enabled;
- `personal` or `confidential` values in the shared tier when the host has not declared the database encrypted at rest;
- an `invalidationBoundSeconds` smaller than the layered L1 maximum age when L1 is used;
- a subject-tagged or personal namespace using memory in a multi-instance installation; a layered subject-tagged namespace is tightened to shared-only effective tier (no L1 reads or copies). Confidential declarations without subjectTagged attest the absence of personal data; a false or unqualified attestation means bypass, never store. Every shared namespace requires a verified deletion-capacity envelope for tenant/partition purge; subject-bearing namespaces additionally require encrypted-at-rest storage. A personal partition or principal audience containing personal data must be classified and tagged accordingly. A single-instance memory namespace with subject data requires a verified lifecycle/custodian binding before activation; otherwise refuse its guarantee.

A refused namespace is not an application failure: its handle works and every call behaves as a miss that is never stored, so the source simply reads its own data. A declaration marked `required` by the host makes refusal fail startup instead. The effective policy is the most restrictive of the declaration, the deployment ceilings and any installation override; effective values are reported with their source.

**Tiers.** `memory` keeps entries in the process, invisible to other instances. `shared` keeps them in the installation database, visible to all instances. `layered` keeps a short-lived process copy (L1, at most `caching.layered.l1MaxAgeSeconds`) in front of the shared copy. Subject-bearing entries may never occupy a peer-local tier that can disclose them without synchronously observing the erasure barrier. For shared subject-bearing entries use shared-only lookups, no fallback on provider failure. In verified single-instance memory, serialise barrier installation, lookup acceptance and fill/store acceptance; discard covered local copies before certifying the barrier. A deployment which changes to multiple instances must retire such local generations before permitting additional processes. Values are stored as canonical JSON (RFC 8259: objects, arrays, strings, finite numbers, booleans, null) and returned as independent, deeply immutable copies, so no consumer can alter another's view.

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
| Store | Value and fill facts | Reject undeclared shapes as errors. Clamp the requested TTL to the effective maximum. Refuse the store, as an outcome, when the value exceeds its size limit, a subject-bearing value lacks a required subject tag (including confidential personal data), or a tag is supplied to a namespace not declared subjectTagged, an `ordered` source revision is older than the current entry or a revision barrier (`superseded`), or the fill ticket is older than any barrier now covering the key or its tags (`fenced`) | `stored` with expiry, or `superseded`, `fenced`, `refused`, `suspended`, `unavailable`; never an error for runtime conditions |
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

Allocate a strictly increasing sequence at each barrier and guarded store, with ordering established atomically for the affected scope (transaction commit order, not merely allocation of sequence numbers). An entry is invalid when any covering barrier is newer or equal to its recorded generation. A fill ticket captures the full key, active declaration revision, tier generation, barrier observation sequence and qualified issue time before source loading; it is opaque, verified by Caching, non-renewable and usable for at most one hour (the approved barrier-retention grace). Reject mismatched, expired, unknown, future-dated, retired or restored-generation tickets as fenced, including replay after the associated barrier is reclaimed. A read-through or background refresh captures its own ticket before the loader; no retry refreshes an older source observation. A ticket issued before a covering barrier is fenced even if store and invalidation race, including tags known only when the value is supplied. Store validation and comparison against the applicable latest barrier/revision execute atomically with insertion. Read validation must linearise against the barrier; previously delivered copies cannot be retroactively recalled by Caching.

A tags barrier may also carry minRevision for ordered sources. Keep the greatest applicable floor; refuse older observations even with a ticket. Duplicate and out-of-order invalidations must not restore an older floor. Ticketless stores are permitted only when the source supplies a qualified observedAt obtained at its authoritative observation from the same trusted clock domain: no more than one hour old, not in the future, newer than every covering barrier, and source revision valid against all retained floors. Otherwise return fenced (or superseded for an older revision). For source models which cannot prove this observation ordering, require a pre-load ticket. The source guarantees observation freshness and invalidation on changes; Caching does not infer source correctness. A store attempted long after barrier reclamation cannot use a pre-barrier observation because its admission lifetime has expired. Do not renew observedAt for stale data.

Retain barriers for at least 24 hours and the effective maximum entry lifetime (including any permissible stale window) plus one hour, whichever is greater; reclaim only when all covered entries and admissible pre-barrier tickets/observations have become unreachable. A clock discontinuity, uncertain generation, missed recovery checkpoint or restore invalidates outstanding tickets and requires barriers/reconciliation before reads or stores resume. Do not reclaim a floor on uncertain time or outstanding covered entries. This preserves the approved minimum retention and closes the delayed-fill race without imposing a new source API.

Tags are source-chosen strings of 1–200 characters, at most 32 per entry, such as `booking:resource:r-81`. The reserved family `subject:<opaque subject reference>` identifies data subjects for erasure. Only digests of tags are stored. Sources must include every subject in the returned projection, including related subjects and confidential entries; if coverage cannot be guaranteed within the 32-tag limit, refuse caching of the entire projection. Caching validates tag syntax and mandatory presence, never attempts identity discovery by inspecting values. Untagged confidential entries are eligible only when the namespace guarantees no personal data. On a subject erasure, apply tag barriers across every declared subject-bearing namespace (personal and confidential); no raw subject reference is retained. Reclassified or retired generations are invalidated before activation.

**Propagation across instances.** Shared-tier barriers are committed in one transaction and apply to every instance's next shared read. Each commit also publishes a best-effort hint (PostgreSQL `LISTEN/NOTIFY`) so other instances apply the barrier to their memory and L1 copies at once; a lost hint is covered because no L1 copy outlives its maximum age, which is never longer than the namespace's invalidation bound. Memory-tier namespaces with `instance` consistency receive hints when the shared tier is enabled; otherwise other instances' copies end at their TTL, and receipts say so.

**Consistency guarantee.** For an `installation` namespace, once `invalidate` returns `applied`, no instance returns a covered entry after the namespace's `invalidationBoundSeconds`, and none from the shared tier at all. For an `instance` namespace, the invalidating instance is immediately consistent and others within the entry TTL. Caching promises no exactly-once fill, no global atomic purge and no zero-lag propagation beyond these.

### Operational states

| State machine | States and transitions |
|---|---|
| Namespace | `declared → active` or `refused` at activation; `active ⇄ suspended` by administrators (a suspended namespace bypasses all reads and stores); `active` or `suspended → retired` when a later composition no longer declares it (its entries become unreachable and are swept) |
| Tier health | `unknown → available ⇄ degraded → unavailable → available`. Degraded: latency over target or hints lost; unavailable: operations failing or timing out (100 ms per shared-tier call). While unavailable, its lookups miss with reason `unavailable` and stores return `unavailable` |
| Service | `starting → ready` or `degraded → stopping → stopped`. `degraded` when the shared tier is enabled but unavailable, or the sweep is overdue; the memory tier keeps working |
| Administrative operation | `accepted → applying → completed`, `partial` or `failed`; evidence `pending → recorded` or `failed`. Purge/erasure stays applying while removal is pending; overdue/unconfirmed removal is partial/failed according to effect certainty, with durable progress and no deadline reset; verified later removal updates the operation view, retaining the missed-deadline fact. |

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

A **receipt** states the operation identifier (for durable operations), selector summary (counts, never raw tags or subjects), outcome (applied, partial, failed), per-tier results, peer notification, unreadableAt (shared barrier commit or single-instance local barrier), fullyEffectiveBy (latest possible visibility of a covered copy), and physical removal facts for purge/erasure. For subject erasure, applied requires every eligible tier to be unreadable at the barrier linearisation point: fullyEffectiveBy equals unreadableAt. In-flight fills are fenced; in-flight cache lookups that have not yet linearised verify the barrier before returning a hit. Sources retain responsibility for results already returned and authoritative loader results, including verifying permission before disclosure. Ordinary non-subject invalidation retains the approved bounded peer propagation; tenant or partition purge receipts distinguish this from immediate subject erasure. If coverage is uncertain, outcome is partial (at least one tier applied) or failed (no verified tier), never applied. Unavailable peers not needed for a subject barrier are not a failure when their copies were ineligible by activation policy.

Physical removal is separately qualified: removedBy is the deadline (no later than barrier commit plus two configured sweep intervals), not evidence of deletion; removalStatus is pending until exact covered entries are verified absent, then completed with removedAt and confirmed removedCount. Set removalDeadlineMissed true if completion was not verified by the original deadline; never clear it after recovery. If storage or execution is unavailable, record unconfirmed or overdue, retain the obligation and barrier, report partial/failed where effect coverage is uncertain, expose the current removal status through operation queries and escalate overdue health. No deadline extension or false completion on retry. An applied barrier alone never proves physical deletion. Replay the original command and receipt under the same idempotency key; readOperation returns current progress, and authorised retry uses a new key without resetting the original removal deadline. For single-instance local memory, deletion and barrier are synchronous; removedAt equals unreadableAt, removedBy is no later than that time, status completed. No physical deletion promise is made about a consumer's already disclosed copies.

**Deletion capacity.** Before shared activation, verify on the selected provider that at the declared maximum concurrent entry load (up to the approved million-entry envelope) the aggregate union of entries covered by the worst-case installation/subject/tenant purge can be deleted and absence verified within two sweep intervals, including competing fills and administrative work. Each sweep uses bounded batches of at most 5,000 rows and at most 30 seconds per run; repeated batches within a run are allowed. Give pending purges first claim on the sweep budget in earliest-deadline order, then ordinary expiry, control-record cleanup and evidence retry with bounded fair progress. Coalesce overlapping work by scope/generation, preserving each receipt and original deadline. Reserve sufficient service capacity for pending purge obligations; bound admitted entries to the smaller of configured quotas and the verified capacity envelope, evict disposable entries or refuse new stores rather than admitting more work than can be removed. Never refuse or postpone an authorised erasure because the cache is full. If the selected provider cannot demonstrate this envelope, tighten admission or refuse the affected shared namespace; the source remains available. Downtime beyond the deadline is an explicit operational failure, not a compliant removal: keep affected entries unreadable, mark overdue, reconcile and prioritise removal on recovery before resuming affected reads. This is a measured acceptance requirement, not a claim that the current database has achieved throughput.

Durable operations (all administrative and custodian operations when the shared tier is enabled) are recorded before they take effect, are idempotent by an idempotency key (24 hours; the same key with a different request is refused), and are kept for `caching.operations.retentionDays`. Without the shared tier, custodian operations apply to the local process. For subject-bearing namespaces only verified single-instance operation is eligible; subject erasure installs its local barrier and removes covered copies atomically, returning immediate `fullyEffectiveBy`. Other non-subject memory purges report only verified local effect and peer TTL bounds. Administration cannot be enabled.

### Scheduled and asynchronous work

| Activity | Trigger and constraints | Behaviour | Failure, overlap and recovery |
|---|---|---|---|
| `caching.sweep` | Host task every `caching.sweep.intervalSeconds` (default 300 s); shared tier only | In batches of at most 5,000 rows, within a 30 s run: prioritise pending purge deadlines; delete expired, invalidated, retired and purged entries; verify absence for removal receipts; delete expired barriers and operation records past retention only when no pending removal/evidence duty requires them; retry pending Audit hand-offs | Overlap prevented by a database advisory lock: a second run exits as `skipped`. Missed runs are not replayed; the next run continues. Readiness is `degraded` if no run completed for three intervals. Each run is idempotent |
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

Erasure reaches every eligible subject-bearing cache through the subject operation: unreadable at its barrier linearisation point, physically removed within two sweep intervals under the verified capacity and availability envelope. Single-instance memory removal is immediate; shared subject-bearing copies never use peer-local L1. Unavailable storage or missed removal deadline is an explicit failure and escalation, not qualified completion; verify actual removal before reporting completed. The source prevents reintroduction by ensuring authoritative erasure and revision/permission changes before refilling. This does not suspend the source's rights obligations. Backups hold no entries, because the entry table is unlogged and restored empty; restore therefore cannot revive an erased copy. Legal holds never require keeping a derived copy: holds preserve authoritative records with their owners. Caching reports its own custody outcome to Privacy and never claims the source's erasure.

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

**Not Applicable — CDC-11 (native export/import exception):** The approved Caching design excludes import/export of its disposable cache, keys and values. Operation receipts are bounded operational control metadata, often containing scoped actor and privacy case references, not portable business data; unrestricted bulk extraction would defeat deliberate non-enumeration and minimisation. Caching supplies authorised native bounded status and operation-history interrogation; disclose receipt projections only to the permitted scope, with observed time and qualified effect. Audit independently owns export of accepted evidence under its own export authority; unaccepted or pending operation history remains visible to authorised Caching operators through paginated queries, never implied to be exported by Audit. The governing Capability Standard permits justified exceptions; this preserves the explicit approved exclusion without adding an export permission, endpoint or reporting dependency. Privacy coordinates subject access with source and Audit owners; Caching does not export cached subject payloads. **CDC-18:** Caching applies no policy, commercial or procedural authority; freshness ceilings are technical settings, and every access or procedural decision stays with its owner.

## Screens

Caching is headless by default. One optional, embeddable administration workspace (`administration-workspace`) follows the Presentation Standard's operational workspace reference (Logging), using UI components and the effective theme. The host places it and shows its navigation entry only to holders of `caching.presentation:read`. In tenant context every view is limited to the selected tenant; the tenant is the one the host bound, never a selector in the page.

| Screen and default route | Purpose and presentation | Interaction and behaviour | Operations and permissions |
|---|---|---|---|
| Overview — `/admin/caching` | Service state, tier health with observed time, hit ratio, entries and bytes per tier, last sweep, hint lag, namespaces by state, recent failed or partial operations | Refreshes every 15 s while visible and on demand; health labels never shown as current once older than two refreshes (marked stale) | `cache-status`; `caching.status:read` |
| Namespaces — `/admin/caching/namespaces` | Table: namespace, owner, classification, tier, consistency, state, hit ratio, entries, bytes, refusal reason | Filters and sorts of the operation catalogue; paginated; empty state explains that sources opt in | `caching.status:read` |
| Namespace detail — `/admin/caching/namespaces/:namespace` | Effective policy with the source of each value, statistics, state and revision, recent operations | Actions: invalidate (by tags, tenant or whole namespace), suspend, resume. Each action opens a confirmation describing scope, `fullyEffectiveBy` and impact (entries affected, approximate), requires a reason, and shows the receipt | `caching.entries:invalidate`, `caching.namespaces:suspend` |
| Operations — `/admin/caching/operations` | Operation history: time, kind, namespace, scope summary, outcome, evidence state | Filters and sorts of the operation catalogue; paginated | `caching.operations:read` |
| Operation detail — `/admin/caching/operations/:id` | Receipt with per-tier results, `unreadableAt`, `fullyEffectiveBy`, `removedBy`, removal status, confirmed `removedAt` and removed count, evidence state | Retry of a partial or failed invalidation (new idempotency key, same selector) where permitted | `caching.operations:read`; retry needs the original permission |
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

All service operations, protected status/admin/custody and error definitions work without Vue or Nuxt, subject to the same authority, settings and enabled modes; only HTTP and embedded workspace require Nuxt. Headless consumers must honour the same scope, no-store disclosure and receipt semantics. No direct browser cache handle, component events or slots beyond the host's route placement; the workspace owns its workflow. Native help and messages are contributed from owner resources via the governing composition mechanism; no receiving-service runtime import. The capability declaration exposes all 15 named conceptual interfaces. `errorCatalogue` is the immutable source catalogue using the Error Normalisation root's Catalogue type; `normaliseCachingError` accepts the same raw/code/context/disclosure inputs as normaliseError with this catalogue pre-bound, returning the provider's Result. The settings, signals, help and message definitions are declarative public contributions (no network access to discover them); register them through the selected declarative composition tooling and verify exact mapping at integrated acceptance; source contributions use NamespaceContribution. Public task registration returns only the sweep task when shared enabled.

### Storage and host obligations

Memory copies are process-local, discard on shutdown and subject to TTL and eviction. The optional shared database uses disposable unlogged derived entries, and durable barriers, namespace state and operation receipts. Source data is never owned or mutated. The host supplies restricted owner-scoped migration/runtime connections; separate credentials, regional isolation, encryption at rest for personal/confidential copies, no secrets in source or client. Ensure backups and restores exclude derived entry content (UNLOGGED alone does not establish logical-backup exclusion); verify restoration empty and durable control records preserved. No other capability may read the schema. No browser storage or cookies. Physical sweep and retention bounds are defined above; host must arrange sweep and monitor failure. The host determines applicable notices, consent and lawful processing; no optional telemetry containing personal identifiers. See the owner-maintained storage register for inventory; consumers need no private schema knowledge.

## You will hit this

Source integration: choose a namespace that contains every factor affecting the outcome, obtain authorised partition and audience before lookup and again before returning any result, supply source revision when required, and tag all applicable subjects. Store only an explicitly cacheable, source-authorised JSON projection; use a fill ticket acquired before the source read. For example a source can call `readThrough(key, async () => ({value: await readAuthorisedSummary(), sourceRevision: currentSourceRevision, tags: ['booking:resource:r-81']}))` after authorisation; before disclosure recheck source authority. A committed source event triggers `invalidate({selector:'tags',partition:key.partition,tags:['booking:resource:r-81'],minRevision:nextRevision,reason:'source-changed'})`; retry failed/partial effects via the source's existing outbox. Never infer permission from a cache result. Do not share loaders between different full keys, use cache as an access-decision authority, or use staleness for revocation-sensitive values. A loader that returns authoritative absence uses `{absent:true,sourceRevision:...}`; absence is not an error or permission denial. No scope widening during outage.

All commands validate before effects. Optional absent properties are omitted, not null; reject unknown key inputs and contradictory selectors. Identifiers are case-sensitive opaque strings; no coercion. JSON representation for HTTP uses identical field names, UTF-8, finite numbers, integer revisions and UTC instant strings. Scope comes from the trusted bound authority, not HTTP query/body; query tenantId only selects within its explicit grant. For command idempotency preserve the original receipt/status on exact replay within 24 hours; a new operation attempting to complete a known partial/failed effect requires new key and original authorised selector. Unknown completion may be queried/replayed with the original key. Do not expose selector digests or raw tags to reconstruct a retry; the authorised initiator resubmits its original facts. Reject stale or invalid tickets instead of trusting an age supplied by a consumer. A returned error or receipt never claims effects not established. Cancellation of a waiter never cancels another caller's source operation; no public cancellation token was approved; bounded shared calls and shutdown apply as specified, source owns loader deadlines. No automatic loader retry. Shutdown/failure does not close host-owned pools.

### Governing design and integration acceptance

The six operative refinements are owner-approved and incorporated into the authoritative Caching conceptual design and descriptor at the revision recorded in RESOURCES.md (*Approved caching design*, *Caching descriptor*). Immediate subject unreadability, complete subject tagging, verified removal capacity and qualified progress, finite fill validity and safe barrier reclamation, the justified native export exception and Caching-owned provider interfaces are binding target requirements. No unresolved Caching architectural decision remains. The governing design pull request must be merged before the corresponding target contract pull request; this is a repository approval sequence, not a design ambiguity.

Provider contract versions not yet published remain explicitly undeclared; their approved conceptual operation semantics and Caching-owned port shapes suffice for independent implementation and test doubles. Never invent their public package exports or replace missing operational dependencies. Future provider publication, actual composed-host interoperability, real-provider capacity, operational security and performance remain implementation and integrated acceptance obligations. The target contract and declarations do not claim their execution or acceptance.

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
| G3 | Administration and custodian (operations and Permissions) | Each route response is produced by its condition with `no-store`; idempotent replay returns the original receipt; conflicts return `409`/`412`/`428`; rate limits apply; subject erasure makes copies unreadable at commit across every eligible tier and removes them within two sweep intervals at the verified capacity envelope; withheld hints, unavailable storage and missed deadlines never yield false completion, with no subject reference stored in clear |
| G3 | Evidence and signals (Permissions) | Each auditable operation commits its record before effect and reaches Audit or retries; diagnostics and metrics carry no keys, tags, subjects, tenants or values; sink failure never affects caching |
| G3 | Errors (Client and server functions) | Every reachable failure maps to its code with the stated category, retry and message key; default projection discloses no input |
| G3 | Independent consumption (Settings) | A minimal host built from `CONTRACT.md` alone composes Caching within 50 lines in memory-only mode and with the shared tier and administration; a framework-independent consumer uses the core without Nuxt |
| G3 | Workspace (Screens) | Each screen and state, permission-aware presentation, keyboard and screen-reader operation, WCAG 2.2 AA in light and dark modes and container reflow; owner visual approval against the reference composition |
| G4 | Representative consumers (Install and Host passes) | Reporting caches an eligible result with an access-profile audience and invalidates it from a committed source event; a revoked grant changes the fingerprint so the old entry is not returned; consumer behaviour is unchanged with Caching absent, refused or suspended |
| G4 | Privacy and tenant lifecycle (Permissions) | A Privacy rights request erases a subject's copies across namespaces and records Caching's custody receipt; tenant closure purges every partition of that tenant; restore from backup returns no erased copy |
| G4 | Administration in a composed host (operations, Permissions and Screens) | Installation and tenant administrators see only their scope; reset and suspension require recent AAL2 authentication; evidence appears in Audit and diagnostics in Logging, and metrics in Observability |

Shared-tier acceptance uses the Infrastructure `application-postgresql` resource; environments other than Docker Desktop development have no catalogued connection contract yet.

### Reconciliation-specific independent acceptance assertions

| Check | Observable assertion / prohibited effect |
|---|---|
| ER-01 immediate erasure | Use two or more instances, cut hints and hold in-flight loaders; a subject-tagged layered declaration uses shared-only reads, multi-instance memory is refused, and an applied erasure has identical unreadableAt and fullyEffectiveBy. None of the covered copies is returned by a lookup linearising after the barrier. On outage, no sensitive fallback hit. In single-instance memory, removal and barrier are atomic. |
| ER-02 tags | Personal and confidential-personal sources include all subject tags. Missing or excessive coverage refuses the complete entry; a confidential non-personal declaration cannot accept a subject-bearing projection. Erase all occurrences of a subject across applicable namespaces without exposing another tenant or raw subject reference. |
| ER-03 removal | On the reference provider at the admitted envelope (including overlapping purges, competing fills and worst-case scope), all covered rows are verified absent within two intervals using batches ≤5,000 and runs ≤30 seconds. Admission reduces/refuses when envelope cannot be sustained. Inject outage and overdue task; barrier stays effective, removal status unconfirmed/overdue, no confirmed removedAt; recovery retains original deadline and missed-deadline fact. Replay identical command returns original receipt; current query reflects actual progress. |
| ER-04 fencing | Freeze a fill across invalidation, 1-hour admission expiry, barrier reclamation, clock discontinuity, process restart and database restore. Every pre-barrier ticket/observation is fenced or superseded, even with equal sequence, out-of-order floor or uncertain commit; a valid fresh fill succeeds. No barrier reclaimed while any covered admissible copy remains. |
| ER-05 disclosure | No export/import, keys/values enumeration or private table read. A native operation page is scoped, bounded and qualified; only independently accepted Audit evidence may be exported using its author's permission. Pending evidence does not disappear from native queries or imply Audit custody. |
| ER-06 provider/authority | Exercise each Caching-owned port with independent doubles and actual selected public bindings. Reject missing/forged/expired caller facts, wrong tenant, service attempting human-only action, stale assurance, unknown/denied decision, disabled digest profile and failed UUID allocation before effect. Verify exact Audit assertion and receipt mapping including stable duplicate, pending and failed delivery; diagnostic/scheduler failure remains safe; no unapproved production provider fallback. |

The target integration contracts and mocks can be implemented independently. Actual provider interoperability, capacity, performance and security acceptance must be demonstrated against accepted implementations; these assertions are not executed evidence.


## Current native consumer contract (0.1.0)

Preserved from the merged native foundation baseline at 748d8593eae8a152def257c50d179b197671848e. This narrower development interface is not interchangeable with the target. No unimplemented target entry point, distributed guarantee or production acceptance is implied.


Contract 1; development candidate. Server-only TypeScript-typed ECMAScript package. Caching is disposable derived acceleration, never a system of record, access decision, or source transaction.

## Install

Install `@nuxt-layers/caching` from the accepted `github:nuxt-layers/caching#master` development revision after acceptance (record the resolved commit in the host lockfile). Node 26.14+, pnpm 12.25.1 development baseline. No Nuxt, database, external service or runtime package dependencies. Import only `composeCaching` and the public types from the package root. One call:

```ts
const caching = composeCaching({
  declarations, region, resolveCaller, decide, policy, source,
})
```

These are host-owned declarations and trusted ports defined below; no host-owned cache adapter is needed for the native provider. Close on host shutdown. No browser import, routes or environment variables.

## Settings

- `declarations: Declaration[]`: up to 128 immutable registrations; a duplicate or invalid declaration rejects composition. Each declares `namespace, owner, purpose, classification ('public'|'non-sensitive'), audience ('group'|'subject'), keyFields (1–32 unique names), maxTtlMs, maxStaleMs? (default 0), consistency ('local'|'distributed'), validate(Json): boolean`. TTL is positive; TTL plus stale allowance at most 24 hours. Only public source-owner opt-in may use stale results. Sensitive, personal, security-decision and secret material is not supported. Group audience requires the source to affirm identical results for all permitted callers; otherwise use subject audience. All semantic inputs (locale, policy context, filters, etc.) must be declared; values must be bounded strings. The host supplies opaque identifiers only, not raw personal data.
- `capacity`: defaults to 512 entries, 8 MiB serialised total, 64 KiB serialised entry; positive integers, max 10,000 entries and 64 MiB total. Native FIFO eviction. Payload plus metadata counts towards the entry limit.
- `region`: required deployment region identifier; must match live policy and provider region. `now?: () => number` defaults to system UTC epoch milliseconds. Monotonic elapsed time conservatively prevents clock rollback extending local retention; this is not a qualified UTC authority.
- `provider?: Provider`: dedicated host-supplied, server-side adapter; defaults to native memory. Only local consistency is currently supported; distributed declarations/adapters bypass with `unavailable / unsupported-consistency`. No Redis/PostgreSQL requirement, no implicit provider failover. Recompose cold after outage/restore/provider change; never import snapshots. A supplied provider must be empty at composition, dedicated to one service instance, preserve atomic operations and prove isolation, region, expiry and capacity before adoption. Do not share native service state among workers or claim global invalidation. No persistence, replicas or backups are supported in this baseline.

## Host passes

All ports accept synchronous or Promise results. Supply trusted server-only implementations from source, IAM and policy owners; never fabricate context. The package has no runtime dependencies on these capabilities. Missing/failed decisions or source/policy evidence prevent unsafe disclosure. The host is responsible for bounded execution of all ports and for source-owned transactional outbox delivery where invalidations originate from committed writes.

- `resolveCaller(event) => { tenantId, subjectId: string|null, assurance } | null` resolves live caller/session; never trust browser-supplied tenant, subject or assurance.
- `decide(caller, action, resource) => { allowed: boolean, reason: string }` must enforce live session standing, group access, audience, source ownership/delegation and risk-specific recency at each decision. Resource includes namespace, owner, tenantId, optional groupId, subjectId and opaque key digest. An absent group/subject in a purge means wider scope; authorise explicitly. No wildcard authorisation is inferred. Subject selectors are accepted only in subject-audience namespaces.
- `policy(caller,declaration,scope) => { allowed, revision, region, maxTtlMs, maxStaleMs }`: effective source, Configuration and Privacy restrictions, including legal holds and retention ceilings. Missing mandatory constraints deny; revision changes invalidate earlier copies on lookup. Mandatory erasure is coordinated through the authorised purge port, independently of a denied storage policy. Do not enable a use case if its jurisdiction, sensitivity, lawful disposition or cross-instance obligations cannot be met.
- `source(declaration,scope,inputs) => { version, validatedAt } | null`: authoritative current revision and validation time in epoch milliseconds. Source revisions are opaque immutable identifiers, never reused for different results; include all dependency versions and source policy changes. Return null if freshness is uncertain. Called on each potential hit and fill. This is a source-version check, not an authoritative value read; the caller retrieves values only via source-owned public contracts.
- Optional `audit(event) => { acknowledged }` receives requested/outcome invalidation and purge evidence and rejected privileged inspection/invalidation/purge attempts with opaque tenant/actor/group/subject/correlation identifiers and qualified status, no key or payload. Only actual acknowledgement counts. Each call waits at most 1 second; invalidation/erasure continues if audit is absent or fails and reports unconfirmed evidence. Host must arrange reconciliation and risk-specific operational escalation. Never infer durable Audit capture from provider success.
- Optional `diagnostic({namespace,operation,status}) => void` receives sanitised operational signals, no scope IDs, raw keys, payloads or provider errors; best-effort, at most eight outstanding calls. Host may connect Logging/Observability through actual public intake contracts, without treating diagnostic delivery as authoritative. No per-hit durable audit history.
- Optional `Provider` public type: `region, consistency, snapshot(key) -> {generation, entryToken?, entry?}, compareAndStore(key,generation,entryToken,entry) -> stored|superseded|unavailable, invalidate(selector) -> {generation,removed,coverage}, inspect(selector) -> {entries,bytes,coverage}, close()`. Snapshot and compare/store must be atomic per provider; compare/store must match both generation and the per-entry write token (absent for a miss), and assign a new opaque token on every write; invalidate must atomically remove matching entries and fence all outstanding fills, even when no entries match. A generation is opaque and not reused. Inspect is exact-selector, payload-free. Scope in every entry: tenantId, groupId, subjectId or null. Entries include namespace, version, policyRevision, region, validatedAt, expiresAt, discardAt, JSON payload. Validate provider return and preserve local-only coverage. Never retain entries beyond discardAt or return snapshots from a restored store. Only native provider has been implemented; no external adapter acceptance is claimed.

## Client and server functions

All functions are asynchronous, server-only. Public types: `Caching<Event>, Options<Event>, Declaration, Caller, Scope, Key, Selector, Provider, Lookup, Begin, Store, Invalidation, Inspection, Json`. A Key is `{namespace,groupId,inputs: Record<string,string>}`; tenant and subject are always resolved from the trusted event. Selector is `{namespace,groupId?,subjectId?}` within the resolved tenant.

- `lookup(event,key)`: hit or stale-permitted with JSON value, version, validatedAt, expiresAt, ageMs and resolved scope. Other results: miss, invalidated, rejected, unavailable with stable reason. Live access and policy checked before disclosure, current source version must equal cached version, and generation/entry must remain unchanged across checks. Stale is explicitly labelled; only source-approved public data and only if the live source revision is still qualified. TTL is not authority.
- `beginFill(event,key)`: ready with an opaque one-use, process-local object ticket or typed failure. Call before obtaining the authoritative result. Tickets expire at the effective TTL, are held in a bounded server-only registry (at most min(capacity, 512)), bind actor, key, policy, provider generation and entry token; never send them to a browser.
- `store(event,ticket,{version,validatedAt},value,ttlMs)`: stored with version/generation/expiresAt, or rejected, superseded, unavailable. Validate actual source-derived JSON and permitted lifetime; no automatic source write. The source's validatedAt starts the lifetime, not receipt time. Older or in-flight invalidated fills cannot resurrect entries. Source revision is rechecked before store. Obtain new ticket for every retry.
- `invalidate(event,key)`: authorised key invalidation. `purge(event,selector)`: authorised group, subject, namespace or tenant-scoped removal. Both return completed or uncertain, generation/removed when known, coverage (local or uncertain), audit (acknowledged or unconfirmed), correlationId; or typed rejection/unavailable. Duplicate or delayed events conservatively remove matching entries again; never reinsert payloads. Purge clears affected local aggregates. Any uncertain provider invalidation disables lookup and fill for the instance until a fresh, empty, reconciled provider is composed; scoped purge remains callable. No global completion assertion; all active instances must be addressed by the host or source use case disabled. For subject erasure, target all applicable subject-scoped namespaces; group representations must not contain personal data.
- `describe(event,selector)`: effective limits, region, local coverage, entry/byte count and bounded per-instance scoped counters (hit, miss, stale, invalidated, stored, superseded, rejected, unavailable, evicted). Counts are best-effort since first observation, capped at the entry capacity and expire after one hour of inactivity; unavailable or expired counters are not historical evidence. Exact group required; subject audience also requires exact subject. No keys, payloads or cross-tenant aggregates.
- `close()`: stop timers and discard all native data; further operations unavailable. Lifecycle is operator-owned; do not expose close to requests.

A failure is `{status:'rejected'|'unavailable'|'miss'|'invalidated'|'superseded',reason:string}`. Typical reasons: access-denied, policy-denied, invalid-key, invalid-selector, unsupported-consistency, source-unqualified, unqualified-copy, expired, invalid-fill, invalid-ticket, invalidated-ticket, expired-ticket, fill-capacity, invalidation-uncertain, context-changed, source-changed, invalid-freshness, provider-store, provider-or-context-unavailable, closed. Treat unknown or unavailable as no cached value. Source fallback is permitted only via the source's own authorised read; never turn rejection into permission.

## Permissions

`caching.lookup` for scoped reads; `caching.fill` only trusted source owners/delegated consumers; `caching.invalidate` only source-owner change or authorised operator; `caching.purge` privileged bounded disposal, including mandatory privacy actions; `caching.inspect` authorised operational aggregate only. Host decides exact resource, tenant/group/audience, risk and assurance; unknown/failed decisions deny. Purge is not a source deletion or confirmed global erasure.

## Screens

Not applicable. Optional future host-owned diagnostics only; no UI or automatic route.

## Headless surface

All operations above are available without Nuxt. Native memory is process-local, capacity bounded, timer-swept every second (subject to event-loop scheduling), no disk persistence or backup. Entries contain only approved derived non-sensitive JSON plus opaque scope, hashed logical identity, revision, policy, region and expiry. Counters and tickets are disposable, not evidence. Provider credentials are never consumed by the core. Native lookup is never authority; protected reads always recheck access and source version. No personal values, credentials or security decisions permitted. A host that cannot establish required freshness or all-copy erasure must not cache that use case. The source remains responsible for lawful authoritative disposition.

## You will hit this

Identifiers use 1–128 ASCII letters/digits/underscore/dot/colon/hyphen beginning with an alphanumeric character. Inputs are exact declared fields, at most 512 characters each. JSON depth and size are bounded. Provider invalidation fences all in-flight fills even outside the purged selector (conservative availability trade-off; their stored entries are not deleted). No cross-process coherence, durable metrics, exactly-once refresh, scheduled background work or global erasure is implied. Optional read-through is composed by the consumer with lookup, beginFill, its source read and store; no source work is executed by the cache. See the public example for a synthetic independent consumer. External providers, production acceptance and integrated source/IAM/Audit behaviour remain unverified.

## UUID Generator dependency binding

Provider: `UUIDGenerator` contract version 1 (`1.0.0-target`), root package `@nuxt-layers/uuid-generator`; consult its root `CONTRACT.md`. This is a required dependency for durable operations. The published target is sufficient for implementation and isolated contract substitutes, not proof of installed or operational compatibility.

Use the synchronous `generate-uuid` operation, `generateUuid(4)`. Accept only `result.ok === true` with the requested supported version, RFC variant 2, canonical lowercase `result.value.text` and matching 16-octet bytes; project the text to any existing owner-local ID-only binding. Do not change existing owner-local signatures or pass business context into the UUID library. No new host business service or provider API is implied.

Refuse affected durable operations before effect; memory-only operation does not allocate. Map `ok: false` or invalid provider output safely at the owner boundary without disclosing raw identifiers or provider exceptions. The record owner enforces scope and atomic uniqueness; retry a confirmed collision only within its bounded policy, never overwrite, and preserve an already allocated identifier on command replay or import. UUID validity does not grant access, prove existence, or establish trusted time. Test-only substitutes reproduce both successful and failed typed results; operational use requires independently accepted compatible revisions.
