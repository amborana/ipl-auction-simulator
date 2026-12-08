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

1. Complete remaining data-quality gates: additional official scorecard checks, rain-shortened matches and transfer edge cases. Career-save compatibility is validated in PR #46 and pending merge.
2. Manually reconcile unresolved official IPL 2027 register identities; preserve unknowns rather than fuzzy-matching.
3. Harden auction rules and UI against verified season-specific rules (increment bands, retention/RTM, accelerated rounds, clocks, tie/withdrawal and fee-cap cases).
4. Design and implement a calibrated match/season simulator with deterministic replay and held-out validation.
5. Only then implement persisted experiences and trainable/adaptive policy updates.

All future feature PRs must satisfy the project Definition of Done: 100% BDD acceptance-criteria traceability, 100% Selenium coverage of in-scope user workflows, 100% statement/branch/function/line coverage for critical domain modules, integration/simulation tests, typecheck/build, and code review. Dependency/security maintenance uses applicable audit and regression gates.


## Active work

- Issue #45 / PR #46: career-save compatibility, v1 → v2 IndexedDB upgrade preservation and unsupported future-save recovery. All gates passed on run #463; 275 unit/integration tests, 24 BDD scenarios/129 steps, 100% critical coverage, Playwright 5/5, all Selenium journeys, Windows smoke, typecheck/build and zero audit vulnerabilities. Ready for review; not merged pending user approval.
