# Project Status

**Last updated:** 2026-12-06  
**Overall status:** PR #28 foundation ready for review; headless auction kernel and baseline valuation/bidding intelligence implemented on stacked review branches.  
**Implementation branch:** `feat/headless-auction-kernel`, stacked directly on the current PR #28 head to avoid inheriting older diverged draft branches.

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
| PR #28 season-aware player pool and career setup | Ready for review; unmerged | Current head is the parent of this kernel branch |
| Full Cricsheet import and audit | Imported dataset has known reconciliation warnings | Current status records two zero-appearance roster entries and one Cricsheet-only player; do not describe this audit as warning-free |
| Franchise history and season mapping | Implemented with tests | Season-specific identities and multi-team membership are covered |
| Career save compatibility | Implemented for known schema boundaries | Schema 3 migrates to 4; legacy schema 1 is preserved without unsafe conversion |
| Dependency security | Latest recorded audit passed | Re-run in CI for this branch |
| Cricket delivery rules draft PR #31 | Separate draft; stale base | Based on an older PR #28 commit; review/rebase separately before relying on it |
| Trainable-agent contracts draft PR #32 | Separate draft; stacked on #31 | Also based on the older lineage; not a dependency for this kernel |
| Headless auction kernel | Ready for review in PR #33 | Authoritative state transitions, validation, event log and replay; CI green |\n| Player valuation and bidding intelligence | In review in PR #34 | Role-aware historical index, confidence, simulation calibration, franchise strategy and public rival-demand heuristic; CI pending |
| Official auction-register ingestion | Not started | 2027 final auction list is published; structured import and identity reconciliation remain required |
| Independent franchise agents | Baseline strategy in PR #34 | Each strategy proposes commands to the kernel; learned policies and probabilistic rival models remain future work |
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
2. Official auction-register ingestion is still required for nationality, capped status, registration, reserve price and auction-set metadata.
3. Minimum squad size is enforced at auction completion; playing-XI/on-field limits are intentionally outside the auction kernel.
4. The current UI still uses the pre-auction workflow and has no live auction-room integration.
5. Official auction-register ingestion, historical auction-price calibration, fielding/context features, multi-seed agent benchmarks and adaptive learning remain later phases.
6. The external/public/commercial rights review remains a release gate.

## Validation policy
Run typecheck, the full unit/integration suite, production build, Playwright E2E, Cricsheet import/audit and dependency audit in CI. Do not mark the kernel complete until the current branch's CI is green and its review findings are resolved.
