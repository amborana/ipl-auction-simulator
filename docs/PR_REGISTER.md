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



## Live GitHub re-verification — 2026-12-08

| PR | Verified head | Latest evidence | Current disposition |
|---|---|---|---|
| #48 | `f5959110639236784865cd2e54c222108993eae3` | Run [48057584027](https://github.com/amborana/ipl-auction-simulator/actions/runs/48057584027): 4/4 jobs successful | Open/unmerged; 19 commits ahead, 24 behind main at latest compare; mergeability false. Issue #47-specific BDD and isolated critical-helper coverage gaps remain; scorecard assertions omit in-scope fields. Issue criterion now permits a labelled synthetic multi-team aggregation fixture when no historical same-season transfer can be verified (review comment #7519039078). |
| #46 | `da3a603320a4d900b909b6937722edf12ccddff6` | Runs [48024003027](https://github.com/amborana/ipl-auction-simulator/actions/runs/48024003027) and [48024003171](https://github.com/amborana/ipl-auction-simulator/actions/runs/48024003171): 4/4 jobs successful each | Open/unmerged; 78 commits ahead, 24 behind main at latest compare; diverged. Four BDD scenarios were added after the earlier passing runs; no workflow run exists for the new head yet. Review, synchronization and final-head CI required. |

The five-target Gate 0 execution order and evidence thresholds are recorded in [GATE_0_EXECUTION_TRACKER.md](GATE_0_EXECUTION_TRACKER.md). No merge was performed. GitHub mergeability is time-sensitive and must be rechecked after synchronization.


Issues #50–#52 now track the next three Gate 0 workstreams: manual IPL 2027 identity reconciliation, season-specific auction-rule evidence/hardening, and deterministic match/season simulation specification. The research baseline is [IPL_AUCTION_RULES_EVIDENCE_MATRIX.md](auction/IPL_AUCTION_RULES_EVIDENCE_MATRIX.md); it now includes the official 2027 retention snapshot and final auction-list reserve-price distribution and intentionally distinguishes primary-source-confirmed rules from unresolved auction procedures. The initial deterministic match model specification is [DETERMINISTIC_MATCH_SIMULATION_SPEC.md](simulation/DETERMINISTIC_MATCH_SIMULATION_SPEC.md); design only, not implemented or calibrated.


## Parallel work checkpoint — 2026-12-08

- PR #46 head `52be27a9915d00b3ce52a4241b0df719c8429c47`: four additional tagged BDD scenarios added; no CI run yet for this head. Prior green workflow runs are stale for the new BDD changes.
- Issue #50 now distinguishes the 282-player final auction list from the 1,220-player registration longlist. Latest artifact reports 23 exact and 259 review-required records; source PDF historical IPL/2026 fields are not yet preserved by the parser.
- Issue #47 now permits a labelled synthetic multi-team fixture if no official same-season multi-franchise appearance can be verified.
- Issue #52's simulation specification is design-only and aligned to the existing 2026 MCC law edition.
