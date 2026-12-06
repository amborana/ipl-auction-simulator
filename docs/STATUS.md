# Project Status

**Last updated:** 2026-12-06  
**Overall status:** M0 — project definition and prototype readiness  
**Implementation:** Offline auction, pre-auction negotiation and IndexedDB persistence foundation implemented in PR #23. Career UI and the full playable end-to-end flow remain follow-up work.

## Confirmed direction

- Management simulator first; early release is not a manual batting/bowling game.
- First prototype is a local-first, offline-capable vertical slice.
- Early match presentation is text-first; advanced match simulation is deferred.
- Nine rival franchises should become independent organisations with culture, leadership, memory and strategy.
- Staff, owner, director, coach and captain personalities influence decisions and relationships.
- Youth scouting, academy, training and player development trade-offs are core later systems.
- Historical facts are separate from simulated career state.
- Web/PWA first; Android later.
- The game must be genuinely free to play; the full core career loop and offline play cannot be paywalled. Any future monetisation is optional and non-pay-to-win.

## Architecture recommendation

TypeScript owns the first offline game engine and client domain logic. Java/Spring Boot is deferred for optional cloud backup/sync, accounts, content administration and ingestion. Do not duplicate simulation rules in two languages. The first deterministic auction and IndexedDB persistence proof is implemented; the career UI is not yet present.

## Current milestone: M0

| Workstream | Status | Notes |
|---|---|---|
| Product requirements and game design | Done | PRD and GDD |
| Architecture and language plan | Drafted | Offline domain/persistence proof implemented; UI integration remains |
| Detailed implementation plan | Done | Phased plan and first 30 work sessions |
| Assumptions and blockers register | Done | Rights, cricket expertise, validation and scope are key risks |
| Non-technical production plan | Done | Data, rights, art, audio, QA, research and operations |
| Ten-perspective idea assessment | Done | Desk assessment; not proof of market demand |
| Production readiness checklist | Done | Prototype, alpha, beta and release gates |
| GitHub issues | Done | IPL-001 to IPL-015 created |
| Offline auction and persistence foundation | Implemented in PR #23 | Seeded auction baseline, IndexedDB store and configurable pre-auction negotiation domain |
| Browser career UI | In progress in PR #25 | React/Vite setup, negotiation and IndexedDB restore flow; must be revalidated against the current #23 foundation |

## PR #23 validation snapshot

The foundation PR includes the work originally tracked in PR #17; do not merge #17 separately. The branch has been reconciled with current `main`.

- Deterministic unit, integration and hardening coverage: 28 tests across five test files.
- Simulation stress coverage: 100 seeded auction scenarios and 30 franchise-market simulations.
- IndexedDB integration tests: save/load/list/delete, concurrent saves, unavailable storage and connection-release behaviour.
- Selenium WebDriver with Chromium: real IndexedDB save, cross-navigation load, list and delete.
- TypeScript strict typecheck and npm audit are CI gates; latest complete audit found zero vulnerabilities.
- This is a domain/persistence foundation, not a completed playable UI or an official IPL auction-rules implementation.

## Top blockers / risks

1. Real IPL/team/player data and likeness rights are not secured; use fictional content for prototype.
2. No target-user interviews or prototype playtests yet; differentiation is a hypothesis.
3. Cricket rules and auction format need season-specific expert review.
4. Offline simulation architecture still needs performance benchmarks on target devices.
5. The complete vision is too broad for one first release; enforce staged scope.
6. Free-to-play sustainability needs a cost model; keep the core local/offline and avoid assuming cloud services can be unlimited and free.

## Idea assessment

The concept is clear enough to prototype. The broad cricket-manager category is already served. The strongest proposed differentiator is a living franchise world with leadership politics, culture, relationships and rival memory. Commercial viability and retention remain unproven. See [IDEA_VALIDATION_10_PERSPECTIVES.md](IDEA_VALIDATION_10_PERSPECTIVES.md).

## Free-to-play direction

Free-to-play is a product requirement. The free game must support a complete multi-season career and fair simulation, not merely a demo. Optional cosmetics or voluntary supporter funding may be researched later; no revenue model is approved. See [MONETISATION.md](MONETISATION.md).

## Next recommended actions

1. Complete the review and merge-readiness gate for PR #23; do not merge without explicit approval.
2. Revalidate PR #25 on the current #23 head: typecheck, unit/integration/property tests, production build, Playwright journey, axe and mobile viewport.
3. Rebase PR #28 and downstream auction PRs after #25 is stable.
4. Use fictional player/franchise data where rights are not verified; retain provenance for sourced facts.
5. Obtain cricket domain review of the prototype ruleset (IPL-012).

## Status rule

Only mark work Done after code/docs are committed and acceptance criteria verified. A design statement is not implementation. Update this file at each project review and milestone transition.
