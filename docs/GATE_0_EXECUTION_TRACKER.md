# Gate 0 execution tracker

**Last verified:** 8 December 2026  
**Repository:** `amborana/ipl-auction-simulator`  
**Operating rule:** Work in dependency order, one independently reviewable slice at a time. Never merge a PR without explicit user approval. Never mark a quality gate passed without evidence from the final PR head.

## Five active targets

| # | Target | Current evidence | Status / exit condition |
|---|---|---|---|
| 1 | Complete Issue #47 / PR #48 official-scorecard validation | PR #48 head `f5959110639236784865cd2e54c222108993eae3`; workflow run [48057584027](https://github.com/amborana/ipl-auction-simulator/actions/runs/48057584027), all four jobs passed. Includes 2018 DLS-shortened and 2019 no-result scorecards, plus 2023→2024 Hardik Pandya and Cameron Green season-scoped trade attribution. | **Blocked / in progress.** Issue #47-specific BDD traceability and isolated 100% unit/branch/function/line coverage for trade reconciliation are not yet evidenced. PR #48 is 19 commits ahead and 24 behind main at the latest comparison; GitHub reported mergeability false. Need sync/rebase, close coverage gaps, run final-head CI, review. No merge authorization. |
| 2 | Integrate career-save migration compatibility (PR #46) | PR #46 head `da3a603320a4d900b909b6937722edf12ccddff6`; runs [48024003027](https://github.com/amborana/ipl-auction-simulator/actions/runs/48024003027) and [48024003171](https://github.com/amborana/ipl-auction-simulator/actions/runs/48024003171), each with four successful jobs. | **Passing CI, not integrated.** PR remains open/unmerged; latest queried comparison reports 78 commits ahead and 24 behind main; GitHub reported mergeability false. Review current diff, compare schema migration coverage with supported historical versions, resolve base divergence, rerun CI. No merge authorization. |
| 3 | [Issue #50](https://github.com/amborana/ipl-auction-simulator/issues/50) — reconcile the 259 unresolved IPL 2027 register identities | Latest CI artifact records 282 final-list entries, 23 `MATCHED_EXACT` and 259 `REVIEW_REQUIRED` (all with zero candidate IDs). The official 1,220-player registration longlist is a separate source; Issue #50 is now explicitly scoped to the 282-player 3 Dec final auction list. The PDF includes historical IPL/2026 appearance columns that the current parser discards; parsing needs a raw aligned-layout fixture before safe implementation. | **Research in progress; no identity resolved.** Scope clarified to the 282-player final auction list (not the 1,220-player registration longlist). The current artifact baseline is 23 exact / 259 review-required. Issue #50 now requires separate no-history vs review-required dispositions using official IPL appearance data. Current parser discards the PDF's IPL/2026 columns; a naïve whitespace parser was prototyped then reverted because blank columns make it ambiguous. Preserve unresolved records; no fuzzy auto-match. |
| 4 | [Issue #51](https://github.com/amborana/ipl-auction-simulator/issues/51) — harden season-specific auction rules | Existing docs identify bid increments, retention/RTM, accelerated lots, clocks, tie/withdrawal and fee-cap handling as incomplete or season-dependent. | **Research baseline expanded.** The matrix now includes official 2027 retention snapshot (184 retained, 55 overseas, 66 slots, 25 overseas slots, ₹1,002.05 crore spent, ₹297.95 crore remaining) and final auction list/reserve bands. Build a versioned rules matrix with authoritative source, effective season/date, rule text, interpretation, implementation status and test cases. Unsupported or ambiguous rules must fail closed or remain explicit simulation assumptions. |
| 5 | [Issue #52](https://github.com/amborana/ipl-auction-simulator/issues/52) — define and validate deterministic match/season simulation vertical slice | Current simulator is not yet a calibrated full match/season simulator; learned/adaptive policy work remains deferred. | **Specification drafted; implementation not started.** `docs/simulation/DETERMINISTIC_MATCH_SIMULATION_SPEC.md` defines a headless event model, versioned 2026 ruleset, seeded deterministic replay, invariants, provenance, holdout design and evaluation metrics. Issue #52 comment records the artifact. Cross-checked against `prototype/src/domain/cricket/rulesets.ts`: IPL 2026 correctly uses MCC 2017 Code 3rd Edition (2022); the existing TypeScript profile is only a narrow baseline. Next: profile actual Cricsheet schema and review before implementation. Do not claim model accuracy without held-out validation. |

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

- PR #48: open/unmerged; latest verified run #48057584027 has 4/4 jobs successful. Latest comparison: 19 ahead / 24 behind main, diverged and unmergeable. Static review comment #7519039078 records outstanding acceptance gaps: no same-season multi-franchise appearance, incomplete scorecard field assertions (balls faced, bowler overs/maidens, extras, dismissal attribution), no isolated reconciliation-helper 100% coverage, and no Issue #47-specific BDD traceability. Existing global BDD/coverage results do not satisfy these criteria.
- PR #46: open/unmerged; both queried runs have 4/4 jobs successful. Latest comparison: 78 ahead / 24 behind main, diverged; synchronization and final-head CI remain. Four additional tagged BDD scenarios were added (six total) for current schema, malformed metadata, legacy demo and stored future-version preservation. New head `52be27a9915d00b3ce52a4241b0df719c8429c47` has no workflow run yet; prior green runs do not validate the added scenarios.
- No PR has been merged as part of this checkpoint.


## Additional artifacts created in this execution

- [Issue #50](https://github.com/amborana/ipl-auction-simulator/issues/50): evidence-based manual identity reconciliation.
- [Issue #51](https://github.com/amborana/ipl-auction-simulator/issues/51): season-versioned auction rules evidence matrix and hardening.
- [Issue #52](https://github.com/amborana/ipl-auction-simulator/issues/52): deterministic match/season simulation specification and evaluation.
- [IPL auction rules evidence matrix](auction/IPL_AUCTION_RULES_EVIDENCE_MATRIX.md): initial primary-source findings for 2025–27 retention/salary-cap/match-fee rules, 2025 and 2026 retention snapshots, and the 2026 playing-XI overseas limit. Bid increments, detailed RTM mechanics for mini auctions, accelerated lots, clock/tie/withdrawal procedures and overseas fee-cap settlement remain explicitly unverified.


### Same-season transfer evidence check (2026-12-08)

No authoritative match-level example of an IPL player actually appearing for two franchises in one season has been established. Secondary reporting indicates the mid-season loan option was unused in 2018 and 2019, and no completed loan was reported for 2020: [Indian Express (2018)](https://indianexpress.com/article/sports/ipl/ipl-2018-mid-season-transfer-window-date-eligible-players-rules-5157295/), [Cricbuzz (2020 retrospective)](https://www.cricbuzz.com/cricket-news/113766/news-digest-indian-premier-league-2020), [India Today (2020 window)](https://www.indiatoday.in/sports/ipl-2020/story/ipl-2020-mid-season-transfer-explainer-rules-faqs-eligibility-1731030-2020-10-13). These secondary sources do not certify a specific player transaction. Do not fabricate a historical case; either find primary transaction and scorecard evidence or explicitly amend the acceptance criterion to test the multi-team aggregation path with a labelled synthetic fixture, separately from real player attribution.


## Parallel workflow checkpoint — 8 December 2026

- **PR #46:** expanded Gherkin from 2 to 6 scenarios on head `52be27a9915d00b3ce52a4241b0df719c8429c47`. No GitHub Actions run is associated with this new head yet; the earlier 4/4 runs are stale for these additions. Latest comparison: 78 ahead / 24 behind main.
- **PR #48 / Issue #47:** acceptance criterion amended so real same-season movement is only required if independently documented; otherwise test the multi-team aggregation invariant with an explicitly synthetic fixture. Cross-season trade cases remain real historical cases. Scorecard field breadth, BDD traceability, isolated helper coverage and branch sync still block.
- **Issue #50:** CI artifact inspection confirms 23 exact matches and 259 review-required records. The official 282-row final list is distinct from the 1,220-player registration longlist. Historical IPL and 2026 appearance fields are present in the PDF but discarded by the parser. No identity changes were made; a raw `pdftotext -layout` fixture is needed before parsing those optional columns safely.
- **Issue #51:** official 2027 retention and auction-pool snapshots added to the matrix. Mini-auction RTM, increments, accelerated lots, clocks/ties/withdrawals and overseas fee-cap settlement remain unverified.
- **Issue #52:** simulation spec now matches the existing IPL 2026 ruleset's MCC law edition and explicitly limits claims about the partial rules implementation.
