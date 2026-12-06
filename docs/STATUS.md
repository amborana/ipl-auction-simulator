# Project Status

**Last updated:** 2026-12-06  
**Overall status:** Foundation work and official IPL 2027 register ingestion are merged. Phase 1 playable auction implementation is complete in PR #36; the final exact-head CI run and merge are pending.  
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

| PR | Capability | State |
|---|---|---|
| #36 | Phase 1 playable auction: lifecycle, rival agents, live UX, persistence/replay and mandatory 100% BDD/Selenium/unit DoD | Implemented; final exact-head CI and merge pending |

PR #17 was superseded by #23 and is closed as merged through ancestry. All currently tracked implementation PRs through #35 are integrated.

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

- PR #36 contains 15 executable acceptance criteria with BDD, unit/property/integration and Selenium traceability. One domain-only stale-command criterion is intentionally not a browser workflow.
- The critical auction kernel and rival-agent modules enforce 100% statement, branch, function and line coverage.
- CI includes Selenium browser journeys, Playwright E2E with axe accessibility checks, responsive and keyboard interaction checks, Windows smoke, typecheck, build and dependency audit.
- Final merge is gated on all checks passing for the exact PR head SHA.
- Keep the 259 unresolved 2027 identities out of automatic historical-stat joins and retain data/branding rights gates.
