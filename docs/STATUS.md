# Project Status

**Last updated:** 2026-12-06  
**Overall status:** Core offline career, season-data, auction, valuation, cricket-rules and learning foundations are integrated into `main`. Official IPL 2027 register ingestion is the remaining open implementation PR.  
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
| #19 | Ball-by-ball tactical match design and coding standards | Merged as design documentation |
| #21 | Franchise selection and pre-auction signing design | Merged as design documentation |

All implementation merges were performed in dependency order with merge commits. Relevant CI was green and GitHub reported a clean merge state before each merge.

## Remaining pull requests

| PR | Capability | State |
|---|---|---|
| #35 | Official IPL 2027 auction register importer and identity reconciliation | Open; integration conflict being resolved |
| #17 | Initial offline/free-core spike | Superseded by #23; do not merge separately |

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

## Next integration gates

1. Resolve #35's merge conflict against current `main`, preserving the existing Windows and Cricsheet workflow gates.
2. Run the complete workflow on the resulting head, including official-register parsing, unit/property tests, Playwright, Selenium, typecheck, build and audit.
3. Merge #35 only after GitHub reports a clean merge state and all required checks pass.
4. Keep the 259 unresolved identities out of automatic historical-stat joins.
