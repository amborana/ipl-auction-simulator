# Project Status

**Last updated:** 2026-12-06  
**Overall status:** Gate 0 — stabilising and reviewing the current foundation  
**Implementation:** Season-aware real IPL participant data, franchise setup, player discovery, pre-auction negotiation and local career persistence are implemented in the prototype branch. PR #28 is synchronized with the current #25 head; its previous CI is historical pending a fresh run.

## Confirmed product and engineering direction
- Game-first franchise strategy/management experience, not an unattended auto-simulator.
- Internal non-commercial development uses real IPL franchise and player identities where reliable season-specific sources support them. Preserve provenance and historical naming; do not invent missing facts.
- Official crests, player photographs, broadcast graphics and other protected artwork are not assumed to be available. Public/hosted/commercial distribution remains blocked pending documented rights review. See [INTERNAL_USE_AND_RIGHTS.md](INTERNAL_USE_AND_RIGHTS.md).
- The core career loop remains free and offline-capable; no pay-to-win.
- Domain logic stays pure TypeScript and independent of React, IndexedDB and network access. UI and persistence are adapters.
- Integer lakh currency, deterministic injected randomness, explicit validation, and separate real-world evidence versus simulated game state.
- No PR is merged without explicit user approval.

## Current Gate 0 status

The primary implementation chain is #23 → #25 → #28 → #33 → #34 → #35. PR #25 has been reconciled with current #23 head `037e96e6f47dd48ebf63575d22f6681c98364b86`; this PR now includes that updated parent through a merge commit. The old #28 CI result is historical until the new run completes.

| Workstream | Status | Notes |
|---|---|---|
| Real IPL identity decision and rights policy | Done | Internal use policy documented; external release rights gate retained |
| PR #28 season-aware player pool and career setup | Synchronized; fresh CI pending | [PR #28](https://github.com/amborana/ipl-auction-simulator/pull/28), unmerged |
| Full Cricsheet import and data audit | Done for current archive | 3,354 player-season records across all 19 supported seasons (2008–2026); zero duplicate player-season identities, name-derived IDs, missing team memberships or audit errors; two documented roster-reconciliation warnings remain (two zero-appearance roster entries and one Cricsheet-only player) |
| Split-season normalization | Done | Uses match date so IPL 2020 and IPL 2021 are separate seasons |
| Official scorecard regression | Focused check passing | IPL 2025 Match 1 KKR v RCB and IPL 2024 Final KKR v SRH: team totals, wickets and selected batter/bowler figures; broader multi-season validation remains |
| Franchise history and player membership | Done for importer/catalogue review | Season-specific names and multi-team membership are covered by tests and full-archive audit |
| Career save compatibility | Done for known schema boundaries | Schema 3 migrates to 4; legacy fictional schema 1 saves remain preserved without unsafe conversion; unknown/malformed saves are not overwritten |
| Dependency security | Done on previous head | Previous npm audit reported zero vulnerabilities; rerun after dependency merge |
| Latest CI | Pending on synchronized head | Full Cricsheet import/audit, typecheck, unit/integration tests, production build, Playwright Chromium E2E and Selenium IndexedDB smoke |
| PR #31 cricket rules foundation | Awaiting Gate 0 review | Stacked on #28; browser E2E currently fails on stale selector |
| PR #32 trainable-agent contracts | Awaiting parent integration/review | Stacked on #31; browser E2E currently fails on same stale selector |
| PR #30 architecture/status documentation | Awaiting retarget/review | Depends on #28 |

## Current prototype scope
- Season selector for supported IPL seasons and season-correct franchise catalogue.
- Real season participant pool and sourced 2026 roster metadata; Cricsheet-derived season statistics and franchise membership.
- Player discovery with text, role, franchise and statistics filters plus sorting.
- Per-career configurable pre-auction rules and purse; real-franchise takeover or one-for-one custom replacement.
- Pre-auction negotiation domain supports competing offers, counters, expiry, acceptance and signing-window close.
- Local IndexedDB persistence with explicit career-save validation and migration handling.
- Market valuation and negotiation behaviour are simulated estimates, not historical auction prices or claims about real player traits.
- Participant pools do not establish auction registration, retained-player status or free-agent availability. Those require official season-specific auction-register data.
- This is not yet the complete live auction room, authoritative auction kernel, independent rival-agent system, trainable learning loop or tactical ball-by-ball match engine.

## Current data and validation boundaries
- Cricsheet archive import covers 2008–2026 in the current source snapshot. The generated dataset is audited in CI and not silently fabricated for missing seasons.
- The IPL 2025 opening-match scorecard regression is a focused check, not comprehensive validation of all seasons or edge cases.
- Historical player roles outside the sourced 2026 roster may be statistical estimates and are explicitly labelled.
- Nationality, capped status, official auction registration, reserve prices and retained-player status must be sourced separately; do not infer them from names or scorecards.
- Simulated training experience must remain separate from real player evidence.

## Next work
1. Complete fresh CI and review of PR #28 after synchronization.
2. Finish Gate 0 review of PR #31, then PR #32 in dependency order; retarget/review PR #30 after #28 is integrated.
3. Expand scorecard validation across additional seasons and edge cases, especially rain-shortened matches, transfers and unusual dismissals.
4. Complete Gate 0, then continue the authoritative auction kernel/valuation chain.
5. Keep the external/public/commercial rights review as a release gate.

## Status rule
Only mark work Done after code/docs are committed and acceptance criteria verified. A design statement is not implementation. Update this file at each project review and milestone transition.
