# Architecture and Technology Decision

**Version:** 1.0  
**Status:** Proposed baseline; one offline-simulation spike is a release gate  
**Last reviewed:** 2026-12-05

## 1. Architectural goals
- Make a satisfying single-player career work offline.
- Keep simulation deterministic, testable and independent of UI.
- Preserve long-running career saves across game updates.
- Avoid premature microservices and always-on infrastructure.
- Keep factual cricket data separate from generated and simulated state.
- Allow optional cloud backup/sync and a later Android wrapper.

## 2. Recommended system shape

```text
React + TypeScript PWA
  ├── UI / routes / design system
  ├── Application use cases
  ├── Domain packages
  │    ├── career & franchise
  │    ├── rulesets & auction
  │    ├── player lifecycle & development
  │    ├── rival organisation AI
  │    ├── season & match simulation
  │    └── event log / deterministic RNG
  ├── IndexedDB persistence + migration
  └── Sync outbox (optional)
          |
          | HTTPS when connected
          v
Java 21+ / Spring Boot modular monolith (deferred until needed)
  ├── account / entitlement boundary
  ├── career backup and sync API
  ├── content catalogue / version manifests
  ├── import and admin tools
  └── PostgreSQL + Flyway
          |
          v
Object storage / CDN for versioned static data and licensed assets

Capacitor wrapper (later) reuses the PWA/client application.
```

**Important design choice:** The first playable simulation should execute locally in TypeScript so it remains playable offline. Do not implement the same auction or match rules twice in Java and TypeScript. The proposed Java service is for optional account, sync, content administration and backup—not a second copy of the game engine. If authoritative multiplayer becomes a requirement, revisit the engine deployment and trust boundary in a dedicated ADR before building it.

## 3. Language and runtime
- TypeScript, strict mode: UI, domain model, game engine, deterministic simulation, client persistence adapters.
- Java 21 or newer + Spring Boot: optional cloud API and administrative/import services when needed.
- SQL (PostgreSQL): cloud persistence and reporting.
- HTML/CSS: semantic UI and responsive design tokens.
- JSON: versioned save exports, ruleset/content manifests and event payloads.
- Markdown: product/design/architecture/ADR documentation.
- YAML: CI workflows and deployment configuration.

## 4. Frontend
React + TypeScript + Vite. Use a route-based shell, accessible component primitives and domain-focused feature modules. Avoid putting game rules inside React components. UI calls application use cases; use cases call pure domain functions.

Suggested package layout:
- `src/app`: routing, providers, app shell.
- `src/features`: screens and view models.
- `src/domain`: pure types, invariants and policies.
- `src/simulation`: seeded RNG, auction, AI, season and match engines.
- `src/application`: use cases and orchestration.
- `src/infrastructure`: IndexedDB, import/export, API adapters.
- `src/design-system`: tokens and reusable components.

## 5. Backend (deferred)
Use a Java Spring Boot modular monolith only when cloud accounts/sync, secure entitlements, shared content or admin workflows justify it. Keep module boundaries explicit: identity, career-sync, content-catalogue, player-data, telemetry (opt-in) and operations. PostgreSQL migrations use Flyway. Do not split into microservices for the first release.

## 6. Persistence and offline
- IndexedDB is the local source of truth for the first playable release.
- Every career save includes schema version, content/ruleset version, simulation engine version and last-updated metadata.
- Use explicit migrations; never silently reinterpret old career state.
- Export/import is a first-class backup route.
- Optional sync uses an outbox with idempotency keys and visible conflict resolution.
- Do not require a login or network for a local single-player career.

## 7. Determinism and event history
Use seeded, named RNG streams (e.g. auction, player-development, match) so adding a random draw in one subsystem does not perturb all other systems. Persist seed, ruleset version, engine version and important event inputs. Prefer immutable domain events for auction and match review. A replay reads recorded events; it does not rerun hidden random decisions.

## 8. Data boundaries
- Source facts: immutable, attributed, time-period-specific.
- Content definitions: versioned player pools, franchises, rulesets and assets.
- Career state: mutable player form, morale, fitness, contracts, relationships and results.
- Simulation output: event log and derived summaries.
Do not put a real player's factual statistics into the same fields as generated ratings or career attributes.

## 9. Quality attributes
- Unit tests for pure rules and formulas.
- Property tests for purse, roster and score invariants.
- Statistical tests for simulation distributions and calibration.
- Golden deterministic fixtures for seeded runs.
- Browser tests for offline/reload/save migration.
- Performance budgets for large player pools and season advancement.
- Accessibility checks for keyboard, contrast and screen-reader semantics.

## 10. Hosting candidates
Static PWA hosting: Cloudflare Pages or equivalent. Optional API: Cloud Run or another container host. PostgreSQL: Supabase or managed PostgreSQL. These are candidates, not guaranteed free infrastructure. Verify current quotas, data residency, backups, pause policies, egress and billing alerts before launch.

## 11. Architecture decision gates
1. Prove the core simulation can run and save offline in a browser.
2. Benchmark a full season and multi-franchise auction on target devices.
3. Decide if cloud sync is needed for the first public test.
4. Only then deploy Spring Boot and PostgreSQL.
5. Revisit authoritative simulation only if multiplayer/competitive integrity is approved.
