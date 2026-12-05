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
| Application implementation | In progress | Auction and pre-auction domain slices; React career setup and negotiation UI in draft PR #25; CI run #13 passes: strict typecheck, 17 Vitest tests (including 150 generated property cases), production build and 3 Playwright tests |

## Top blockers / risks
1. Real IPL/team/player data and likeness rights are not secured; use fictional content for prototype.
2. No target-user interviews or prototype playtests yet; differentiation is a hypothesis.
3. Cricket rules and auction format need season-specific expert review.
4. Offline simulation architecture needs a working proof and device benchmark.
5. The complete vision is too broad for one first release; enforce staged scope.\n6. Free-to-play sustainability needs a cost model; keep the core local/offline and avoid assuming cloud services can be unlimited and free.

## Idea assessment
The concept is clear enough to prototype. The broad cricket-manager category is already served. The strongest proposed differentiator is a living franchise world with leadership politics, culture, relationships and rival memory. Commercial viability and retention remain unproven. See [IDEA_VALIDATION_10_PERSPECTIVES.md](IDEA_VALIDATION_10_PERSPECTIVES.md).

## Free-to-play direction\nFree-to-play is now a product requirement. The free game must support a complete multi-season career and fair simulation, not merely a demo. Optional cosmetics or voluntary supporter funding may be researched later; no revenue model is approved. See [MONETISATION.md](MONETISATION.md).\n\n## Current implementation slice
- Career setup allows selection of a fictional franchise and per-career configuration of the pre-auction signing cap, contract duration, offer bounds, offer lifetime, counteroffer limit and custom-player permission.
- Pre-auction domain engine supports competing offers, player-agent choices, counteroffers, purse reservations, offer expiry and one optional custom player. The signing cap is not hardcoded to five.
- React/Vite browser UI is being added for franchise setup, player market, offer management, custom player creation and signing-window hand-off.
- Automated quality gates are being expanded to strict typecheck, Vitest unit/integration tests, fast-check invariants, production build, Playwright browser journeys, IndexedDB reload and axe accessibility checks.
- All prototype teams and players remain fictional. The rival-interest button is a test fixture action, not finished rival AI.

## Next recommended actions
1. Complete CI and review the career setup/pre-auction UI vertical slice.
2. Implement and test a proper local persistence migration/validation layer.
3. Build the main auction interface using the same pure TypeScript engine.
4. Expand rival market behaviour from test fixtures into independent franchise agents.
5. Validate the unique promise with target users (IPL-011) and obtain cricket domain review (IPL-012).
6. Keep rights research (IPL-014) and fictional playtest preparation (IPL-015) active in parallel.

## Status rule
Only mark work Done after code/docs are committed and acceptance criteria verified. A design statement is not implementation. Update this file at each project review and milestone transition.
