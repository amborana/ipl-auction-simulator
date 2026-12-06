# Component 06 — Auction and season simulation harness

**Implementation status:** Auction-level deterministic baseline in PR #34; match/season simulation not started.  
**Priority:** P1 for auction benchmarking; P2 for multi-season learning  
**Primary language:** TypeScript initially.

## 1. Purpose

Provide repeatable environments to run auctions and, later, seasons of cricket so the engine and agents can be tested, compared and trained safely. The harness is a test/evaluation environment, not a source of real-world cricket facts.

## 2. Responsibilities

- Run auctions headlessly across multiple seeded scenarios.
- Generate reproducible auction inputs and public event streams.
- Replay events and capture agent decision traces.
- Produce aggregate metrics and per-run diagnostics.
- Compare new agent policies with frozen baselines.
- Later, simulate match/season outcomes using a separately documented model.
- Provide held-out seeds and scenario sets for evaluating learning.

## 3. Non-responsibilities

- Defining auction legality (kernel owns that).
- Altering official player statistics.
- Treating simulated outcomes as actual IPL results.
- Tuning models on the same evaluation set used to report final performance.

## 4. Harness design

### Auction simulation

Input: ruleset, player pool, franchise profiles, agent policy versions, seed and scenario configuration.

Output: event log, final auction snapshot, purse/squad invariants, decision traces, per-franchise metrics and reproducibility metadata.

### Match/season simulation (later)

Separate modules should model selection, pitch conditions, innings/overs and player performance. The first match model can be abstract and aggregate rather than ball-by-ball, but its assumptions and calibration must be documented. Match outcomes should be stochastic but seeded. The auction engine must not depend on match-simulation internals.

## 5. Metrics

- Purse spent and unspent; average price relative to agent estimates.
- Squad completeness, role coverage and overseas balance.
- Illegal action/rejection rate and invariant violations.
- Agent strategy diversity and decision entropy.
- Auction outcome variance across seeds.
- Player estimate calibration and uncertainty coverage.
- Later: points/wins, net run rate proxy, player development, roster continuity and budget efficiency.

No single metric should dominate. A policy that wins by exploiting an unrealistic simulator or violating intended roster realism must fail evaluation.

## 6. Implementation plan

1. Add seeded RNG interface and scenario fixtures.
2. Run deterministic baseline agents through full auction kernel.
3. Store event logs and decision traces in a stable serialisation format.
4. Add multi-seed batch runner and summary metrics.
5. Add regression scenarios for edge cases and adversarial auction states.
6. Add frozen-agent benchmark suite.
7. Design match/season simulator assumptions and data needs separately.
8. Add held-out scenario sets before learning algorithms are promoted.

## 7. Test strategy

- Same config/seed reproduces the same auction output and event log.
- Different seeds vary only stochastic decisions, not legality.
- Batch aggregation matches individual run results.
- Regression fixtures remain stable across refactors.
- All runs preserve kernel invariants.
- Evaluation separates training and held-out seeds.
- Simulated player outcomes are labelled and stored separately from real data.

## 8. Exit criteria

A multi-franchise auction can run over many seeds with reproducible logs, invariant reports and benchmark comparisons. A season simulator is not considered ready for RL until its assumptions, calibration and held-out evaluation are documented and reviewed.


## Current implementation evidence (6 December 2026)

PR #34 runs ten deterministic franchise bidding strategies through the authoritative auction kernel and produces reproducible outcomes. This is an auction simulation harness, not a calibrated cricket match or season simulator. Add multi-seed benchmark reports, decision traces and held-out scenario suites before policy learning; build and calibrate match/season outcomes separately.