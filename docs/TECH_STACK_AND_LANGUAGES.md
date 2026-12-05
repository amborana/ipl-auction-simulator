# Technology and Language Selection

**Version:** 1.0  
**Status:** Recommended baseline; subject to offline-engine spike  
**Last reviewed:** 2026-12-05

## 1. Decision summary

| Layer | Choice | Why |
|---|---|---|
| Main UI | React + TypeScript | Mature web ecosystem, responsive UI, strong typing |
| Build/dev server | Vite | Fast feedback and simple PWA integration |
| Core game rules for first offline release | TypeScript | Same code runs in browser without network |
| Local persistence | IndexedDB | Browser-native offline storage |
| Styling | CSS variables + CSS Modules or Tailwind (choose one) | Token-driven design and maintainability |
| API when needed | Java 21+ / Spring Boot | Strong domain/service ecosystem; aligns with existing Java skills |
| Cloud database | PostgreSQL | Relational constraints, migrations and reporting |
| DB migration | Flyway | Versioned schema changes |
| API contract | OpenAPI | Typed client/server boundary |
| Android packaging | Capacitor | Reuse web client after PWA is stable |
| Static hosting | Cloudflare Pages candidate | Static delivery; validate quotas |
| API hosting | Cloud Run candidate | Scale-to-zero container model; verify costs |
| Tests | Vitest, Playwright, JUnit, Testcontainers | Unit, browser and backend integration coverage |
| CI | GitHub Actions | Repo-native workflow |

## 2. Critical language boundary
Use TypeScript for the offline game engine in the first playable release. If auction rules, player development and match outcomes are implemented separately in Java and TypeScript, the two implementations will drift and create inconsistent saves. Do not duplicate the simulation.

Java Spring Boot is a later cloud boundary for accounts, save backup/sync, content administration and ingestion workflows. It should not be required for the local career loop. If future multiplayer requires server-authoritative simulation, make a separate architecture decision: either run the same TypeScript engine in a server runtime or deliberately migrate the simulation core with parity tests.

## 3. TypeScript conventions
- Enable `strict`, `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` where practical.
- Avoid `any`; validate imported/save data at runtime.
- Use discriminated unions for game states and events.
- Use branded types for currency units, IDs and version identifiers.
- Keep domain packages free of browser/React imports.
- Use explicit RNG interfaces; never call `Math.random()` directly inside domain rules.
- Treat persisted save data as untrusted input.

## 4. Java conventions (when backend starts)
- Java 21+, Spring Boot modular monolith.
- Bean Validation at API boundaries.
- Flyway for migrations.
- Spring Modulith or documented package boundaries.
- JUnit 5, Testcontainers and contract tests.
- No microservices until a measured scaling or team-ownership need exists.

## 5. Data and API
PostgreSQL stores account and cloud-synced career snapshots, version manifests and server-managed content metadata. IndexedDB remains the local career store. Use stable UUIDs, explicit schema versions, idempotent sync operations and optimistic concurrency/version checks.

## 6. Choices still open
- CSS Modules vs Tailwind: decide after a small design-system spike.
- State management: start with React state/context and domain use cases; add Zustand only when cross-screen state warrants it.
- ORM: Spring Data/JPA vs jOOQ; choose based on query complexity and migration ownership.
- Cloud provider: compare cost, pause policies, backup/restore and India data/privacy needs before selection.
- Analytics/crash reporting: opt-in/minimised and privacy-reviewed.

## 7. Explicitly avoid initially
Microservices, Kubernetes, Kafka, Redis, GraphQL, real-time multiplayer, complex event sourcing for every screen, Unity/Unreal, 3D stadium, generative-AI gameplay decisions and paid player-data APIs without rights review.
