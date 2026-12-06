# Project Status

**Last updated:** 2026-12-06  
**Overall status:** Foundation work and official IPL 2027 register ingestion are merged. Phase 1 playable auction delivery is in progress in draft PR #36.  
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
| #36 | Phase 1 playable auction: lifecycle, rival agents, auction UX and mandatory 100% BDD/Selenium/unit DoD | Draft; not merge-ready |

PR #17 was superseded by #23 and is closed as merged through ancestry. All currently tracked implementation PRs through #35 are integrated.

## Engineering boundaries

- TypeScript owns offline domain logic; React is an adapter. Java/Spring Boot remains deferred for optional cloud sync/admin/ingestion.
- Money uses integer lakh units; simulation decisions are deterministic and versioned.
- Official IPL facts (registration, nationality, capped status, reserve price and rules) remain separate from simulated valuations, bids, career state and agent behaviour.
- Real IPL identities are used only where season-specific sources support them. Do not infer missing facts or fuzzy-match ambiguous identities.
- No trained ML is claimed. Deterministic heuristics and learning contracts are not trained models.
- The auction kernel covers a bounded headless auction foundation. RTM/retentions, accelerated lots, auctioneer timing, tie/withdrawal handling and full official auction procedures remain future work.
- IPL Men 2026 is the only executable cricket ruleset currently included. Contextual umpire decisions, full dismissal legality, strike changes, DLS and historical rulesets remain future work.
- Match simulation, live auction UX, full season simulation, advanced scouting, youth development and franchise-context systems remain future work.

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

## Phase 1 completion gates

1. Complete configurable auction lifecycle, including progressive increments, auctioneer withdrawal, accelerated lots, retentions and RTM/matching rights.
2. Integrate nine differentiated rival strategies and deterministic explainable multi-agent bidding.
3. Complete career hand-off, live auction room, save/reload, replay and final squad review.
4. Meet 100% BDD acceptance-criteria traceability, 100% Selenium in-scope workflow coverage and 100% statement/branch/function/line coverage for critical domain modules.
5. Keep the 259 unresolved 2027 identities out of automatic historical-stat joins and retain data/branding rights gates.
