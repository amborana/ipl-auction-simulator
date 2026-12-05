# Project Status

**Last updated:** 2026-12-05  
**Overall status:** M0 — project definition and prototype readiness  
**Implementation:** First TypeScript offline-engine/persistence spike is in review; browser UI and end-to-end flow not yet implemented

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
TypeScript owns the first offline game engine and client domain logic. Java/Spring Boot is deferred for optional cloud backup/sync, accounts, content administration and ingestion. Do not duplicate simulation rules in two languages. A browser offline-simulation spike is a gate before broader implementation.

## Current milestone: M0
| Workstream | Status | Notes |
|---|---|---|
| Product requirements and game design | Done | PRD and GDD |
| Architecture and language plan | Drafted | Offline-engine spike still required |
| Detailed implementation plan | Done | Phased plan and first 30 work sessions |
| Assumptions and blockers register | Done | Rights, cricket expertise, validation and scope are key risks |
| Non-technical production plan | Done | Data, rights, art, audio, QA, research and operations |
| Ten-perspective idea assessment | Done | Desk assessment; not proof of market demand |
| Production readiness checklist | Done | Prototype, alpha, beta and release gates |
| GitHub issues | Done | IPL-001 to IPL-015 created |
| Application implementation | In progress | Seeded auction core and IndexedDB adapter are in draft PR #17; CI typecheck and unit tests pass |

## Top blockers / risks
1. Real IPL/team/player data and likeness rights are not secured; use fictional content for prototype.
2. No target-user interviews or prototype playtests yet; differentiation is a hypothesis.
3. Cricket rules and auction format need season-specific expert review.
4. Offline simulation architecture needs a working proof and device benchmark.
5. The complete vision is too broad for one first release; enforce staged scope.\n6. Free-to-play sustainability needs a cost model; keep the core local/offline and avoid assuming cloud services can be unlimited and free.

## Idea assessment
The concept is clear enough to prototype. The broad cricket-manager category is already served. The strongest proposed differentiator is a living franchise world with leadership politics, culture, relationships and rival memory. Commercial viability and retention remain unproven. See [IDEA_VALIDATION_10_PERSPECTIVES.md](IDEA_VALIDATION_10_PERSPECTIVES.md).

## Free-to-play direction\nFree-to-play is now a product requirement. The free game must support a complete multi-season career and fair simulation, not merely a demo. Optional cosmetics or voluntary supporter funding may be researched later; no revenue model is approved. See [MONETISATION.md](MONETISATION.md).\n\n## Next recommended actions
1. Validate the unique promise with target users (IPL-011).
2. Build the offline simulation spike: create career → run seeded auction → save/reload offline (IPL-013).
3. Use fictional player/franchise data while rights research runs in parallel (IPL-014).
4. Obtain cricket domain review of the prototype ruleset (IPL-012).
5. Prepare the fictional content and playtest package (IPL-015).
6. Only then expand auction UX and rival AI.

## Status rule
Only mark work Done after code/docs are committed and acceptance criteria verified. A design statement is not implementation. Update this file at each project review and milestone transition.
