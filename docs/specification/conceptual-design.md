# Caching

Let any artefact keep short-lived derived copies of its own results, safely and without becoming a second source of truth: scoped to the right tenant, group, person and audience, expired and invalidated predictably, and never served once the source says they are wrong.

## 1. Purpose and ownership

Caching is the platform's derived-result acceleration service. Source artefacts use it to avoid repeating expensive reads, calculations and renderings: Reporting for eligible report results, Page Builder for rendered fragments, Search for candidate links, Audit and Logging for definitions and summaries, Authorisation if it chooses to accelerate decisions within its own consistency bound. Its value is that every consumer gets the same isolation, freshness, invalidation and failure guarantees without designing them again, and that a cache fault can only ever cost time, never correctness or confidentiality.

It solves defects that otherwise recur in every consumer:

- cache keys that omit the tenant, group, caller scope, locale or revision that changed the result;
- copies served after the source changed, a grant was revoked or a person asked for erasure;
- a slow refill that started before an invalidation writing the old value back afterwards;
- many simultaneous misses on one key each repeating the same expensive source work;
- one tenant or namespace evicting everyone else's entries;
- cache outages that surface as application errors or, worse, as permissive fallbacks;
- copies that nobody can find, count, purge or account for.

| Who | Outcome Caching provides |
|---|---|
| Source artefacts and their developers | A namespace-bound handle with typed lookup, store, read-through and invalidation operations, explicit freshness and certainty in every result, and no cache technology in their own code |
| Composition host | One composition step; optional shared tier bound to the installation database; protected administration routes; signal hand-off to Logging, Audit and Observability |
| Installation administrators and operators (Domain 2) | Health, effective policy and statistics per namespace; scoped invalidation, suspension and reset with accountable receipts |
| Tenant administrators (Domain 3) | Status and invalidation limited to their own tenant's partitions, for support without operator involvement |
| Privacy and tenant lifecycle owners | A custodian interface that makes a data subject's or a tenant's derived copies unreadable at once and removes them within a stated bound |
| End users, indirectly | Faster responses that never show another party's data, never outlive a revocation bound and never survive erasure |

Caching owns:

- namespace declarations: their validation, activation, effective policy and operational state;
- the key and partition model, and the rule that no entry is visible outside its namespace, partition and audience;
- entry lifecycle: storage, freshness, permitted staleness, expiry, eviction, invalidation barriers and stale-fill fencing;
- coalescing of concurrent fills and bounded background revalidation;
- the memory tier and the optional shared tier, their capacity and health;
- invalidation, suspension, reset and subject or tenant purge operations, with their receipts and history;
- its error definitions, diagnostic, evidence and metric definitions, settings declarations, permissions, HTTP routes, workspace, help and interface messages.

Caching owns no business data. Every cached value is a derived copy whose meaning, correctness, cacheability ceiling and invalidation triggers belong to the source that stored it. A successful store means a copy was kept, never that anything was committed at the source.

| Responsibility outside the artefact | Owner |
|---|---|
| Meaning, correctness and revision of the cached information; deciding what is cacheable, for how long at most and when it changes | The source artefact owning the namespace |
| Deciding whether the caller may receive the result, before lookup and before disclosure | The source artefact, using Authorisation |
| Tenant, group, personal group and membership facts; principal standing | Identity |
| Sign-in, sessions and assurance; permission policy and access decisions | Authentication; Authorisation |
| Resolving the verified caller and decision before protected routes run | Application composition boundary under [IAM Integration](../../compositions/iam-integration/compositions-record.md#directed-authority-model) |
| Storing, approving and resolving effective setting values | Configuration, with the host passing effective values |
| Subject rights coordination, retention and purpose constraints | Privacy; legal holds with Legal Compliance |
| HTTP response caching, `Cache-Control` of host pages, CDN and browser caches | Host application and Site Hosting |
| Durable read models, search indexes, report results and rendered publications | Their own owners (Reporting, Search, Publisher and others) |
| Change events, outboxes and their delivery | The source artefact; Message Queue for transport |
| Diagnostic storage and search; accountable evidence custody; telemetry history and alerting; analytical reports | Logging; Audit; Observability; Reporting |
| Provisioning the database, its backups, encryption at rest and credentials | Infrastructure and the host |
| Running due scheduled work | Scheduler or the host's own task runner |

**Trust boundary.** The handle is a server-side, in-process interface used by trusted source code. Caching trusts the source to supply a partition and audience derived from verified request context, exactly as a source trusts its own database queries; it validates their shape, binds them into the key and refuses any lookup that would cross them. It never decides access, never treats a hit as permission and never accepts a partition, audience or namespace from a browser. Administrative surfaces are protected by the composition boundary and enforce scope again on the server.

**Form.** A framework-independent TypeScript core with a separable Nuxt layer for the server plugin, routes and workspace (ADR-0001, ADR-0009, ADR-0019). It runs in the application process (modular monolith); there is no cache server. The memory tier needs no infrastructure; the shared tier uses an owner schema in the installation's application PostgreSQL. Approved directions CACHE-01 (bounded service owning cache validity, no separate deployment presumed), CACHE-02 (per-namespace, risk-sensitive guarantees; bypass rather than pretend coherence) and CACHE-03 (stale reads only by explicit source opt-in for low-risk information) remain in force and are realised below.

## 2. Functional design and lifecycle

### Namespaces and declarations

A source opts in by contributing one immutable declaration per use case. The namespace is `<owner>.<use-case>`, where `<owner>` is the declaring artefact's identifier and `<use-case>` is 1–48 lowercase letters, digits and hyphens. A declaration is the source's statement of what is cached and what freshness it permits; Caching can only tighten it.

| Field | Type / default | Rules |
|---|---|---|
| `namespace` | Namespace | Required; owner must equal the contributing artefact as recorded by declarative composition |
| `revision` | Positive integer | Required. Any change to key inputs, value meaning, classification, scope or audience needs a new revision; entries of other revisions are unreachable |
| `purpose` | Token | Required; short reason code shown to operators |
| `classification` | `public`, `internal`, `personal` or `confidential` | Required. Secrets, credentials, keys, tokens and restricted evidence may never be cached |
| `partitions` | Set of `installation`, `tenant`, `group`, `personal` | Required, at least one; the partition kinds lookups may use |
| `audience` | `shared`, `principal` or `access-profile` | Required. `shared`: identical for every authorised reader of the partition; `principal`: per principal; `access-profile`: per effective-access fingerprint the source computes |
| `keyInputs` | 0–16 named inputs | Each: name (lower camelCase), type (`string`, `integer`, `boolean`, `enum`, `locale`, `revision`), required flag, `maxLength` (string, ≤ 512) or `values` (enum, ≤ 64). Every input that changes the result must be declared |
| `revisionModel` | `ordered`, `opaque` or `none` | Required. `ordered`: source revisions are non-negative integers that only increase; `opaque`: equality only |
| `ttlSeconds` | Default and maximum | Required; 1 ≤ default ≤ maximum ≤ ceiling (§5) |
| `stale` | Optional: `whileRevalidateSeconds`, `ifErrorSeconds` | Each 1–3600. Only for `public` or `internal`, `shared` audience, not revocation-sensitive |
| `negativeTtlSeconds` | Optional, 1–60 | Allows caching a source's authoritative "absent" result |
| `consistency` | `instance` or `installation` | `installation` requires `invalidationBoundSeconds` 1–300 |
| `revocationSensitive` | Boolean / false | True when the value depends on current access or standing. Forces `installation` consistency, no `stale`, no negative caching and a tier able to honour the bound |
| `tier` | `memory`, `shared` or `layered` | Required preference; see activation |
| `maxValueBytes` | Integer / global limit | ≤ global limit |
| `maxEntries` | Integer / 10,000 | Per namespace; per-partition cap is 10 % of it, minimum 100 |
| `subjectTagged` | Boolean | Required true for `personal` and confidential declarations eligible to contain personal data; each subject-bearing value carries a `subject:` tag for every data subject it describes. Public/internal projections contain no personal data, regardless of whether source disclosure is public. |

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

1. No operation reads, counts or invalidates across partitions except the purge and administrative operations in §3, which act only on an explicitly authorised scope.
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
| Store | Value and fill facts | Reject undeclared shapes as errors. Clamp the requested TTL to the effective maximum. Refuse the store, as an outcome, when the value exceeds its size limit, a subject-bearing value lacks required subject tags (including confidential personal data), or a tag is supplied to a namespace not declared subjectTagged, an `ordered` source revision is older than the current entry or a revision barrier (`superseded`), or the fill ticket is older than any barrier now covering the key or its tags (`fenced`) | `stored` with expiry, or `superseded`, `fenced`, `refused`, `suspended`, `unavailable`; never an error for runtime conditions |
| Read-through | Lookup inputs and a source loader | On hit return it. On miss, coalesce concurrent calls for the identical full key in the process into one loader call; all waiters receive its result. Store the loader's result with the ticket taken before loading. A loader failure is never cached and propagates unchanged to every waiter, unless `ifErrorSeconds` permits returning a still-held stale value, labelled as such | `hit`, `stale`, `loaded` or `loaded-not-stored` with the store outcome |
| Background revalidation | A `stale` result returned under `whileRevalidateSeconds` | One in-process revalidation per key using the loader of the call that found it stale; at most 4 concurrent per process; dropped, not queued, beyond that | Next lookup sees the refreshed entry; failures only diagnosed |
| Negative entry | Loader reports the source result as authoritatively absent and the namespace allows it | Stored like a value with `absent: true` for at most `negativeTtlSeconds` | Lookups return `hit` with `absent: true` |
| Expiry | Current time passes fresh, then stale, limit | Entry is no longer returned; physical removal is lazy (memory) or by the sweep (shared) | `miss` reason `expired` |
| Eviction | Namespace, partition or tier capacity reached on store | Memory: least recently used within the namespace, then across namespaces in proportion to use over quota. Shared: earliest expiry first within the namespace, then the partition. A partition over its cap evicts only its own entries | Store succeeds; evictions are counted |

**Invalidation barriers.** Every store and barrier obtains a strictly increasing sequence, ordered atomically at the effect point for the affected scope, not merely at allocation. Invalidation commits a barrier for the scope:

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

**Consistency guarantee.** For an `installation` namespace, once `invalidate` returns `applied`, no instance returns a covered entry after the namespace's `invalidationBoundSeconds`, and none from the shared tier at all. For an `instance` namespace, the invalidating instance is immediately consistent and others within the entry TTL. These ordinary propagation bounds do not weaken immediate subject erasure: an applied subject-erasure barrier is effective on all eligible tiers at linearisation, regardless of hint delivery. Caching promises no exactly-once fill or general global atomic purge.

### Operational states

| State machine | States and transitions |
|---|---|
| Namespace | `declared → active` or `refused` at activation; `active ⇄ suspended` by administrators (a suspended namespace bypasses all reads and stores); `active` or `suspended → retired` when a later composition no longer declares it (its entries become unreachable and are swept) |
| Tier health | `unknown → available ⇄ degraded → unavailable → available`. Degraded: latency over target or hints lost; unavailable: operations failing or timing out (100 ms per shared-tier call). While unavailable, its lookups miss with reason `unavailable` and stores return `unavailable` |
| Service | `starting → ready` or `degraded → stopping → stopped`. `degraded` when the shared tier is enabled but unavailable, or the sweep is overdue; the memory tier keeps working |
| Administrative operation | `accepted → applying → completed`, `partial` or `failed`; evidence `pending → recorded` or `failed`. Purge/erasure stays applying while physical removal is pending; overdue or uncertain removal is partial/failed according to effect certainty. Later verified removal updates progress without clearing the missed-deadline fact. |

**Recovery of the shared tier.** When the shared tier returns to `available` after being unavailable, Caching commits a namespace barrier for every `installation` namespace before serving shared reads, because invalidations may have been refused meanwhile. Sources must retry invalidations that returned `failed`; their committed outbox delivery normally does this. After a database crash or restore, the entry table is empty by design (below); barriers, namespace state and operation history are durable. Invalidate previous-generation tickets and reconcile pending purge obligations, with original deadlines, before resuming affected reads.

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

**Deletion capacity.** Before shared activation, the host supplies the positive independently verified shared-entry removal capacity (at most 1,000,000) for the selected provider and sweep cadence. Verify on the selected provider that at the declared maximum concurrent entry load (up to the approved million-entry envelope) the aggregate union of entries covered by the worst-case installation/subject/tenant purge can be deleted and absence verified within two sweep intervals, including competing fills and administrative work. Each sweep uses bounded batches of at most 5,000 rows and at most 30 seconds per run; repeated batches within a run are allowed. Give pending purges first claim on the sweep budget in earliest-deadline order, then ordinary expiry, control-record cleanup and evidence retry with bounded fair progress. Coalesce overlapping work by scope/generation, preserving each receipt and original deadline. Reserve sufficient service capacity for pending purge obligations; bound admitted entries to the smaller of configured quotas and the verified capacity envelope, evict disposable entries or refuse new stores rather than admitting more work than can be removed. Never refuse or postpone an authorised erasure because the cache is full. If the selected provider cannot demonstrate this envelope, tighten admission or refuse the affected shared namespace; the source remains available. Downtime beyond the deadline is an explicit operational failure, not a compliant removal: keep affected entries unreadable, mark overdue, reconcile and prioritise removal on recovery before resuming affected reads. This is a measured acceptance requirement, not a claim that the current database has achieved throughput.

Durable operations (all administrative and custodian operations when the shared tier is enabled) are recorded before they take effect, are idempotent by an idempotency key (24 hours; the same key with a different request is refused), and are kept for `caching.operations.retentionDays`. Without the shared tier, custodian operations apply to the local process. For subject-bearing namespaces only verified single-instance operation is eligible; subject erasure installs its local barrier and removes covered copies atomically, returning immediate `fullyEffectiveBy`. Other non-subject memory purges report only verified local effect and peer TTL bounds. Administration cannot be enabled.

### Scheduled and asynchronous work

| Activity | Trigger and constraints | Behaviour | Failure, overlap and recovery |
|---|---|---|---|
| `caching.sweep` | Host task every `caching.sweep.intervalSeconds` (default 300 s); shared tier only | In batches of at most 5,000 rows within 30 s per run: prioritise pending purge deadlines, verify absence and update receipts; remove expired, invalidated and retired entries; reclaim barriers and operation records only when safe and no removal/evidence obligation remains; retry pending Audit hand-offs | Overlap prevented by a database advisory lock: a second run exits as `skipped`. Missed runs are not replayed; the next run continues. Readiness is `degraded` if no run completed for three intervals. Each run is idempotent |
| Background revalidation | Stale read | As above | Bounded, best effort, never retried |
| Signal flush | Every `caching.signals.intervalSeconds` (default 60 s) | Hand aggregated metrics and batched diagnostics to the signal sink | Dropped batches counted in health; never blocks cache operations |
| Invalidation hints | Each committed barrier | Publish and receive hints | Lost hints covered by the ordinary L1 bound; subject erasure does not depend on hints |

Caching publishes no business events and needs no outbox: cache contents and operations are not facts other artefacts must learn about. It consumes no events itself; sources subscribe to their own or others' events and call `invalidate`.

### Persistence (shared tier)

The logical namespace and PostgreSQL owner schema are both `caching`. The host supplies a `pg`-compatible pool (ADR-0012) scoped to that schema with a runtime role that does not own the tables; migrations use a separate owner role. Models use PascalCase and fields lower camelCase.

| Model | Storage characteristic | Contents |
|---|---|---|
| `CacheEntry` | Disposable: PostgreSQL `UNLOGGED`, so it is emptied after a crash, not replicated and restored empty from backups | Namespace, declaration revision, key digest (unique with namespace), partition kind, `tenantId`, `groupId`, audience digest, tag digests (indexed), source revision, sequence, `storedAt`, `freshUntil`, `staleUntil`, `absent` flag, value size, value (JSON) |
| `CacheBarrier` | Durable | Namespace or all, partition selector (kind and identifiers, tenant-wide or all), key or tag digest, `minRevision`, sequence, `createdAt`, `expiresAt`, operation reference |
| `NamespaceState` | Durable | Namespace, active revision, declaration digest, state, state revision, reason code, changed at, changed by (opaque actor reference) |
| `CacheOperation` | Durable | Identifier (UUIDv4 from UUID Generator), kind, scope, selector summary and request digest, idempotency key digest, actor and purpose references, outcome, per-tier results, `unreadableAt`, `fullyEffectiveBy`, `removedBy`, removal status, confirmed `removedAt`, removed count and missed-deadline fact, evidence state, `createdAt`, `completedAt`, `expiresAt` |

Rows carry their tenant and owning group where they belong to one (Security §16.3.2). Erasure operations store only a digest of the subject reference. Each barrier insert and each operation's state change is one transaction; entry stores are single-row upserts guarded by the barrier and revision checks in the same statement. There is no reconciliation with sources: every entry is disposable, and uncertainty is resolved by missing.

The implementation publishes `STORAGE-REGISTER.md` and `infrastructure-requirements.json` with one optional requirement, `cache-database` (kind `database`, port `database`, PostgreSQL 18, owner-scoped roles and migrations, verified physical removal capacity; failure behaviour: shared tier unavailable, removal progress qualified and affected entries unreadable, eligible memory tier and sources unaffected). A Redis-compatible tier is outside this design; adding one would be a compatible new tier justified under the infrastructure requirements.

### Operating envelope

Representative workload: up to 16 application instances per installation, 500 namespaces, 1,000,000 shared entries, 5,000 lookups and 500 stores per second per instance. The admitted shared entry count must also fit the independently verified two-sweep physical-removal capacity; this is a ceiling, not an assumed database throughput.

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

## 3. Public interfaces

The root `CONTRACT.md` of `nuxt-layers/caching` publishes these interfaces with exact exports and signatures and must not narrow them. Consumers never import Caching: the host passes each one `cacheFor('<namespace>')`, typed by Caching's published contract definitions, as it passes `storageFor` for files.

### Information models

| Model | Fields and constraints |
|---|---|
| Declaration | As in §2 |
| Partition | `kind`; `tenantId`, `groupId` as the kind requires |
| Key | `inputs`: map of declared input names to values; `partition`; `audience` (required unless `shared`) |
| Fill facts | `sourceRevision` (required unless model `none`; integer for `ordered`, opaque token ≤ 128 for `opaque`); `ttlSeconds` (optional, positive integer); `tags` (optional list); `observedAt` (qualified source observation time, required for ticketless admission); `fillTicket` (opaque pre-observation ticket, required when observation ordering cannot otherwise be qualified); one-hour non-renewable admission validity as in §2 |
| Lookup result | `status`: `hit`, `stale`, `miss`; `value` and `absent` on hit or stale; `reason` on miss: `absent`, `expired`, `invalidated`, `suspended`, `refused`, `disabled`, `unavailable`; `tier`; `sourceRevision`, `observedAt`, `storedAt`, `freshUntil`, `staleUntil`, `ageSeconds` where held; `fillTicket` on miss when storing is allowed |
| Store result | `outcome`: `stored`, `superseded`, `fenced`, `refused`, `suspended`, `unavailable`; `reason`; `expiresAt` when stored |
| Load result | Lookup fields plus `status` `loaded` or `loaded-not-stored`, the store result and `revalidationFailed` when a stale value was returned after loader failure |
| Loader result | `value` or `absent: true`; fill facts; `cacheable` (default true) |
| Invalidation request | `selector` (§2), its `keys`, `tags` and `partition` or `tenantId` or `all`; optional `minRevision`; `reason` token; `idempotencyKey` for durable operations |
| Receipt | As in §2 |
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

Handle operations need no permission: the host binds each handle to the namespaces the consumer declared, and the consumer authorises its own callers. A handle cannot name another owner's namespace. Handle operations are asynchronous and await bounded cache I/O, return no partial effects and are safe to repeat: lookups are reads, stores are guarded upserts, invalidations are idempotent barriers. Administrative and custodian operations run with the bound authority the composition boundary supplies; scope is checked again before any effect. All list queries use opaque cursors bound to scope, filters and sort, with `limit` 1–100 (default 25).

| Query | Filters | Sort |
|---|---|---|
| List namespaces | `owner`, `state`, `tier`, `classification`, namespace prefix | `namespace` (default), `hitRatio`, `entries`, `bytes`, each ascending or descending, namespace as tie-breaker |
| List operations | `kind`, `outcome`, `namespace`, `from`, `to` (half-open, on `createdAt`) | `createdAt` descending (default) or ascending, identifier as tie-breaker |

### HTTP API

The `cache-http` routes exist only when `caching.administration.enabled` is true. The host supplies the ADR-0012 resolveCaller(event) and decide(caller, action, resource) shapes through the trusted composition boundary. Caching owns the typed and HTTP adapter which resolves verified caller and scope, requests a decision for each exact operation and resource, enforces applicable assurance/recency and denies unavailable or mismatched decisions before effects and protected disclosure. A verified machine grant never confers human privilege; Privacy and tenant lifecycle actions require explicit service identity and scoped permission. Caching invokes no IAM provider directly. Missing binding refuses protected methods; enabling a route without a conforming binding fails startup with CACHING_INVALID_CONFIG. Every response carries `Cache-Control: no-store`; errors use Error Normalisation's Problem Details projection (RFC 9457). Commands require an `Idempotency-Key` header (1–96 characters) and accept JSON bodies of at most 64 KiB.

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
| `CACHING_INVALID_DECLARATION` | Declaration fails §2 rules / invalid | Namespace refused (startup refused if required); no | Namespace and rule |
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

## 4. Roles, permissions and data protection

### Permissions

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

Erasure reaches all eligible subject-bearing copies through the subject operation. Applied erasure makes all covered copies unreadable at the barrier linearisation point; shared subject-bearing copies have no L1 and single-instance memory deletes atomically. Physical removal completes within two sweep intervals at the verified capacity and availability envelope; overdue, unconfirmed or unavailable work is an explicit failure with the obligation retained until confirmed removal. No consumer may treat a pending removal deadline as confirmation. The host excludes derived entry contents from all backups, including logical backups; entries restore empty and retired generations remain fenced. Restore cannot revive an erased copy. Legal holds never require keeping a derived copy: holds preserve authoritative records with their owners. Caching reports its own custody outcome to Privacy and never claims the source's erasure.

### Accountable evidence and diagnostics

Caching emits three kinds of signal through a host-composed signal sink; Logging, Audit and Observability store them under their own contracts. Signal failure never affects cache operations, and Caching never reports a failure to submit a signal through the same sink.

**Audit evidence** (Audit Evidence Schema v1, standard capture tier). The durable `CacheOperation` row is committed first; hand-off to Audit follows and is retried by the sweep for up to 7 days, after which evidence is `failed` and diagnosed. Each event carries verified producer/scope, attributable actor and service, stable operation identity, outcome, approved scalar receipt facts, reason, request and correlation references and occurrence time. Freeze the assertion at the observed barrier outcome; do not mutate it on retry or misstate pending deletion as completed. Validate the matching accepted retained Audit receipt before marking evidence recorded. Handle invalidations by sources are not audited: they are routine source behaviour.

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

Live statistics come from Caching (§3); history, alerting and trends are Observability's, and analytical reports Reporting's, using these metrics. Caching offers no report definitions of its own.

**Not Applicable — CDC-11 (native import/export exception):** Cached entries, keys and values are disposable copies, not portable source records. Caching's scoped operation receipts are operational control metadata, including potentially sensitive actor and Privacy references; bulk extraction defeats deliberate non-enumeration and minimisation. Caching supplies authorised, bounded native operation-history and status interrogation with scope, qualified effect and observed time; even pending or unaccepted evidence remains available through authorised native queries. Audit owns independent export of accepted evidence under separate export authority. This justified exception under the Capability Standard adds no export permission, endpoint or Reporting dependency; sources and Privacy retain their source rights obligations. **CDC-18:** Caching applies no policy, commercial or procedural authority; freshness ceilings are technical settings, and every access or procedural decision stays with its owner.

## 5. Dependencies and composition

| Dependency or contribution | Public contract / resource | Required or optional | Behaviour when unavailable or failing |
|---|---|---|---|
| Clock | `current-time` through the host clock provider; `temporal-formatting` for the workspace | Required; formatting optional with the workspace | Without trusted time nothing can be judged fresh: lookups miss, stores return `unavailable`, invalidations return a `failed` receipt and administration fails with `CACHING_TIME_UNAVAILABLE`; never an exception into the source |
| Cryptographic | `content-digests` using approved `sha256-v1`, exact scoped bytes, explicit current policy and authority | Required | Not composable without approved profile/authority; runtime failure misses or refuses affected effects |
| Error Normalisation | Catalogue schema 1 and normalisation | Required | Not composable without it |
| UUID Generator | `generate-uuid` (UUIDv4) | Required for durable operations | Administration and durable custodian operations unavailable |
| Database (`cache-database`) | ADR-0012 `pg`-compatible pool scoped to schema `caching`; Infrastructure `application-postgresql`, verified physical removal entry capacity | Optional; required for shared and layered tiers and administration | Shared tier unavailable, removal progress qualified; eligible memory and sources unaffected |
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

Provider binding follows the public contracts and approved conceptual designs: Clock supplies qualified time; Cryptographic uses its versioned content-digest request with verified installation, source, partition, context, approved policy and authority; Error Normalisation supplies the canonical schema and safe projection. UUID Generator supplies synchronous UUIDv4, canonical matching bits/text and qualified failure, with atomic uniqueness and at most three allocation attempts; missing or failing allocation refuses durable effects before mutation, never a weaker generator. Audit version 1 accepts the registered source assertion with stable operation identity, trusted producer context, defined scalar facts and qualified occurrence/outcome. Only an accepted matching retained evidence receipt confirms custody; retries preserve the exact barrier-outcome assertion and identity, while subsequent physical removal progress belongs to Caching's operation view. Logging receives only its approved DiagnosticInput semantics through the safe signal sink; dropped/unavailable hand-off is counted. Scheduler consumes the registered ADR-0012 task or the host's single conforming runner invokes it. Privacy receives Caching's scoped purge/erasure receipts and coordinates the request; Observability owns signal collection. Caching's public contract specifies complete consuming port shapes and mappings without inventing unpublished provider export names; absent bindings refuse affected operations and actual interoperability is an integrated acceptance obligation, not a prerequisite for independent design or test doubles.

**Dependency direction.** Caching imports no consumer, never queries Configuration, Identity or IAM, and its signal sink is a host-composed hand-off. Artefacts that Caching requires (Clock, Cryptographic, Error Normalisation, UUID Generator, Audit, Logging, Scheduler) must not require Caching; their designs use only internal caching. Observability is not a Caching requirement: it collects Caching's metric signals as a source contribution, so it may optionally use Caching for its own derived queries. Any other artefact, including Authorisation, Identity and Configuration, may consume Caching as an optional acceleration, keeping the graph acyclic (ADR-0016). A source must remain correct with Caching absent, refused or suspended.

### Settings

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

### Composition and lifecycle

A host composes Caching with one documented operation within the ADR-0012 50-line ceiling: extend the Caching layer (or call the framework-independent factory), pass installation identity, independently approved Cryptographic policy and authority, settings, qualified Clock, the optional scoped database pool and verified removal capacity, signal sink and selected declarations. A protected custodian or administrative mode also requires the common verified caller/access binding. Declarative composition collects declarations from the selected artefacts' public contributions and binds each consumer's `cacheFor` handle. Enabling administration adds the route binding and optional workspace placement. Caching owns its mode-specific adapters; the host supplies existing policy, scope and resources, not reusable cache logic.

| Phase | Behaviour |
|---|---|
| Startup | Validate settings and declarations; with the shared tier, run pending migrations with the migration role, verify the schema version and generation tables, commit a barrier for `installation` namespaces whose stored declaration digest changed, and start hint listening. Activate namespaces. Shared-tier failure leaves the service `degraded`, not failed, unless a required namespace needs it |
| Ready | Handles operate; routes open when bound |
| Settings reload | Re-activate; changed effective policies apply to later operations; existing entries keep their stored expiry but never beyond a lowered maximum |
| Shutdown | Refuse new administrative commands with `CACHING_NOT_READY`; let in-flight calls finish for up to 5 s; stop revalidation and hints; flush signals once; release connections. Memory entries are discarded |

Provider change or restore: the shared tier is rebuilt by use; operators may run reset to clear memory copies in surviving instances.

## 6. Presentation, help and internationalisation

Caching is headless by default. One optional, embeddable administration workspace (`administration-workspace`) follows the Presentation Standard's operational workspace reference (Logging), using UI components and the effective theme. The host places it and shows its navigation entry only to holders of `caching.presentation:read`. In tenant context every view is limited to the selected tenant; the tenant is the one the host bound, never a selector in the page.

| Screen and default route | Purpose and presentation | Interaction and behaviour | Operations and permissions |
|---|---|---|---|
| Overview — `/admin/caching` | Service state, tier health with observed time, hit ratio, entries and bytes per tier, last sweep, hint lag, namespaces by state, recent failed or partial operations | Refreshes every 15 s while visible and on demand; health labels never shown as current once older than two refreshes (marked stale) | `cache-status`; `caching.status:read` |
| Namespaces — `/admin/caching/namespaces` | Table: namespace, owner, classification, tier, consistency, state, hit ratio, entries, bytes, refusal reason | Filters and sorts of §3; paginated; empty state explains that sources opt in | `caching.status:read` |
| Namespace detail — `/admin/caching/namespaces/:namespace` | Effective policy with the source of each value, statistics, state and revision, recent operations | Actions: invalidate (by tags, tenant or whole namespace), suspend, resume. Each action opens a confirmation describing scope, `fullyEffectiveBy` and impact (entries affected, approximate), requires a reason, and shows the receipt | `caching.entries:invalidate`, `caching.namespaces:suspend` |
| Operations — `/admin/caching/operations` | Operation history: time, kind, namespace, scope summary, outcome, evidence state | Filters and sorts of §3; paginated | `caching.operations:read` |
| Operation detail — `/admin/caching/operations/:id` | Receipt with per-tier results, `unreadableAt`, `fullyEffectiveBy`, `removedBy`, removal status, confirmed removal time/count and missed-deadline fact, evidence state | Retry of a partial or failed invalidation (new idempotency key, same selector) where permitted | `caching.operations:read`; retry needs the original permission |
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

## 7. Acceptance criteria

Apply the [Architecture](../../standards/architecture-standard.md), [Capability](../../standards/capability-standard.md), [Engineering](../../standards/engineering-standard.md), [Nuxt Layer](../../standards/nuxt-layer-standard.md), [Composition](../../standards/composition-standard.md), [Identity and Access](../../standards/identity-and-access-standard.md), [Security](../../standards/security-standard.md) (§16 in particular), [Privacy](../../standards/privacy-standard.md) and [Presentation](../../standards/presentation-standard.md) standards, the [Installation Architecture](../../architecture/installation-architecture.md) and [Persistence](../../architecture/persistence.md). External standards: RFC 8259 JSON values, [RFC 9110](../../../RESOURCES.md#rfc-9110) conditional requests, [RFC 9457](../../../RESOURCES.md#rfc-9457) Problem Details, [RFC 9562](../../../RESOURCES.md#rfc-9562) UUIDs, [OpenTelemetry semantic conventions](../../../RESOURCES.md#opentelemetry-semantic-conventions), [PostgreSQL](../../../RESOURCES.md#postgresql), [WCAG 2.2](../../../RESOURCES.md#wcag-22) and the [UK GDPR and Data Protection Act 2018](../../../RESOURCES.md#uk-gdpr--data-protection-act-2018) as applied through the Privacy Standard.

| Gate | Outcome / requirement reference | Acceptance condition |
|---|---|---|
| G2 | Complete contract (§§2–5) | Every model, operation, outcome, reason, limit, setting, permission, route, response, error, diagnostic, evidence event and metric in this record is implemented and documented in root `CONTRACT.md`, with `STORAGE-REGISTER.md` and `infrastructure-requirements.json`. No undocumented export; consumers need no import of Caching |
| G2 | Messages and help (§6) | `en-GB` catalogue covers every key used; help exists for every listed context; no hard-coded interface text |
| G3 | Declarations (§2) | Each validation rule and each activation refusal is produced by its condition; refused namespaces behave as never-stored misses; required namespaces fail startup; effective policy reports the most restrictive value and its source |
| G3 | Isolation (§§2, 4) | With synthetic tenants A and B, groups, personal groups and two audiences, no lookup, statistic, receipt or error discloses or infers another partition's or audience's entries, including with crafted digest collisions in a test profile and with identical key inputs; tenant-scoped routes return `404` for other tenants |
| G3 | Freshness and staleness (§2) | Entries expire at TTL; stale results appear only within declared windows for eligible classes; backwards clock steps expire entries; negative entries respect their limit |
| G3 | Invalidation and fencing (§2) | Every selector invalidates exactly its scope; a fill started before invalidation is fenced, including after ticket/observation expiry, barrier reclamation, equal sequence, restore and clock discontinuity; duplicate and reordered invalidations and revision barriers never restore superseded values; receipts report tier results truthfully |
| G3 | Cross-instance bound (§2) | With three instances on a real PostgreSQL, invalidation in an `installation` namespace is never followed by a covered hit after the bound, with hints delivered and with the hint channel cut; hint delivery within 1 s at 99th percentile. Subject-tagged layered preference tightens to shared-only, multi-instance memory is refused; applied subject erasure has identical unreadable and fully-effective times, even with cut hints and concurrent fills |
| G3 | Read-through (§2) | 1,000 concurrent misses on one key cause one loader call; waiters with different partition or audience never share a result; loader errors propagate unchanged and are not cached; `ifErrorSeconds` behaviour labelled |
| G3 | Failure behaviour (§§2, 5) | With the shared tier stopped, slowed beyond 100 ms or failing, handle operations return misses or outcomes within 100 ms and raise no exception; recovery commits namespace barriers before serving shared reads; crash empties entries while barriers, state and operations persist; clock failure yields misses |
| G3 | Capacity and limits (§2) | Each limit refuses or evicts as stated; one partition filling its namespace evicts only its own entries; sweep respects batch and time limits, skips overlapping runs and reports overdue. Demonstrate two-sweep verified removal at the admitted capacity with competing and overlapping work; expiry, unavailable storage, overdue execution, preserved deadlines, retry and recovery never falsely certify deletion |
| G3 | Performance (§2) | The latency and throughput targets are met on the reference environment |
| G3 | Administration and custodian (§§3, 4) | Each route response is produced by its condition with `no-store`; idempotent replay returns the original receipt; conflicts return `409`/`412`/`428`; rate limits apply; subject erasure makes all eligible copies unreadable at barrier linearisation, removes them within two sweep intervals under the verified capacity envelope and reports overdue/unconfirmed removal honestly, with no subject reference stored in clear |
| G3 | Evidence and signals (§4) | Each auditable operation commits its record before effect and reaches Audit or retries; diagnostics and metrics carry no keys, tags, subjects, tenants or values; sink failure never affects caching |
| G3 | Errors (§3) | Every reachable failure maps to its code with the stated category, retry and message key; default projection discloses no input |
| G3 | Independent consumption (§5) | A minimal host built from `CONTRACT.md` alone composes Caching within 50 lines in memory-only mode and with the shared tier and administration; a framework-independent consumer uses the core without Nuxt |
| G3 | Workspace (§6) | Each screen and state, permission-aware presentation, keyboard and screen-reader operation, WCAG 2.2 AA in light and dark modes and container reflow; owner visual approval against the reference composition |
| G4 | Representative consumers (§§1, 5) | Reporting caches an eligible result with an access-profile audience and invalidates it from a committed source event; a revoked grant changes the fingerprint so the old entry is not returned; consumer behaviour is unchanged with Caching absent, refused or suspended |
| G4 | Privacy and tenant lifecycle (§4) | A Privacy rights request erases a subject's copies across namespaces and records Caching's custody receipt; tenant closure purges every partition of that tenant; restore from backup returns no erased copy |
| G4 | Administration in a composed host (§§3, 4, 6) | Installation and tenant administrators see only their scope; reset and suspension require recent AAL2 authentication; evidence appears in Audit and diagnostics in Logging, and metrics in Observability |

Complete subject tagging, bounded native interrogation without export, protected typed and HTTP bindings, exact provider hand-off/receipt semantics and safe absence modes must be independently verified as part of the corresponding acceptance gates above. No material conceptual decision remains open. Shared-tier acceptance uses the Infrastructure `application-postgresql` resource; environments other than Docker Desktop development have no catalogued connection contract yet.
