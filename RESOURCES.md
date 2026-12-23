# Resources

The external documents this repository relies on. Other documents name these entries instead of linking outside the repository (ADR-0010). *Normative* entries bind the implementation; *Informative* entries do not.

## Governing architecture

Normative. General governing documents reviewed at `nuxt-layers/architecture` master commit `de36c73ea30f89d5e925d991cdfc10e8079408be`. The owner-approved Caching-specific refinements are incorporated at immutable revision `2f6a4de29064f8c8729f3aa25d06373efcf4a1c4` in [architecture PR #192](https://github.com/nuxt-layers/architecture/pull/192). That governing PR must merge before Caching PR #2; the design and descriptor rows reference this exact revision, not an assertion that it is already on master.

| Entry | Governs | Verified reference |
|---|---|---|
| Architecture instructions | Machine-assisted development entry point | [AGENTS.md](https://github.com/nuxt-layers/architecture/blob/de36c73ea30f89d5e925d991cdfc10e8079408be/AGENTS.md) |
| Development protocol | Development method and acceptance gates | [CONTRIBUTING.md](https://github.com/nuxt-layers/architecture/blob/de36c73ea30f89d5e925d991cdfc10e8079408be/CONTRIBUTING.md) |
| Declaration schemas | Manifest, infrastructure and toolchain shapes | [README.md](https://github.com/nuxt-layers/architecture/blob/de36c73ea30f89d5e925d991cdfc10e8079408be/schemas/README.md) |
| ADR-0010 | Documentation rules | [ADR-0010-documentation-style.md](https://github.com/nuxt-layers/architecture/blob/de36c73ea30f89d5e925d991cdfc10e8079408be/docs/decisions/ADR-0010-documentation-style.md) |
| ADR-0012 | Composition, contract and dependencies | [ADR-0012-trivial-composition.md](https://github.com/nuxt-layers/architecture/blob/de36c73ea30f89d5e925d991cdfc10e8079408be/docs/decisions/ADR-0012-trivial-composition.md) |
| ADR-0013 | Toolchain | [ADR-0013-development-toolchain-baseline.md](https://github.com/nuxt-layers/architecture/blob/de36c73ea30f89d5e925d991cdfc10e8079408be/docs/decisions/ADR-0013-development-toolchain-baseline.md) |

| Approved caching design | Purpose, bounds, operations, permission and acceptance requirements | [Design](https://github.com/nuxt-layers/architecture/blob/2f6a4de29064f8c8729f3aa25d06373efcf4a1c4/docs/services/caching/services-record.md) |
| Caching descriptor | Conceptual interfaces and required relationships | [artefact.json](https://github.com/nuxt-layers/architecture/blob/2f6a4de29064f8c8729f3aa25d06373efcf4a1c4/docs/services/caching/artefact.json) |
| ADR-0021 | Machine-assisted engineering method | [Decision](https://github.com/nuxt-layers/architecture/blob/de36c73ea30f89d5e925d991cdfc10e8079408be/docs/decisions/ADR-0021-outcome-directed-machine-assisted-development.md) |
| architecture standard | Applicable normative requirements | [Standard](https://github.com/nuxt-layers/architecture/blob/de36c73ea30f89d5e925d991cdfc10e8079408be/docs/standards/architecture-standard.md) |
| capability standard | Applicable normative requirements | [Standard](https://github.com/nuxt-layers/architecture/blob/de36c73ea30f89d5e925d991cdfc10e8079408be/docs/standards/capability-standard.md) |
| engineering standard | Applicable normative requirements | [Standard](https://github.com/nuxt-layers/architecture/blob/de36c73ea30f89d5e925d991cdfc10e8079408be/docs/standards/engineering-standard.md) |
| nuxt-layer standard | Applicable normative requirements | [Standard](https://github.com/nuxt-layers/architecture/blob/de36c73ea30f89d5e925d991cdfc10e8079408be/docs/standards/nuxt-layer-standard.md) |
| composition standard | Applicable normative requirements | [Standard](https://github.com/nuxt-layers/architecture/blob/de36c73ea30f89d5e925d991cdfc10e8079408be/docs/standards/composition-standard.md) |
| typescript-package standard | Applicable normative requirements | [Standard](https://github.com/nuxt-layers/architecture/blob/de36c73ea30f89d5e925d991cdfc10e8079408be/docs/standards/typescript-package-standard.md) |
| security standard | Applicable normative requirements | [Standard](https://github.com/nuxt-layers/architecture/blob/de36c73ea30f89d5e925d991cdfc10e8079408be/docs/standards/security-standard.md) |
| privacy standard | Applicable normative requirements | [Standard](https://github.com/nuxt-layers/architecture/blob/de36c73ea30f89d5e925d991cdfc10e8079408be/docs/standards/privacy-standard.md) |
| identity-and-access standard | Applicable normative requirements | [Standard](https://github.com/nuxt-layers/architecture/blob/de36c73ea30f89d5e925d991cdfc10e8079408be/docs/standards/identity-and-access-standard.md) |
| presentation standard | Applicable normative requirements | [Standard](https://github.com/nuxt-layers/architecture/blob/de36c73ea30f89d5e925d991cdfc10e8079408be/docs/standards/presentation-standard.md) |
| Information architecture | Canonical contracts and semantic interoperability | [Information](https://github.com/nuxt-layers/architecture/blob/de36c73ea30f89d5e925d991cdfc10e8079408be/docs/architecture/information.md) |
| Persistence | Scoped database ownership, backup and recovery | [Persistence](https://github.com/nuxt-layers/architecture/blob/de36c73ea30f89d5e925d991cdfc10e8079408be/docs/architecture/persistence.md) |
| Infrastructure architecture | Provider catalogue and resource selection | [Infrastructure record](https://github.com/nuxt-layers/architecture/blob/de36c73ea30f89d5e925d991cdfc10e8079408be/docs/infrastructure/infrastructure/infrastructure-record.md) |

## Shared repository resources

| Entry | Provides | Verified reference |
|---|---|---|
| Shared repository resources | Common instructions, Git, editor and Node configuration and the toolchain catalogue | [docs](https://github.com/nuxt-layers-test/development-tools/tree/ccc1a524908adc5ac32a7ff92763343e7f67e19a85c7cd82021eede42391a2d7/docs) |

| Toolchain catalogue | Selected version set, recorded in toolchain.json | [Catalogue](https://github.com/nuxt-layers-test/development-tools/blob/ccc1a524908adc5ac32a7ff92763343e7f67e19a85c7cd82021eede42391a2d7/toolchain-catalogue.json) |
| Infrastructure connection contract | Scoped PostgreSQL owner binding and operational lifecycle | [CONTRACT.md](https://github.com/nuxt-layers/infrastructure/blob/a6836cea3c0758c5b3fa8cbea5988d2f83549fa1/CONTRACT.md) |

## Provider contracts

The following owner documents were retrieved from their default branches during preparation; use their current accepted revisions and verify compatibility before implementing a selected mode. Their published development/target status is not operational acceptance. Published versions and Caching-owned interface bindings are recorded in CONTRACT.md. For unavailable root contracts, use only the approved conceptual semantics below; do not presume package exports or operational compatibility.

| Provider | Public source |
|---|---|
| clock | [CONTRACT.md](https://github.com/nuxt-layers/clock/blob/master/CONTRACT.md) |
| cryptographic | [CONTRACT.md](https://github.com/nuxt-layers/cryptographic/blob/master/CONTRACT.md) |
| error-normalisation | [CONTRACT.md](https://github.com/nuxt-layers/error-normalisation/blob/master/CONTRACT.md) |
| audit | [CONTRACT.md](https://github.com/nuxt-layers/audit/blob/master/CONTRACT.md) |
| configuration | [CONTRACT.md](https://github.com/nuxt-layers/configuration/blob/master/CONTRACT.md) |
| iam-integration | [CONTRACT.md](https://github.com/nuxt-layers/iam-integration/blob/master/CONTRACT.md) |
| authorisation | [CONTRACT.md](https://github.com/nuxt-layers/authorisation/blob/master/CONTRACT.md) |
| ui | [CONTRACT.md](https://github.com/nuxt-layers/ui/blob/master/CONTRACT.md) |
| theme-manager | [CONTRACT.md](https://github.com/nuxt-layers/theme-manager/blob/master/CONTRACT.md) |
| location | [CONTRACT.md](https://github.com/nuxt-layers/location/blob/master/CONTRACT.md) |

## Technical references

Normative via the approved design and governing standards; use the reviewed architecture resource references for revision applicability. No external runtime service is implied.

| Resource | Relevance |
|---|---|
| [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259) | JSON values |
| [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110) | HTTP semantics and conditional requests |
| [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) | Problem Details |
| [RFC 9562](https://www.rfc-editor.org/rfc/rfc9562) | UUIDv4 |
| [FIPS 180-4](https://csrc.nist.gov/pubs/fips/180-4/upd1/final) | Cryptographic SHA-256 profile |
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Optional workspace accessibility |
| [OpenTelemetry semantic conventions](https://opentelemetry.io/docs/specs/semconv/) | Operational signal conventions |
| UK data protection | Apply the architecture Privacy Standard and applicable jurisdictional requirements |

Informative implementation references (not alternate contract authority): [PostgreSQL 18 documentation](https://www.postgresql.org/docs/18/), [Node.js](https://nodejs.org/docs/latest-v26.x/api/), [TypeScript](https://www.typescriptlang.org/docs/), [Nuxt 4](https://nuxt.com/docs/4.x), [Vue 3](https://vuejs.org/guide/).

## Approved dependency designs for unpublished contracts and composition

Normative at the architecture revision above; provider-owned public exports and accepted implementation remain the provider's responsibility.

| Artefact | Approved design |
|---|---|
| UUID Generator | [Design](https://github.com/nuxt-layers/architecture/blob/de36c73ea30f89d5e925d991cdfc10e8079408be/docs/libraries/uuid-generator/stateless-library-record.md) |
| Logging | [Design](https://github.com/nuxt-layers/architecture/blob/de36c73ea30f89d5e925d991cdfc10e8079408be/docs/services/logging/services-record.md) |
| Scheduler | [Design](https://github.com/nuxt-layers/architecture/blob/de36c73ea30f89d5e925d991cdfc10e8079408be/docs/services/scheduler/services-record.md) |
| IAM Integration | [Design](https://github.com/nuxt-layers/architecture/blob/de36c73ea30f89d5e925d991cdfc10e8079408be/docs/compositions/iam-integration/compositions-record.md) |
| Privacy | [Design](https://github.com/nuxt-layers/architecture/blob/de36c73ea30f89d5e925d991cdfc10e8079408be/docs/capabilities/privacy/capability-record.md) |
| Observability | [Design](https://github.com/nuxt-layers/architecture/blob/de36c73ea30f89d5e925d991cdfc10e8079408be/docs/services/observability/services-record.md) |
