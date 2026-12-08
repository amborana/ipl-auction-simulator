# Pull request register

**Last updated:** 8 December 2026  
**Purpose:** Track merged implementation slices, active dependencies and remaining work. GitHub is the source of truth for PR state.

## Integrated PRs

| PR | Scope | Disposition |
|---|---|---|
| #23, #25, #28 | Offline negotiation/career foundation, career UI, season-aware player data | Merged |
| #27, #30–#35 | Windows setup, architecture docs, cricket rules, learning contracts, auction kernel, valuation/agents, official 2027 register | Merged |
| #36 | Phase 1 playable auction room, lifecycle, rival agents, persistence/replay and quality gates | Merged |
| #37–#42 | Culture, governance, staff, team dynamics, player development and public-event-only rival intelligence | Merged |
| #43 | Season-aware venue and pitch context | Merged as `dd315d403d45349cce06da1b58bddd04831910b4` |
| #44 | Moderate glob/minimatch dependency advisories | Merged as `312b0e5ac7bf6e6c9fb9be10daa6406a9b800e1d`; PR CI audit reported zero vulnerabilities |

PR #17 is superseded and represented through ancestry; do not merge it independently. PR #19 and #21 are retained as design documentation.

## Current dependency state

The historical implementation stack (#23 → #25 → #28 → #33 → #34 → #35) and adjacent rules/learning work (#31 → #32) are integrated. Phase 2 vertical slices #37–#43 are integrated. Security maintenance #44 is integrated.

## Next planned work

1. Complete remaining data and compatibility gates: additional official scorecard checks, rain-shortened/transfer cases and career-save migration review.
2. Manually reconcile unresolved official IPL 2027 register identities; preserve unknowns rather than fuzzy-matching.
3. Harden auction rules and UI against verified season-specific rules (increment bands, retention/RTM, accelerated rounds, clocks, tie/withdrawal and fee-cap cases).
4. Design and implement a calibrated match/season simulator with deterministic replay and held-out validation.
5. Only then implement persisted experiences and trainable/adaptive policy updates.

All future feature PRs must satisfy the project Definition of Done: 100% BDD acceptance-criteria traceability, 100% Selenium coverage of in-scope user workflows, 100% statement/branch/function/line coverage for critical domain modules, integration/simulation tests, typecheck/build, and code review. Dependency/security maintenance uses applicable audit and regression gates.



## Active PR checkpoint — 2026-12-08

| PR | Scope | Current state |
|---|---|---|
| #46 | Career-save migration compatibility | Passing final PR-head CI per prior review; not recorded as merged here |
| #48 | Official rain-affected scorecard and player-transfer attribution validation | All four CI jobs passed on run [#48056822727](https://github.com/amborana/ipl-auction-simulator/actions/runs/48056822727); open/unmerged |

PR #48 evidence: 9 Node tests; 27 Vitest files; 22/22 BDD scenarios and 120/120 steps; 100% statements, branches, functions and lines; Playwright, Selenium, Windows smoke, typecheck and production build passed; dependency audit reported zero vulnerabilities. The importer is headless, so no new Selenium journey applies; the existing Selenium suite remains a required gate. Do not mark #47/#48 Done until the PR is merged and linked issue acceptance criteria are reconciled.
