# Project Status

**Last updated:** 2026-12-06  
**Overall status:** PR #28 implementation synchronized; headless auction kernel implementation in progress.  
**Implementation branch:** `feat/headless-auction-kernel`, now reconciled with the updated PR #28 head.

## Confirmed product and engineering direction
- Game-first franchise strategy/management experience, not an unattended auto-simulator.
- Internal non-commercial development uses real IPL franchise and player identities where reliable season-specific sources support them. Preserve historical names and provenance; do not invent missing facts.
- Official crests, player photographs, broadcast graphics and other protected artwork are not assumed to be available. Public/hosted/commercial distribution remains blocked pending documented rights review. See [INTERNAL_USE_AND_RIGHTS.md](INTERNAL_USE_AND_RIGHTS.md).
- The core career loop remains free and offline-capable; no pay-to-win.
- Domain logic stays pure TypeScript and independent of React, IndexedDB and network access. UI and persistence are adapters.
- Integer lakh currency, deterministic injected randomness, explicit validation, and separate real-world evidence versus simulated game state.
- No PR is merged without explicit user approval.

## Current workstreams

| Workstream | Status | Notes |
|---|---|---|
| PR #28 season-aware player pool and career setup | Synchronized; fresh CI pending | Current parent of this kernel branch; previous CI is historical after rebase |
| Full Cricsheet import and audit | Imported dataset has known reconciliation warnings | Current status records two zero-appearance roster entries and one Cricsheet-only player; do not describe this audit as warning-free |
| Franchise history and season mapping | Implemented with tests | Season-specific identities and multi-team membership are covered |
| Career save compatibility | Implemented for known schema boundaries | Schema 3 migrates to 4; legacy schema 1 is preserved without unsafe conversion |
| Dependency security | Previous audit passed | Re-run in CI for the synchronized stack |
| Cricket delivery rules draft PR #31 | Separate draft; stale base | Based on an older PR #28 commit; rebase/review separately |
| Trainable-agent contracts draft PR #32 | Separate draft; stacked on #31 | Not a dependency for this kernel |
| Headless auction kernel | Implemented; fresh CI pending | This branch adds authoritative state transitions, validation, event log and replay |
| Player data and valuation | In downstream PR #34 | Requires official auction-register ingestion and role-aware statistical valuation |
| Official auction register | In downstream PR #35 | Identity reconciliation still requires human review |
| Independent franchise agents | Not started | Must consume kernel commands; no agent may mutate state directly |
| Adaptive learning | Foundation only in separate draft | No policy training or learning updates are claimed |

## Current kernel scope
- Pure TypeScript auction state with monotonically increasing version.
- Ruleset evidence status and explicit simulation assumption opt-in.
- Registration/nationality fail-closed nomination checks.
- Distinction between official and simulated reserve prices.
- Nomination, bid, close-lot and complete-auction commands.
- Purse, maximum squad and overseas squad enforcement.
- Ordered events, accepted command log and deterministic replay.
- Legacy `runAuction` remains for compatibility and is not the authoritative path.

## Known limitations and next gates
1. Exact season/format bid increments, auctioneer close rules, retention/RTM and overseas fee-cap treatment require source-backed rulesets before production enforcement.
2. Official auction-register ingestion is required for nationality, capped status, registration, reserve price and auction-set metadata.
3. Minimum squad size is enforced at auction completion; playing-XI/on-field limits are intentionally outside the auction kernel.
4. The current UI still uses the pre-auction workflow and has no live auction-room integration.
5. Valuation, franchise-specific willingness-to-pay, independent bidding agents, multi-seed simulation and adaptive learning remain later phases.
6. The external/public/commercial rights review remains a release gate.

## Validation policy
Run typecheck, the full unit/integration suite, production build, Playwright E2E, Selenium IndexedDB smoke, Cricsheet import/audit and dependency audit in CI. Do not mark the kernel complete until the synchronized branch's CI is green and review findings are resolved.
