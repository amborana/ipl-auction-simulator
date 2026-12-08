# Gate 0 execution tracker

**Last verified:** 8 December 2026  
**Repository:** `amborana/ipl-auction-simulator`  
**Operating rule:** Work in dependency order, one independently reviewable slice at a time. Never merge a PR without explicit user approval. Never mark a quality gate passed without evidence from the final PR head.

## Five active targets

| # | Target | Current evidence | Status / exit condition |
|---|---|---|---|
| 1 | Complete Issue #47 / PR #48 official-scorecard validation | PR #48 head `f5959110639236784865cd2e54c222108993eae3`; workflow run [48057584027](https://github.com/amborana/ipl-auction-simulator/actions/runs/48057584027), all four jobs passed. Includes 2018 DLS-shortened and 2019 no-result scorecards, plus 2023→2024 Hardik Pandya and Cameron Green season-scoped trade attribution. | **Blocked / in progress.** Issue #47-specific BDD traceability and isolated 100% unit/branch/function/line coverage for trade reconciliation are not yet evidenced. PR #48 is 19 commits ahead and 15 behind main at the latest comparison; GitHub reported mergeability false. Need sync/rebase, close coverage gaps, run final-head CI, review. No merge authorization. |
| 2 | Integrate career-save migration compatibility (PR #46) | PR #46 head `da3a603320a4d900b909b6937722edf12ccddff6`; runs [48024003027](https://github.com/amborana/ipl-auction-simulator/actions/runs/48024003027) and [48024003171](https://github.com/amborana/ipl-auction-simulator/actions/runs/48024003171), each with four successful jobs. | **Passing CI, not integrated.** PR remains open/unmerged; latest queried comparison reports 73 commits ahead and 15 behind main; GitHub reported mergeability false. Review current diff, compare schema migration coverage with supported historical versions, resolve base divergence, rerun CI. No merge authorization. |
| 3 | [Issue #50](https://github.com/amborana/ipl-auction-simulator/issues/50) — reconcile the 259 unresolved IPL 2027 register identities | Existing register audit records 282 official entries, 23 exact identity matches and 259 unresolved records. | **Not started.** Resolve only with independently sourced identity evidence; record source URL and reviewer rationale per row. No fuzzy matching, name-only inference, or fabricated identifiers. Preserve unresolved records as unresolved. |
| 4 | [Issue #51](https://github.com/amborana/ipl-auction-simulator/issues/51) — harden season-specific auction rules | Existing docs identify bid increments, retention/RTM, accelerated lots, clocks, tie/withdrawal and fee-cap handling as incomplete or season-dependent. | **Research/design pending.** Build a versioned rules matrix with authoritative source, effective season/date, rule text, interpretation, implementation status and test cases. Unsupported or ambiguous rules must fail closed or remain explicit simulation assumptions. |
| 5 | [Issue #52](https://github.com/amborana/ipl-auction-simulator/issues/52) — define and validate deterministic match/season simulation vertical slice | Current simulator is not yet a calibrated full match/season simulator; learned/adaptive policy work remains deferred. | **Specification drafted; implementation not started.** `docs/simulation/DETERMINISTIC_MATCH_SIMULATION_SPEC.md` defines a headless event model, versioned 2026 ruleset, seeded deterministic replay, invariants, provenance, holdout design and evaluation metrics. Issue #52 comment records the artifact. Next: cross-check against the existing cricket-rules foundation and actual Cricsheet schema, then review before implementation. Do not claim model accuracy without held-out validation. |

## Global Definition of Done

For every new feature PR:
- 100% of documented acceptance criteria have executable Gherkin scenarios and traceability.
- 100% of in-scope browser workflows have Selenium coverage; explicitly document when the slice is headless and why no new browser journey applies.
- 100% statement, branch, function and line coverage for changed critical domain modules.
- Integration and deterministic simulation/regression tests pass.
- Typecheck, production build, Playwright, Selenium, Windows smoke and dependency/security audit pass where configured.
- Independent code review findings are resolved; docs, linked issue, programme epic, status and PR register are synchronized.
- All evidence is from the final PR head. A green earlier run is not evidence for a changed head.

## Evidence and execution constraints

The GitHub connector can inspect and modify repository content and trigger CI through pushes. It does not provide a verified local checkout or local execution environment in this session. Therefore source-code changes that require execution must be treated as unverified until the repository CI runs on the exact final commit. Do not infer test results from static inspection.

## Latest checkpoint

- PR #48: open/unmerged; latest verified run #48057584027 has 4/4 jobs successful. Latest comparison: 19 ahead / 15 behind main, diverged and unmergeable. Static review comment #7519039078 records outstanding acceptance gaps: no same-season multi-franchise appearance, incomplete scorecard field assertions (balls faced, bowler overs/maidens, extras, dismissal attribution), no isolated reconciliation-helper 100% coverage, and no Issue #47-specific BDD traceability. Existing global BDD/coverage results do not satisfy these criteria.
- PR #46: open/unmerged; both queried runs have 4/4 jobs successful. Latest comparison: 73 ahead / 15 behind main, diverged; synchronization and final-head CI remain.
- No PR has been merged as part of this checkpoint.


## Additional artifacts created in this execution

- [Issue #50](https://github.com/amborana/ipl-auction-simulator/issues/50): evidence-based manual identity reconciliation.
- [Issue #51](https://github.com/amborana/ipl-auction-simulator/issues/51): season-versioned auction rules evidence matrix and hardening.
- [Issue #52](https://github.com/amborana/ipl-auction-simulator/issues/52): deterministic match/season simulation specification and evaluation.
- [IPL auction rules evidence matrix](auction/IPL_AUCTION_RULES_EVIDENCE_MATRIX.md): initial primary-source findings for 2025–27 retention/salary-cap/match-fee rules, 2025 and 2026 retention snapshots, and the 2026 playing-XI overseas limit. Bid increments, detailed RTM mechanics for mini auctions, accelerated lots, clock/tie/withdrawal procedures and overseas fee-cap settlement remain explicitly unverified.


### Same-season transfer evidence check (2026-12-08)

No authoritative match-level example of an IPL player actually appearing for two franchises in one season has been established. Secondary reporting indicates the mid-season loan option was unused in 2018 and 2019, and no completed loan was reported for 2020: [Indian Express (2018)](https://indianexpress.com/article/sports/ipl/ipl-2018-mid-season-transfer-window-date-eligible-players-rules-5157295/), [Cricbuzz (2020 retrospective)](https://www.cricbuzz.com/cricket-news/113766/news-digest-indian-premier-league-2020), [India Today (2020 window)](https://www.indiatoday.in/sports/ipl-2020/story/ipl-2020-mid-season-transfer-explainer-rules-faqs-eligibility-1731030-2020-10-13). These secondary sources do not certify a specific player transaction. Do not fabricate a historical case; either find primary transaction and scorecard evidence or explicitly amend the acceptance criterion to test the multi-team aggregation path with a labelled synthetic fixture, separately from real player attribution.
