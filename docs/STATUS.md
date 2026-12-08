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

- The official final list contains 282 entries.
- Current reconciliation has 23 unique exact identity matches; 259 records require manual review.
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

1. Close remaining Gate 0 data-quality gaps: broader official-scorecard spot checks (including rain-shortened matches and transfers). Career-save migration compatibility is implemented and validated in PR #46; it is pending merge.
2. Complete evidence-based manual reconciliation of the 259 unresolved IPL 2027 register identities; do not fuzzy-match or infer missing facts.
3. Audit and harden the existing live auction workflow against verified season-specific rules (increment bands, retention/RTM, accelerated lots, clocks/ties/withdrawals and fee-cap handling); distinguish verified rules from simulation assumptions.
4. Build a validated match/season simulation vertical slice only after documenting model assumptions and calibration data. Keep policy training deferred until reproducible simulation and holdout evaluation exist.
5. Keep all feature PRs on the mandatory 100% BDD, 100% Selenium in-scope workflow, 100% critical-domain unit coverage, integration/simulation, build and review DoD.


## Career-save compatibility validation (2026-12-08)

Issue #45 tracks the next compatibility slice on branch `test/career-save-compatibility`. The implementation adds stricter save-envelope timestamp/schema validation, schema 3 → 4 and future-version preservation tests, IndexedDB v1 → v2 data-preservation coverage, a real browser startup recovery journey, BDD traceability and documentation correction. PR #46 has passed its complete CI workflow and is ready for review, but remains unmerged pending explicit user approval. Database version 2 adds the auction object store while preserving career records. **Validation evidence (2026-12-08, GitHub Actions run #463):** 275/275 unit/integration tests; 24/24 BDD scenarios and 129/129 steps; 100% statements, branches, functions and lines for configured critical modules; Playwright E2E 5/5; all four Selenium browser journeys passed; Windows setup smoke; typecheck; production build; dependency audit reported 0 vulnerabilities.
