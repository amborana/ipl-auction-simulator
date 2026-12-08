# Detailed Implementation Plan

**Version:** 1.0  
**Status:** Proposed execution baseline  
**Last reviewed:** 2026-12-05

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
13. Implement purse/roster invariant model.
14. Implement auction nomination and bid state machine.
15. Add deterministic RNG and auction event log.
16. Add first rival bidding profile.
17. Add 3–4 additional differentiated rival profiles.
18. Extend to nine independent rival agents.
19. Build shortlist and squad-gap analysis.
20. Build mock auction.
21. Playtest auction with target users.
22. Tune budgets, valuations and bid increments.
23. Add results review and replay.
24. Add a first staff/leadership model.
25. Add franchise culture dimensions.
26. Add rival memory and explainable reports.
27. Add generated youth prospects and scout uncertainty.
28. Add a minimal development/training loop.
29. Simulate multiple seasons and inspect emergent stories.
30. Review evidence, scope and next milestone before building the match engine.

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

 
## 8. Integrated project checkpoint (2026-12-06)

The following implementation and design PRs have been merged into `main`: #17 (recognized through ancestry), #19, #21, #23, #25, #27, #28, #30, #31, #32, #33, #34 and #35. PR #35 adds official IPL 2027 register ingestion with conservative identity reconciliation. PR #36 is merged into `main` as `572a4d24488a5876e92e473cc5c872972ad89d1f`. It delivered the Phase 1 playable auction: lifecycle, rival agents, live UX, save/restore, replay and mandatory 100% BDD/Selenium/unit-test gates. It contains 15 acceptance criteria.

The official 2027 register contains 282 entries. Only 23 identities currently have unique exact matches; 259 remain unresolved for manual review. Do not infer identities or attach historical performance to unresolved entries. Keep the generated dataset as a CI artifact and retain source/data redistribution rights review as a release gate.

Phase 1 PR #36 is merged. Its Definition of Done is 100% executable BDD acceptance-criteria traceability, 100% Selenium coverage of in-scope user workflows, and 100% statement/branch/function/line coverage for critical domain modules. No skipped critical tests or coverage waivers are allowed. This standard applies to all future feature PRs.


## 9. Phase 2 execution sequence

Deliver Phase 2 as small playable vertical slices, each in its own PR and each subject to the mandatory 100% BDD/Selenium/unit Definition of Done.

1. **Franchise identity and culture (PR #37):** selectable simulation archetypes; deterministic rival profiles; culture influences recruitment fit and auction-agent risk, role targets and purse reserve; local save/restore.
2. **Leadership and authority (PR #38):** selectable governance model, generic role seats, explicit domain decision rights and approval-required outcomes. Do not invent private real-world staff traits.
3. **Staff recruitment and contracts (PR #39):** fictional specialist candidates, skill profiles, multi-season contracts, a separate budget and governance-authorized hiring.
4. **Relationships and morale (PR #40):** explainable simulated player/staff morale, chemistry, trust and tension; team meetings and mediation actions with event history.
5. **Rival memory and intelligence (PR #42):** public-event-only opponent reports, bid/pass tendencies, role activity, confidence ranges and save/restore; no access to rival private state and no automatic policy training.
6. **Season venue and pitch context (PR #43):** source-backed 2026 venue registry, explicit city-only ambiguity, neutral broad priors and deterministic bounded match-day samples; no invented venue ratings.

PRs #37–#42 are merged. PR #43 is the current vertical slice; historical pitch calibration and broader franchise identity/coaching context remain separate follow-ups.


## 10. Phase 2 checkpoint (2026-12-07)

PR #37 culture, #38 governance, #39 staff recruitment, #40 team dynamics and #41 player development are merged. The next vertical slice is PR #42 public rival intelligence: infer only from accepted public auction bids and passes, express uncertainty, derive reports from the persisted command log, and keep private strategy state inaccessible. No trained learning or automatic policy mutation is included.


## 11. Phase 2 checkpoint (2026-12-07)

PR #42 is merged with public-event-only rival intelligence and uncertainty reports. PR #43 introduces the first source-backed season venue registry (2026 only), neutral broad pitch priors and deterministic simulation samples. The model intentionally does not infer historical venue characteristics without a validated match sample.


## 12. Current integrated checkpoint (2026-12-08)

PR #43 (season-aware venue/pitch context) and PR #44 (glob/minimatch security overrides) are merged. PR #44 CI reported zero dependency vulnerabilities and passed 260 unit/integration tests, 22 BDD scenarios/120 steps, 100% coverage, Selenium, browser E2E 4/4, Windows smoke, typecheck and production build.

The remaining near-term work is data and compatibility hardening, not another UI expansion: broaden scorecard validation (including rain-shortened matches and transfers), review career-save migrations across supported schema versions, reconcile the 259 unresolved official 2027 register identities manually, and validate season-specific auction rule edge cases. A match/season simulator and trainable policies remain later gates; policy training must wait for a calibrated simulation harness and held-out evaluation.


## 13. Gate 0 data validation checkpoint (2026-12-08)

PR #48 extends Cricsheet validation with the IPL 2018 RR–DD DLS-shortened and IPL 2019 RCB–RR rain-abandoned fixtures, plus official pre-season trade reconciliation: Hardik Pandya 2023 GT → 2024 MI and Cameron Green 2023 MI → 2024 RCB. Franchise aliases explicitly account for Royal Challengers Bangalore / Royal Challengers Bengaluru. PR CI run #48056822727 passed importer/audit, 9 Node tests, 27 Vitest files, 22 BDD scenarios/120 steps, 100% statement/branch/function/line coverage, Playwright, Selenium, Windows smoke, typecheck, production build and zero-vulnerability dependency audit. This is a passing PR-head result; PR #48 is still open/unmerged.

The remaining Gate 0 work is integration/closure of the career-save migration compatibility slice (#46) and manual reconciliation of 259 unresolved 2027 auction-register identities. After Gate 0, prioritise evidence-backed season-specific auction-rule hardening. Do not begin policy training until a calibrated deterministic match/season simulator and held-out evaluation harness exist.
