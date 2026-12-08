# Deterministic match simulation — model specification

**Status:** Design baseline only; not an implemented or calibrated simulator  
**Issue:** #52  
**Version:** 0.1  
**Date:** 8 December 2026

## 1. Purpose and non-goals

Define a reproducible, auditable foundation for a future IPL match simulator. The first implementation should simulate one innings and then a complete match only after innings-level invariants and scorecard replay are proven.

This specification does not claim predictive accuracy, does not implement DLS, and does not define a learned batting/bowling policy. It is not a substitute for official match scoring or umpire judgement. Historical scorecards are observations, never generated outcomes.

## 2. Authority and ruleset versioning

Every simulation input must identify an immutable `rulesetId` and effective season. The initial supported profile is IPL Men 2026 only. The current implementation profile is `ipl-men-2026` in `prototype/src/domain/cricket/rulesets.ts`; it records **MCC 2017 Code, 3rd Edition (2022)** because IPL 2026 was played before the MCC 4th Edition became effective on 1 October 2026. Do not apply the 4th Edition retroactively to IPL 2026. The current TypeScript ruleset is intentionally a narrow baseline (format, overs, balls per over, bowler limit, powerplay overs and short-pitched limit), not a complete encoding of the full playing conditions.

Primary rule sources:
- IPL 2026 Match Playing Conditions: https://documents.iplt20.com/bcci/documents/1774265031558_TATA_IPL_2026_Match_Playing_Conditions.pdf
- MCC Laws of Cricket (current digital source; MCC custodianship and version history): https://www.lords.org/mcc/about-the-laws-of-cricket
- MCC 2017 Code, 4th Edition (2026) effective date announcement: https://www.lords.org/lords/news-stories/mcc-announces-new-edition-of-laws-from-1-october-2026

Rules must be classified as one of:
1. `OFFICIAL_IPL_RULE`: explicitly specified by the season's IPL playing conditions.
2. `MCC_LAW`: supplied by the MCC Laws and not overridden by IPL conditions.
3. `SIMULATION_ASSUMPTION`: a deliberate simplification, named and versioned.
4. `UNSUPPORTED`: input/event cannot be modelled; fail closed rather than silently approximate.

The 2026 IPL playing conditions include season-specific T20 powerplay restrictions and a reduced-overs powerplay table. The four-overseas-player starting-XI/on-field restriction is a match eligibility rule, not a ball-outcome rule. Do not apply the 2026 profile to earlier seasons. Before implementation, map each encoded rule to its exact section/table in the 2026 PDF; the current ruleset does not yet encode reduced-over powerplay tables, interruptions, DLS or the full overseas eligibility checks.

## 3. Domain boundary and event model

Use a pure domain core with no browser, wall-clock, network, storage or global-random dependencies.

Suggested immutable input:
- `matchId`, `rulesetId`, `seed`
- batting and fielding team IDs
- ordered eligible batter/bowler IDs and player capability snapshots
- innings limits (overs, wickets, target where applicable)
- venue/environment snapshot with provenance and explicit uncertainty
- policy/model version IDs

Suggested event union (append-only, sequence-numbered):
- `InningsStarted`
- `OverStarted`
- `DeliveryResolved` (delivery classification, batter/bowler, bat runs, extras, total, legal-ball flag)
- `RunsCompleted` (completed runs and crossing/end state, if modelled)
- `WicketFell` (dismissal kind, dismissed player, credited bowler, replacement batter)
- `StrikeChanged`
- `OverCompleted`
- `TargetReached`
- `InningsCompleted`
- `MatchCompleted`

Each event records a deterministic sequence number and enough facts to replay state without rerunning probability calculations. Random draws are not re-evaluated during replay.

## 4. State and lifecycle

The minimum innings state includes:
- innings number and status (`NOT_STARTED`, `IN_PROGRESS`, `COMPLETE`, `ABANDONED`)
- total runs, wickets, legal balls and overs limit
- striker and non-striker
- current bowler and per-bowler legal balls/runs/wickets
- batter runs/balls and dismissal state
- extras split by type
- target and target status for a chase
- over-local state required by the selected ruleset (e.g. powerplay phase and over restrictions)

Lifecycle transitions are explicit. A completed innings cannot accept deliveries. A completed match cannot accept innings events. Unsupported interruption/DLS/resumption behavior must return an explicit unsupported result until implemented under a separately versioned ruleset.

## 5. Deterministic randomness

- Inject a documented PRNG implementation and seed; do not call `Math.random()` in domain code.
- Derive independent named random streams from the root seed (e.g. batter outcome, extras, fielding) so adding an unrelated draw does not silently perturb every later delivery.
- Record algorithm name/version, root seed and stream derivation version in the simulation manifest.
- Same canonical input + same seed + same engine/model/ruleset versions must produce byte-equivalent canonical event logs and final state.
- Replay consumes recorded events and must not call the PRNG.
- Changing any model/ruleset version must change the manifest identity, even if output happens to remain the same.

## 6. Invariants

At minimum, property and transition tests must establish:
- innings total equals batter runs + all awarded extras;
- legal-ball count increments only for deliveries classified legal by the active ruleset;
- wides/no-balls and other extras follow the season rules and cannot be double-counted;
- wickets never exceed the innings limit and each dismissal is represented once;
- bowler-credited wickets exclude dismissal kinds not credited to the bowler;
- striker/non-striker identities are distinct and refer to eligible active batters;
- a bowler cannot bowl consecutive overs and per-innings bowling limits are enforced by the ruleset;
- over completion occurs at the configured legal-ball count, not raw delivery count;
- target reached, all-out, overs exhausted and abandonment terminate innings exactly once;
- event sequence numbers are strictly increasing;
- replayed state equals the state produced during original simulation.

The exact rules for strike rotation, crossing, run-outs, retired hurt, penalty runs, free hits, no-balls, wides, short runs, timed out and other dismissal/extras cases must be mapped to the chosen IPL conditions and MCC Law sections before implementation. Do not approximate them from memory.

## 7. Outcome model and calibration

The first outcome model must be a frozen, documented baseline, not a learned agent. Candidate baseline: empirical conditional distributions derived from ball-by-ball data, stratified only where sample sizes support stable estimates (e.g. batter/bowler handedness or phase only after data quality review). Sparse cells back off through a documented hierarchy and emit a calibration warning.

Required provenance register for every dataset:
- source URL, licence and retrieval date
- seasons/matches included and exclusions
- schema/version and transformation commit
- known coverage gaps (rain, DLS, super overs, abandoned matches, missing player IDs)
- whether a feature is observed or inferred

Do not combine observed player skill with simulated latent attributes without explicit feature provenance. Cricsheet is an event-data source, not an authoritative source for every player attribute or every IPL adjudication.

## 8. Evaluation design and leakage controls

Before tuning, freeze:
- a chronological season holdout (latest complete eligible season);
- a validation split by match, not by delivery, to prevent adjacent deliveries from the same match leaking across partitions;
- a separate development/training set;
- deterministic baseline versions and seeds.

Where player-specific parameters are evaluated, additionally report a player-disjoint or time-forward evaluation to expose identity leakage. Do not use future-season statistics to predict earlier matches.

Metrics should include:
- run distribution calibration and mean absolute error for innings totals;
- wicket distribution calibration and absolute error;
- legal-ball/innings-length agreement;
- batter and bowler aggregate error;
- log loss or Brier score for probabilistic event classes;
- calibration curves and interval coverage;
- match outcome accuracy only as a secondary metric, with uncertainty intervals and a baseline comparison.

Report per-season and aggregate results, sample sizes, confidence intervals and failure slices. No “accurate” or “realistic” claim without held-out results and a frozen baseline comparison.

## 9. Test strategy and Definition of Done

BDD acceptance criteria must cover deterministic replay, unsupported rules, innings lifecycle, scoring invariants, wickets, extras, over transitions, target termination, and provenance/holdout safeguards.

- Unit tests: 100% statement, branch, function and line coverage for changed critical domain modules.
- Property tests: scoring conservation, legal-ball accounting, event sequence monotonicity, replay equivalence and lifecycle invariants over generated valid inputs.
- Integration tests: complete innings and match runs under the 2026 ruleset; serialized manifest/event-log replay.
- Simulation tests: deterministic seed corpus, edge-case corpus, distribution regression against frozen baseline.
- Selenium: no new browser journey applies while this slice is headless; existing Selenium/Playwright CI gates remain required. If a match UI is added, every changed user workflow needs Selenium coverage.
- Typecheck, build, Playwright, Selenium, Windows smoke and dependency audit must pass on final PR head.

## 10. Explicit exclusions for the first vertical slice

Do not implement DLS, Duckworth–Lewis–Stern target recalculation, Super Over, rain interruption/resumption, historical rulesets, umpire judgement, player injury, tactical AI, auction-policy learning or season scheduling in the first innings slice. Each requires its own authoritative rules, data and acceptance criteria.

## 11. Open design decisions

- Confirm whether the first release should simulate only a standard uninterrupted innings or include a narrowly defined set of stoppages.
- Choose and document a PRNG algorithm with cross-runtime reproducibility tests.
- Decide canonical event serialization and schema migration policy.
- Select empirical data fields only after profiling actual Cricsheet coverage and licences.
- Define how the simulator represents unknown/low-confidence player skill without implying observed fact.

No implementation or calibration claim is made by this document.
