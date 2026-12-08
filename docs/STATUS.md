# Project Status

**Last updated:** 2026-12-08  
**Overall status:** Foundation work, official IPL 2027 register ingestion and Phase 1 playable auction are merged into `main`.  
**Product mode:** Internal, non-commercial development. External distribution remains gated by data, likeness, branding and redistribution rights review.

## Integrated work

| PR | Capability | Integrated state |
|---|---|---|
| #23 | Offline negotiation engine, deterministic auction baseline and IndexedDB persistence | Merged |
| #25 | Career setup and pre-auction management UI | Merged |
| #28 | Season-aware IPL player pools, Cricsheet aggregates and save migrations | Merged |
| #27 | Windows setup, update and run scripts | Merged; Windows Actions smoke passed, local winget path not independently exercised |
| #30 | Engine-first architecture and roadmap documentation | Merged |
| #31 | Versioned IPL cricket rules foundation | Merged; delivery accounting only, not a complete match engine |
| #32 | Agent learning contracts, reward and evaluation foundation | Merged; no trained model or automatic learning loop |
| #33 | Headless auction kernel | Merged |
| #34 | Explainable valuation and deterministic franchise bidding | Merged; heuristic/simulation baseline, not trained ML |
| #35 | Official IPL 2027 auction register importer and conservative identity reconciliation | Merged; 282 entries, 23 exact matches, 259 manual-review candidates |
| #19 | Ball-by-ball tactical match design and coding standards | Merged as design documentation |
| #21 | Franchise selection and pre-auction signing design | Merged as design documentation |

All implementation merges were performed in dependency order with merge commits. Relevant CI was green and GitHub reported a clean merge state before each merge.

## Active implementation

Phase 1 PR #36 is merged. Its 15 acceptance criteria, executable BDD suite, Selenium browser journeys, 100% critical-domain coverage gates and Playwright accessibility/responsive checks are integrated into `main`.

PR #17 was superseded by #23 and is closed as merged through ancestry. All currently tracked implementation PRs through #44 are integrated.

## Engineering boundaries

- TypeScript owns offline domain logic; React is an adapter. Java/Spring Boot remains deferred for optional cloud sync/admin/ingestion.
- Money uses integer lakh units; simulation decisions are deterministic and versioned.
- Official IPL facts (registration, nationality, capped status, reserve price and rules) remain separate from simulated valuations, bids, career state and agent behaviour.
- Real IPL identities are used only where season-specific sources support them. Do not infer missing facts or fuzzy-match ambiguous identities.
- No trained ML is claimed. Deterministic heuristics and learning contracts are not trained models.
- Phase 1 adds a playable auction lifecycle: progressive increments, explicit pass, unsold/withdrawn lots, accelerated re-entry, retention accounting, matching rights/RTM, deterministic rival agents, live auction room, IndexedDB save/restore and deterministic replay. Auction rules are configurable simulation assumptions, not a claim to implement every official IPL procedure.
- Official auction clocks, auctioneer timing, tie-breaking and season-specific official retention/RTM procedures remain future work until verified against versioned season rules.
- IPL Men 2026 is the only executable cricket ruleset currently included. Contextual umpire decisions, full dismissal legality, strike changes, DLS and historical rulesets remain future work.
- Ball-by-ball match simulation, full season simulation, advanced scouting, youth development and franchise-context systems remain future work.

## IPL 2027 official register

- The official 3 Dec final auction list contains 282 entries; it is distinct from the 1,220-player registration longlist published on 25 Nov.
- Latest PR #48 CI artifact: 23 `MATCHED_EXACT`, 259 `REVIEW_REQUIRED`, zero `AMBIGUOUS`; the 259 records currently have no candidate IDs.
- The official final-list PDF contains historical IPL and 2026 team/appearance columns, but the current parser discards them. Issue #50 now requires separating zero historical appearances from identity-review cases. Do not infer this distinction until the PDF layout is parsed with verified fixtures.
- Unresolved identities remain unresolved; do not attach historical performance until manually verified.
- Official reserve prices remain separate from simulated valuation.
- The generated register is a CI artifact, not a checked-in production dataset.
- Internal use does not remove source, data, likeness, branding or redistribution rights obligations.

## Shared data and CI notes

- Cricsheet-derived player-season data covers 2008–2026 and includes explicit reconciliation warnings for source/roster discrepancies.
- The Cricsheet downloader validates ZIP signatures and retries transient/truncated responses.
- CI runs typecheck, unit/property tests, production build, Playwright browser E2E, Selenium browser checks and dependency audit.
- The Windows workflow validates the setup scripts on a Windows runner. The winget installation path is not exercised when prerequisites are already installed.

## Phase 1 acceptance status

- PR #36 merged as commit `572a4d24488a5876e92e473cc5c872972ad89d1f` after all checks passed on implementation head `9445a2e18163ac5368598eef6f5da72db762b0a1`.
- 15 executable acceptance criteria have BDD scenarios and unit/Selenium traceability. One domain-only stale-command criterion is intentionally not a browser workflow.
- 212 unit/integration tests passed across 20 test files. Critical auction-kernel and rival-agent modules enforce 100% statement, branch, function and line coverage.
- CI includes Selenium browser journeys, Playwright E2E with axe accessibility checks, responsive and keyboard interaction checks, Windows smoke, typecheck, build and dependency audit.
- Keep the 259 unresolved 2027 identities out of automatic historical-stat joins and retain data/branding rights gates.


## Phase 2 — Franchise identity and culture

PR #37 is merged. It adds five explicitly simulated culture archetypes, deterministic rival profile assignment, player-market fit scoring and culture-driven auction strategy parameters. The user's selected archetype is stored in the existing local career save. Existing saves without a profile remain supported through a neutral fallback.

PR #38 is merged with selectable governance models and explicit decision rights. PR #39 is merged with fictional specialist staff hiring, multi-season contracts, separate budgets and governance-authorized hiring. PR #40 is merged with simulated morale, relationships, team meetings and mediation. PR #41 is merged with simulated player skill/potential profiles, deterministic coach-assisted training, fatigue trade-offs and persisted session history. PR #42 is merged with uncertainty-aware rival reports reconstructed only from public auction bids and passes, with save/restore through the existing command log. PR #43 is merged: a provenance-backed 2026 venue registry, explicit city-only identity handling and seeded pitch samples from neutral broad priors. PR #44 is merged and pins patched transitive glob/minimatch versions; its PR CI audit reports zero vulnerabilities.


## Phase 2 completion and security maintenance (2026-12-08)

- PR #43 merged as `dd315d403d45349cce06da1b58bddd04831910b4`. The 2026 venue registry and seeded neutral pitch-context scaffold are integrated; historical venue calibration remains out of scope until validated match samples exist.
- PR #44 merged as `312b0e5ac7bf6e6c9fb9be10daa6406a9b800e1d`. Transitive `glob` and `minimatch` are pinned to patched release lines. PR workflow #437 reported **0 dependency vulnerabilities**.
- PR #44 validation: 260/260 unit/integration tests; 22/22 BDD scenarios and 120/120 steps; 100% statements/branches/functions/lines; all three Selenium workflows; Playwright E2E 4/4; Windows smoke; typecheck and production build passed.
- No post-merge push workflow was returned for the merge commit; the evidence above is from the passing PR workflow.

## Next execution priorities

1. Close remaining Gate 0 data/compatibility gaps: broader official-scorecard spot checks (including rain-shortened matches and transfers) and career-save migration compatibility across supported schema versions.
2. Complete evidence-based manual reconciliation of the 259 unresolved IPL 2027 register identities; do not fuzzy-match or infer missing facts.
3. Audit and harden the existing live auction workflow against verified season-specific rules (increment bands, retention/RTM, accelerated lots, clocks/ties/withdrawals and fee-cap handling); distinguish verified rules from simulation assumptions.
4. Build a validated match/season simulation vertical slice only after documenting model assumptions and calibration data. Keep policy training deferred until reproducible simulation and holdout evaluation exist.
5. Keep all feature PRs on the mandatory 100% BDD, 100% Selenium in-scope workflow, 100% critical-domain unit coverage, integration/simulation, build and review DoD.


## Gate 0 execution checkpoint — 2026-12-08 (live GitHub re-verification)

A consolidated evidence and exit-criteria tracker is maintained in [GATE_0_EXECUTION_TRACKER.md](GATE_0_EXECUTION_TRACKER.md). Five active targets are tracked there in dependency order.

- **PR #48 / Issue #47:** PR remains open and unmerged. Head `f5959110639236784865cd2e54c222108993eae3`; latest verified workflow run [#48057584027](https://github.com/amborana/ipl-auction-simulator/actions/runs/48057584027) completed with 4/4 jobs successful (unit/integration/build, Selenium, browser E2E and Windows smoke). The branch was 19 commits ahead and 24 behind main in the latest comparison, and GitHub reported mergeability false. Issue #47-specific BDD traceability and isolated critical-helper 100% coverage remain unproven; scorecard assertions omit several in-scope fields. The issue now permits a clearly labelled synthetic multi-team aggregation fixture if no real same-season movement can be proven. Static review comment #7519039078 records the original blockers.
- **PR #46:** remains open/unmerged. Head `52be27a9915d00b3ce52a4241b0df719c8429c47` after four added BDD scenarios; runs [#48024003027](https://github.com/amborana/ipl-auction-simulator/actions/runs/48024003027) and [#48024003171](https://github.com/amborana/ipl-auction-simulator/actions/runs/48024003171) each completed with 4/4 jobs successful. Latest comparison reports 78 commits ahead and 24 behind main; branch is diverged. No workflow run exists for the new head yet; previous green runs do not validate the new BDD scenarios. Review/synchronization/integration and final-head CI are still required.
- **IPL 2027 register:** 282 entries, 23 exact identity matches and 259 unresolved manual-review records remain the recorded baseline. No fuzzy resolution is authorized.
- **Auction rules:** increment bands, retention/RTM, accelerated lots, clocks, tie/withdrawal and fee-cap handling remain season-specific hardening work; no unsupported rule should be silently assumed.
- **Match/season simulator:** calibration and held-out evaluation remain prerequisites; no learned-policy training is claimed.

No PR was merged during this checkpoint. Do not interpret prior passing runs as proof after branch changes, or mark any target complete without final-head evidence.


Gate 0 target tracking: issues [#50](https://github.com/amborana/ipl-auction-simulator/issues/50), [#51](https://github.com/amborana/ipl-auction-simulator/issues/51), [#52](https://github.com/amborana/ipl-auction-simulator/issues/52) now track identity reconciliation, season-versioned auction-rule evidence and deterministic match/season simulation respectively. The primary-source auction rules matrix is [docs/auction/IPL_AUCTION_RULES_EVIDENCE_MATRIX.md](auction/IPL_AUCTION_RULES_EVIDENCE_MATRIX.md). It now includes 2027 retention (184 retained, 66 available slots, ₹297.95 crore remaining) and the final auction-pool reserve-price distribution, but leaves increments, detailed mini-auction RTM procedure, accelerated lots, clock/tie/withdrawal and overseas fee-cap settlement explicitly unverified.


## Parallel work checkpoint — 8 December 2026

- Issue #47's transfer criterion has been clarified: real cross-season trades remain required; same-season multi-franchise history is only asserted if official transaction and match-scorecard evidence exists, otherwise a synthetic multi-team aggregation fixture must be labelled synthetic.
- Issue #50 is scoped to the 282-player final auction list, not the 1,220-player registration longlist. The latest CI artifact is 23 exact matches and 259 review-required; parser field preservation for historical IPL/2026 appearances is a follow-up because the PDF's blank columns make naïve whitespace parsing unsafe.
- Issue #51 matrix includes the 2027 retention and final-list snapshots. Unverified procedures remain explicitly marked.
- Issue #52 specification is aligned with the existing `ipl-men-2026` ruleset and MCC 2017 Code, 3rd Edition (2022); simulator remains design-only.
