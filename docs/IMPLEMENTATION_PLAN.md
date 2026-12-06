# Detailed Implementation Plan

**Version:** 1.2  
**Status:** Active source of truth; execution in progress  
**Last reviewed:** 2026-12-06

## 1. Delivery strategy
Build one thin, end-to-end playable vertical slice at a time. Do not build every subsystem in isolation and integrate at the end. Keep the first release local-first and single-player. Validate the core management loop before investing in full match simulation, 3D, commentary or online features.

## 2. Release definition

### Prototype 0 — Proof of fun (internal)
A clickable management shell, a small sourced real-player pool for internal testing, one custom franchise, a basic auction, simple rival bidding and a short season outcome summary. No official IPL logos, player photographs, cloud accounts or 3D. Purpose: validate the loop and test with players.

### Alpha 0.1 — Foundation and career start
Career creation with season selection (2008 onward), real-franchise takeover or one-for-one custom-franchise replacement, configurable signing rules, local save/load, player registry with field-level provenance, first usable navigation and responsive UI. Cricsheet-derived season aggregates are imported and verified before the player market is described as real.

### Alpha 0.2 — Auction vertical slice
Pre-auction planning, shortlist, budget allocation, auction rules, ruleset-configured pre-auction signings, seeded mock auctions, career auction, nine rival agents and event review.

### Alpha 0.3 — Living organisations
Leadership personalities, owner/director/coach/captain authority, franchise culture, staff recruitment, relationships, rival memory and rival intelligence reports.

### Alpha 0.4 — Player lifecycle and youth
Scouting, uncertain reports, fictional prospect generation, academy/training, workload, fatigue, opportunity, development, decline and retirement.

### Alpha 0.5 — Season and match management
Schedule, table, NRR, playoffs, squad selection, text-first match centre, tactical interventions, probabilistic simulation and post-match analysis.

### Beta — Reliability and breadth
Career migration, backup/export, offline testing, balance, onboarding, accessibility, performance, content provenance, rights review and user testing. Add cloud sync/Android only if validated.

### Release — Commercial readiness
Platform/store compliance, privacy and terms, customer support, crash reporting with consent, purchase flow if chosen, localisation plan, licensed/original assets and launch operations.

## 3. Workstreams and implementation sequence

| Sequence | Workstream | Main output | Gate |
|---|---|---|---|
| 0 | Product discovery | Personas, player interviews, prototype hypotheses | Evidence of demand |
| 1 | Project foundation | Repo conventions, CI, issue workflow | Reproducible setup |
| 2 | Domain/data foundation | Career, franchise, ruleset, player identity | Invariants documented |
| 3 | Local persistence | Save/load/export/migrations | Offline save proof |
| 4 | Frontend shell | Navigation, design system, key screens | Usable on mobile/desktop |
| 5 | Auction engine | Rules, bids, purse, roster, event log | Property tests pass |
| 6 | Rival AI | Independent agents and seeded decisions | Behaviour diversity |
| 7 | Auction UX | Planner, mock auction, results review | End-to-end auction fun test |
| 8 | Culture/leadership | People, authority, relationships, memory | Rival identity test |
| 9 | Youth development | Scouts, prospects, training and opportunity | Multi-season growth test |
| 10 | Season engine | Fixtures, points, NRR, playoffs | Season invariant tests |
| 11 | Match engine | Tactical estimates and probabilistic events | Calibration gate |
| 12 | Reliability | Migrations, recovery, accessibility, performance | Beta exit checklist |
| 13 | Distribution | PWA/Android, support, privacy, store assets | Release readiness |

## 4. First 30 working sessions (not calendar promises)
1. Confirm target player and unique promise.
2. Conduct competitor teardown and write differentiation hypothesis.
3. Define MVP non-goals and prototype success metrics.
4. Draw career loop and screen map.
5. Define ruleset and career aggregate.
6. Define player identity/provenance model.
7. Decide offline simulation architecture with a spike.
8. Create TypeScript workspace and test setup.
9. Build responsive shell and tokens.
10. Build career creation flow.
11. Implement local save/load and export.
12. Create isolated test fixtures and validation.
13. Add season-aware IPL franchise history and custom replacement invariants.
14. Bundle the sourced 2026 participant roster and connect season-scoped real player profiles to the pre-auction market.
15. Import Cricsheet player-season batting and bowling aggregates for all available seasons; keep simulated valuations separate from factual statistics.
16. Add independently sourced historical player roles and biography fields with field-level provenance.
17. Implement purse/roster invariant model.
18. Implement auction nomination and bid state machine.
19. Add deterministic RNG and auction event log.
20. Add first rival bidding profile.
21. Extend to three or four differentiated rival profiles.
22. Extend to nine independent rival agents.
23. Build shortlist and squad-gap analysis.
24. Build mock auction.
25. Playtest auction with target users.
26. Tune budgets, valuations and bid increments.
27. Add results review and replay.
28. Add first staff/leadership model and franchise culture dimensions.
29. Add rival memory, generated youth prospects and a minimal development loop.
30. Simulate multiple seasons, inspect emergent stories and review evidence before expanding the match engine.

A working session is a small unit of progress, not a promise that each numbered item takes one day.

## 5. Implementation rules
- Define acceptance criteria before coding.
- Keep simulation rules in pure functions/state machines, not UI components.
- Use integer/decimal-safe money representation; avoid floating-point purse drift.
- Version rulesets, save schemas and engine behaviour.
- Add a deterministic seed to every reproducible simulation.
- Add property and statistical tests alongside game mechanics.
- Prefer vertical slices and playable builds over giant refactors.
- Keep a fictional dataset path so licensing delays do not stop development.
- Every system must answer: what decision does it create, what feedback does it show, and what long-term consequence does it have?

## 6. Definition of done
Code builds; tests pass; acceptance criteria verified; no critical known regression; documentation and save migrations updated; UI has responsive/accessibility review; source-data provenance and asset rights recorded; issue and status updated.

## 7. Stop / continue gates
Stop expanding scope if prototype testers cannot explain the core loop, if auction decisions feel arbitrary, if offline saves are unreliable, if rival teams behave identically, or if users cannot tell why outcomes happened. Fix the loop before adding content volume or presentation polish.

## 8. Active execution baseline (updated 2026-12-06)

This is the persistent continuation point. Live branch heads and CI were checked during this review pass. The current repository is still a stack of open PRs; **nothing has been merged**.

### Current milestone sequence

| Step | Deliverable | PR | State |
|---|---|---:|---|
| A | Offline negotiation and IndexedDB foundation | #23 | Ready for review; CI green; four focused review passes |
| B | Career setup and pre-auction UI | #25 | Ready for review; rebased on current #23; CI green |
| C | Season-aware player pools and Cricsheet aggregates | #28 | Ready for review; synchronized on #25; CI green |
| D | Headless auction kernel | #33 | Ready for review; synchronized on #28; CI green |
| E | Valuation and deterministic franchise bidding | #34 | Ready for review; synchronized on #33; hardening applied; CI green |
| F | Official IPL 2027 register ingestion | #35 | Rebased on current #34; latest full CI is being re-triggered |
| G | Cricket rules foundation | #31 | Ready for review; synchronized on #28; CI green |
| H | Agent learning contracts/reward/evaluation | #32 | Rebased on current #31; CI green; no training algorithm |
| I | Windows setup sidecar | #27 | Ready for review; CI green; actual Windows host smoke still outstanding |
| J | Engine roadmap and quality-agent docs | #30 | Documentation-only; synchronized on #28 |
| K | Ball-by-ball match design/standards | #19 | Documentation-only; rebased on current #30 |
| L | Pre-auction design reference | #21 | Documentation-only; rebased on current #19; implementation scope reconciled |

### Current branch graph

Primary auction stack: **#23 → #25 → #28 → #33 → #34 → #35**.

Adjacent work:
- #27 is an optional sidecar based on #25.
- #31 is a cricket-rules sidecar based on #28; #32 is rebased directly on the latest #31 head.
- #30 is a documentation sidecar based on #28; #19 is rebased on #30; #21 is rebased on #19.
- #17 is superseded; its offline foundation is already an ancestor of #23. Do not merge #17 separately.

All active PR branches were compared against their current parent heads. The primary stack, #27, #31/#32 and the documentation chain have zero behind commits in their recorded ancestry after synchronization. GitHub's mergeable flag must still be checked live immediately before any merge.

### Live heads and validation evidence

| PR | Current head | Current parent head | Latest relevant CI |
|---|---|---|---|
| #23 | `037e96e6f47dd48ebf63575d22f6681c98364b86` | main `27c5420cb46f89b2b440c020dba2b8d7aa8d4e47` | [47641123059](https://github.com/amborana/ipl-auction-simulator/actions/runs/47641123059) passed |
| #25 | `68b736811a2f49085571c0e43a14b98e5ef41faa` | #23 head | [47644375734](https://github.com/amborana/ipl-auction-simulator/actions/runs/47644375734) passed |
| #27 | `996b7d41d34400d8ee6e25791dfaed7aad9af771` | #25 head | [47649985419](https://github.com/amborana/ipl-auction-simulator/actions/runs/47649985419) passed |
| #28 | `e77821ac4be7c40261dec22c08a8876a18c80b7c` | #25 head | [47645128775](https://github.com/amborana/ipl-auction-simulator/actions/runs/47645128775) passed |
| #30 | `17b957d48dd4e760e7851eb0f6df2a9c55689f32` | #28 head | Documentation-only; no code workflow required |
| #31 | `9d38cbff34f815098919cee0a2ce9f8f87ff9be9` | #28 head | [47649813147](https://github.com/amborana/ipl-auction-simulator/actions/runs/47649813147) passed |
| #32 | `8021fd68d048830db8935326f91fd61d2ab22ce7` | #31 head | [47649918342](https://github.com/amborana/ipl-auction-simulator/actions/runs/47649918342) passed |
| #33 | `7ec87dee903035ae9f78a248612c813d5828f788` | #28 head | [47645629317](https://github.com/amborana/ipl-auction-simulator/actions/runs/47645629317) passed |
| #34 | `315e907dacdf2cdb9db88dbe1652a3e0c9cab995` | #33 head | [47650479965](https://github.com/amborana/ipl-auction-simulator/actions/runs/47650479965) passed |
| #35 | `7491dc5c5497c0c0955ceb4c99be11d622c3db50` (code-validated; later commits are docs-only) | #34 head | [47650911631](https://github.com/amborana/ipl-auction-simulator/actions/runs/47650911631) passed both jobs after the Git-history rebase |
| #19 | `01a6aba5b7c7e41e5045a70951049c5b66a12e95` | #30 head | Documentation-only; no code workflow required |
| #21 | `84825c009899ba447341a5f45d28536d8fe7a119` | #19 head | Documentation-only; no code workflow required |

### Findings addressed in this pass

- #25 was reviewed against the current #23 foundation, its README link formatting was corrected, its full CI passed and it was marked ready for review.
- #28's current player-pool head and browser journey were checked; its 3,354 player-season records across 19 seasons remain explicitly distinct from official auction registration.
- #31/#32 browser selectors were corrected for season-aware franchise setup. The Cricsheet archive downloader was hardened after an HTTP 415 response by using a compatible Accept header; retries and ZIP-signature validation remain in place.
- Cricket delivery scoring now rejects unsafe run totals and returns defensive copies of wicket records.
- #32 was rebased onto the latest #31 parent using a parent-first tree, preserving its learning-only additions.
- Auction-kernel identity maps use own-key-safe structures and tests for prototype-shaped player/franchise IDs.
- Valuation bidding now fails closed for malformed/out-of-range confidence, non-positive/unsafe simulated values, overflowed willingness-to-pay and inherited entries in caller-supplied estimate maps.
- #35 was rebased onto the current #34 head, preserving its official-register-only files and inheriting the latest valuation/agent hardening.
- #27 setup and update scripts now clone/track the branch that actually contains the Windows launcher scripts; a Vitest regression test protects this behaviour.
- #30 quality-agent documentation now reflects actual Playwright UI and Selenium IndexedDB coverage; it does not claim autonomous agents ran.
- #19/#21 documentation branches were rebased in dependency order. #21 now distinguishes implemented pre-auction features from future rival-agent and custom-player scope.

### Remaining explicit limitations / gates

- #35 currently parses 282 official IPL 2027 list rows. Only 23 unique identities auto-match; 259 remain for manual review. Do not guess or attach historical stats to unresolved entries.
- #27 has Linux CI coverage, not a real Windows 10/11 + Command Prompt + winget execution. Keep that manual validation gate visible.
- #31 is a delivery-accounting/ruleset foundation, not a full umpire or match engine.
- #32 defines learning contracts, reward and paired held-out evaluation; no model is trained and no automatic policy updates or persistent experience store exist.
- #34 uses deterministic simulation calibration and heuristics; no auction-price backtest or trained ML.
- The live auction room, retention/RTM, accelerated lots, official timing/tie/withdrawal handling, match/season simulator and franchise-context/coaching system remain future work.
- Internal use does not remove source, data, likeness, branding or redistribution rights obligations.

### Review and merge policy

Each implementation PR received a focused review comment covering correctness/domain scope, validation/security, persistence/data integrity and testing/integration as relevant. These were focused review passes, not autonomous sub-agents. A green CI run and GitHub's mergeable flag do not override dependency order or human data/rights gates.

**Do not merge any PR without explicit user approval.**

### Next action

Wait for and inspect the fresh CI run on rebased #35. If all checks pass, refresh all PR mergeability/head/base snapshots once more and present the complete ordered merge queue for explicit approval.