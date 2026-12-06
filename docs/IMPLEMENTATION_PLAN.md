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

This section supersedes older sequence suggestions where they conflict with the current implementation. It is the continuation point across sessions.

### Current milestone sequence

| Step | Deliverable | Dependency | Exit criteria | State |
|---|---|---|---|---|
| A | Season-aware player pool and career setup (#28) | #25 | Data audit, migrations, scorecard regressions, typecheck, tests, build and browser E2E | Implemented; current head CI green; dependency waits on #25 |
| B | Authoritative headless auction kernel (#33) | A | Pure state transitions, money/roster invariants, fail-closed eligibility, replay/property tests | Implemented; head CI green; dependency waits on #28 |
| C | Deterministic valuation and independent franchise bidding (#34) | B | Explainable role-aware baseline, no future leakage, confidence, ten-franchise simulation, deterministic tests | Implemented; head CI green; dependency waits on #33 |
| D | Official auction register and identity reconciliation (#35) | C | Import official 2027 PDF; validate all 282 entries; preserve reserve price/source; unresolved identities never guessed | CI green; 282 rows; 23 unique exact matches, 259 unresolved for manual curation |
| E | Historical auction-price calibration | D | Curated sold/unsold/retained/registered records, leakage-safe backtest, error and calibration report | Not started |
| F | Trainable agent policy | E | Versioned reward/policy, frozen baseline, paired multi-seed held-out evaluation, no rule-violation regressions | Not started; #32 is only contracts/reward/evaluation foundation, not training |
| G | Auction UI integration | B–F | Human-controlled live auction room uses kernel; UI cannot mutate state outside commands | Not started |
| H | Cricket match rules and tactical engine | Independent | Versioned rules and golden/property tests; separate from auction release gate | #31 draft; rebase and fix browser suite before review |

### Branch and pull-request policy

PR #23 contains the earlier PR #17 offline engine/persistence commits (confirmed by ancestry). Treat #17 as superseded; do not merge it independently. PR #23 is reconciled with current `main`, marked ready for review, and has green CI plus four focused review passes. Its current head is `037e96e6f47dd48ebf63575d22f6681c98364b86`.

Primary merge dependency: **#23 → #25 → #28 → #33 → #34 → #35**.

- #25 is still based on the old #23 head `4a6aed5b2d17244a5e61a9b66fba4f63f6a92ff2`. Current comparison: 32 commits ahead / 37 behind, diverged. The old green run #47524277281 does not validate the new base. Rebase and fully revalidate #25 first.
- #27 is an optional Windows setup sidecar based on #25's current head. Its recorded CI #47530391301 passed, but Windows-specific validation remains outstanding and the decision to fold it into #25 or keep it separate is unresolved.
- #28 is currently 145 commits ahead / 0 behind its recorded #25 base head. After #25 is rebased, rebase/revalidate #28, then revalidate downstream children.
- #33 is 6 commits ahead / 0 behind its recorded #28 base; #34 is 3 ahead / 0 behind #33; #35 is 27 ahead / 0 behind #34. Their recorded CI is green, but all remain dependent on the parent chain and must be rechecked after parent movement.
- #30 is documentation-only but is 23 ahead / 84 behind current #28, with merge base `701922612d8fbcd38b58a3557ebc6131ccdd386a`. It has no CI run on its current head. Recover unique roadmap/quality-agent material into maintained docs; do not merge its old snapshot unchanged.
- #31 is a separate cricket-rules workstream, 4 ahead / 77 behind current #28. CI #47627906561 has passing unit/build and failing browser E2E: stale test waits for the fictional `Coastal Comets` button. Rebase onto current #28, update the browser journey for current season-aware franchise selection, and rerun. Code review also identified that `RULESETS[id]` needs an own-key/prototype-safe lookup and runtime dismissal-kind validation.
- #32 is 5 commits ahead / 0 behind #31. CI #47628445946 has the same browser E2E failure. Keep it stacked on repaired #31; review reward/evaluation validation and preserve the explicit boundary that this PR does not train a policy.
- #19 is a separate match-design documentation branch based on old main `b2d416448f1245675060d17f501ac895e7b5e114`, 10 ahead / 3 behind, with no current CI. Rebase and retain unique ball-by-ball design only after reconciling shared docs.
- #21 is an older pre-auction design branch based on the same old main, 18 ahead / 3 behind, no current CI; its design is implemented in #23/#25 and is likely superseded. Recover only any unique still-valid documentation, then close or retarget after review.
- #17 is 39 commits behind #23 and already an ancestor; do not merge independently.

### Review and readiness gates

For every substantial PR, perform distinct passes:
1. Correctness/security: validation, unsafe assumptions, failure modes, immutable state, money arithmetic, data parsing and dependency risk.
2. Domain/data integrity: IPL rules boundaries, player identity/provenance, season correctness, official versus simulated facts, no fabricated values.
3. Testing/integration: unit, integration, property tests, production build, browser E2E, accessibility and parent-stack regressions.
4. Architecture/maintainability: pure domain boundary, versioned contracts, deterministic replay, migration and documentation consistency.

A green CI run and GitHub's mergeable flag do not override base-branch dependencies. A PR is not ready until its branch is synchronized, current CI is green, blocking review findings are fixed, and its scope limitations are explicit. Do not merge without explicit user approval.

### Browser testing terminology

PR #23 runs Selenium WebDriver/Chromium against a real IndexedDB persistence harness. The later auction stack runs Playwright/Chromium journey tests with axe-core plus a Selenium WebDriver/Chrome smoke test. Report each suite separately; do not imply the PR #23 harness validates a career UI.

### Session continuation contract

At the start of each session, read this plan and docs/STATUS.md, fetch live PR heads/bases and latest CI, and continue the first incomplete acceptance gate. Do not start a new feature merely because a new prompt arrives. At the end of each session, update milestone state, PR dependency queue, evidence links, known blockers and one next action.

### Validation evidence (2026-12-06)

- #23 run [47641020924](https://github.com/amborana/ipl-auction-simulator/actions/runs/47641020924): both jobs passed; 28 tests, 100 seeded auction scenarios, 30 franchise-market simulations, strict TypeScript typecheck, zero npm audit vulnerabilities and Selenium/Chromium IndexedDB save/load/list/delete. Four focused review passes; no blocking findings in reviewed scope.
- #25 old-head run [47524277281](https://github.com/amborana/ipl-auction-simulator/actions/runs/47524277281): unit/build and browser jobs passed before #23 was updated; branch still requires rebase and full rerun.
- #27 run [47530391301](https://github.com/amborana/ipl-auction-simulator/actions/runs/47530391301): both jobs passed; Windows host validation not performed.
- #28 run [47632916937](https://github.com/amborana/ipl-auction-simulator/actions/runs/47632916937): both jobs passed on its current head.
- #31 run [47627906561](https://github.com/amborana/ipl-auction-simulator/actions/runs/47627906561): unit/build passed; browser failed on stale `Coastal Comets` selector.
- #32 run [47628445946](https://github.com/amborana/ipl-auction-simulator/actions/runs/47628445946): unit/build passed; browser failed on the same stale selector.
- #33 run [47633430885](https://github.com/amborana/ipl-auction-simulator/actions/runs/47633430885) and #34 run [47634062120](https://github.com/amborana/ipl-auction-simulator/actions/runs/47634062120): both jobs passed on recorded heads.
- #35 latest run [47641276895](https://github.com/amborana/ipl-auction-simulator/actions/runs/47641276895): both jobs passed, including official PDF import/validation and Selenium smoke test. Import parsed 282 rows; 23 exact identity matches and 259 remain REVIEW_REQUIRED. Dependency audit: zero vulnerabilities.
- #30, #19 and #21 have no workflow run associated with their current heads.

### Immediate next actions

1. Rebase #25 onto #23 head `037e96e6f47dd48ebf63575d22f6681c98364b86`; resolve conflicts and rerun full UI CI/review.
2. Rebase #28 onto the updated #25 head, then reconcile #33 → #34 → #35 in order and rerun the full suite at each head.
3. Decide whether #27 is folded into #25 or retained as an independently validated sidecar.
4. Recover unique #30 documentation content; rebase/review #31 and #32 as a separate match/learning foundation after the auction stack is stable.
5. Reconcile #19 and #21 documentation; treat #17 as superseded.
6. Manually curate the 259 unresolved identities in #35 before attaching historical performance.
7. Merge nothing until explicit user approval.
