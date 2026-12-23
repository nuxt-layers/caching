# Caching

A foundation service for scoped, short-lived derived copies of source-owned results. Sources declare cacheable projections and receive a namespace-bound server handle for lookup, store, read-through and invalidation. Freshness, partition and audience isolation, bounded staleness, coalescing and stale-fill fencing preserve source authority. Memory-only operation requires no database; an optional shared PostgreSQL 18 tier enables cross-instance coordination and protected administration, with tenant and subject purge receipts.

This repository contains the target contract and declarations only, without implementation or release.

## Integration

The intended package is `@nuxt-layers/caching`: framework-independent TypeScript core, optional Nuxt layer and administration workspace. Hosts compose once and pass verified namespace handles to sources. Clock, Cryptographic and Error Normalisation support core behaviour; shared mode requires a scoped PostgreSQL binding and task runner; durable operations require UUID generation and enabled administration requires Audit and protected authority. Optional presentation uses UI, Theme Manager and Clock formatting. No separate cache server, Redis, browser cache or source database access is required.

Begin with [CONTRACT.md](CONTRACT.md) for target interfaces, integration, configuration, guarantees, errors, permissions and reconciliation requirements. [RESOURCES.md](RESOURCES.md) identifies governing sources. [STORAGE-REGISTER.md](STORAGE-REGISTER.md) describes intended storage; [CONTRIBUTING.md](CONTRIBUTING.md) governs contributions and [CHANGELOG.md](CHANGELOG.md) records changes. Toolchain and infrastructure declarations are in [toolchain.json](toolchain.json) and [infrastructure-requirements.json](infrastructure-requirements.json).
