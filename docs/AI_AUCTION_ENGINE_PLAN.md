# AI-driven IPL auction engine: implementation plan

**Status:** Active roadmap; first implementation slices exist  
**Last reviewed:** 8 December 2026

> Implementation status is tracked in [AI_AUCTION_ENGINE_STATUS.md](./AI_AUCTION_ENGINE_STATUS.md). The plan remains the target architecture; do not read future design sections as implemented functionality. Integrated implementation slices include PR #33 (auction kernel), #34 (valuation/agents), #31 (cricket rules foundation), #32 (learning contracts), #36 (playable auction), #37–#43 (franchise/culture/context capabilities) and #44 (dependency security maintenance). These are merged into main. Future phases in this document remain planned until their acceptance criteria are met.  
**Scope:** Engine-first foundation for a multi-agent, adaptive IPL franchise simulation  
**Related baseline:** [Auction rules and valuation research](./AUCTION_RULES_AND_VALUATION.md)

## 1. Product objective

Build a deterministic, testable cricket-management simulation in which ten independently configured franchise agents make strategic decisions under season-specific IPL rules. Agents should differ in recruitment philosophy, squad needs, home conditions, coaching preferences, risk tolerance and opponent beliefs. Over repeated auctions and simulated seasons, they should be able to update their beliefs and policies from observed outcomes.

This is not a requirement to put a general-purpose LLM in the bidding loop. The core decision system should be explainable, fast, reproducible and constrained by the rules engine. "Learning" means measured updates to player beliefs and strategy parameters, not arbitrary randomness or pretending simulated outcomes are real cricket evidence.

## 2. Architectural principles

1. **Rules are authoritative.** The rules/validation layer determines what is legal. An agent may propose an action, but cannot bypass purse, squad, eligibility or auction-format constraints.
2. **Agents decide; the engine executes.** Franchise intelligence proposes actions. The auction state machine validates and applies them.
3. **Keep the core framework-independent.** Domain, valuation, bidding and simulation code must not import React, browser APIs or UI state.
4. **Deterministic by default.** Inject a seeded random-number generator. Identical inputs, model versions and seeds must reproduce identical results.
5. **Separate evidence from assumptions.** Every player attribute and rule should carry provenance, effective season and confidence where applicable. Unknown must remain unknown; do not infer nationality, age, capped status, injury or official base price from names or weak proxies.
6. **Separate price concepts.** Official reserve/base price, global performance estimate, franchise-specific willingness to pay and live bid/winning price are different values.
7. **Learning is versioned and inspectable.** Persist model version, observations, update reason and before/after parameters. Support reset, freeze and baseline comparison.
8. **No data leakage.** A season's agent may only use information available by the auction/decision date. Future performance cannot influence past valuations.
9. **Build in vertical slices.** A headless auction and tests come before the auction-room UI.

## 3. Technology decisions

### Initial implementation

| Concern | Decision | Rationale |
|---|---|---|
| Core language | TypeScript | Matches the existing React/Vite application and supports a shared typed domain without a network service |
| Auction and agent runtime | Custom TypeScript modules | Small, auditable decision loop; no external inference dependency in the bidding path |
| Unit/property tests | Vitest + fast-check (already in prototype dev dependencies) | Rule-boundary and invariant testing |
| Statistical updates | Pure TypeScript implementations initially | Bayesian updates and contextual-bandit updates are lightweight and easy to reproduce |
| Randomness | Injected seeded PRNG interface | Replayable simulations and stable tests |
| Persistence | Versioned career-save records; keep storage adapter separate | Allows local-first play and later PostgreSQL/cloud persistence |
| Python ML | Deferred, offline/optional model-training boundary | Only introduce when curated data and benchmark evidence justify it |

### Explicitly deferred libraries

- **TensorFlow.js:** not part of the first engine milestone. Reconsider only for a demonstrated prediction task with enough clean training data and a held-out evaluation set.
- **Brain.js:** not required; avoid adding overlapping neural-network dependencies for experimentation alone.
- **XGBoost/Python:** candidate for offline player-performance modelling after data quality, feature definitions and evaluation baselines exist. It must not become a runtime dependency for basic auction legality or bidding.
- **Reinforcement-learning frameworks:** defer until a credible season/match simulator exists. Early policy learning will use contextual bandits and controlled simulation experiments.
- **LLM/agent frameworks (including LangChain):** not used for legal validation or per-bid decisions. A future optional narrative/scouting assistant may use an LLM, but its output cannot alter authoritative state or rules.

## 4. Target architecture

```text
prototype/src/
  domain/
    player.ts                 # identity, role, country, status, evidence
    franchise.ts              # franchise identity and squad state
    auction.ts                # auction state, lots, bids, outcomes
    auction-rules.ts          # season + auction-format rules
    pitch.ts                  # sourced or explicitly simulated conditions

  data/
    player-repository.ts      # season-aware, provenance-aware access
    official-auction-import/  # official register import + validation
    statistics/               # Cricsheet and other licensed/source data

  engine/
    auction-state-machine.ts  # nomination, bidding, close, sold/unsold
    bid-validator.ts          # authoritative legality checks
    purse-manager.ts
    squad-validator.ts
    valuation/
      performance-model.ts
      market-value.ts
      uncertainty.ts
    agents/
      franchise-agent.ts
      franchise-profile.ts
      squad-planner.ts
      bidding-policy.ts
      opponent-model.ts
    learning/
      bayesian-player-updater.ts
      contextual-bandit.ts
      strategy-memory.ts
      learning-evaluator.ts
    simulation/
      seeded-rng.ts
      auction-runner.ts
      season-simulator.ts     # later milestone

  tests/
    rules/
    valuation/
    agents/
    auction/
    simulation/
```

This is a target module map, not a requirement to create every folder immediately. Existing modules should be migrated incrementally, with compatibility tests around current flows.

### Runtime boundary

- UI calls application/use-case functions and subscribes to immutable auction snapshots.
- Franchise agents receive a read-only decision context and return a proposed action plus explanation.
- The auction state machine validates that action and emits domain events.
- Learning consumes completed, attributable observations after the event/auction/match; it does not mutate a running auction retroactively.
- Storage adapters persist snapshots, events and versioned learning state. The core engine must run in Node tests without a browser.

## 5. Domain model

### Player record

At minimum: stable player identity; display name; role and role provenance; country/nationality and overseas eligibility; capped/uncapped status and effective season; registration eligibility; official reserve price and source; auction set/marquee metadata; season and career statistics; availability only when sourced; data completeness; valuation output and confidence.

Keep raw sourced facts immutable. Derived features and estimates belong in separate structures and must record model version and source window.

### Franchise profile

Each franchise has:

- **Identity:** franchise ID, home venue(s), season and historical squad.
- **Cricket philosophy:** configurable preference vector (e.g. stability, aggression, youth development, spin emphasis, pace emphasis, flexibility).
- **Coaching model:** explicit tactical preferences and development priorities. Do not assert undocumented real-world coaching philosophies as facts; use clearly labelled simulation profiles unless sourced.
- **Home-condition model:** pitch and venue tendencies with provenance, season window and uncertainty. Do not treat a ground as having one permanent pitch.
- **Recruitment policy:** role priorities, age/development preference when age is sourced, domestic/overseas strategy, risk budget.
- **Financial policy:** purse reserve, maximum willingness-to-pay policy, bid increment response and risk limits.
- **Memory:** past auction decisions, realised outcomes, prediction errors and learning-state version.

Real franchise identities can be represented, but tactical profiles should be editable simulation archetypes unless supported by attributable public evidence. Avoid stereotypes and unsupported claims about real staff.

### Auction rules configuration

Rules must be data/configuration driven by season and auction format: purse; squad min/max; overseas squad cap; overseas playing-XI/on-field cap; reserve-price policy; bid increments; registration and eligibility; retention/RTM; mega/mini-auction differences; overseas fee cap; Impact Player and match-fee treatment where relevant. Each rule needs source, effective date/season, status (verified / provisional / simulation assumption) and tests. Missing rules should fail closed or be explicitly marked unsupported, not silently guessed.

## 6. Valuation and intelligence design

### Layer A — evidence-based player evaluation

Produce a global estimate of player contribution and uncertainty from role-appropriate, recency-weighted evidence. Features may include batting average/strike rate/boundary rate/consistency, bowling economy/average/strike rate/wickets, phase-specific performance, fielding where reliable, sample size, competition/context and career baseline. Do not compare raw batting and bowling totals without role normalisation. Small samples should widen uncertainty and shrink estimates toward a conservative role/competition prior.

The first version should be a transparent statistical model with a written explanation of each feature. Do not use an arbitrary fallback such as "no scorecard means ₹1 Cr" as if it were a measured valuation. Missing data should yield a low-confidence prior or an explicit unavailable estimate.

### Layer B — franchise-specific value

For franchise (f) and player (p):

`teamValue(f,p) = expectedContribution(p, conditions_f, roleNeed_f, philosophy_f) - riskAdjustment(f,p)`

This is a conceptual decomposition, not a fixed final formula. Team value should account for:
- squad role gap and replacement quality;
- home-condition and tactical fit;
- overseas eligibility and remaining overseas slots;
- remaining purse and slots, including opportunity cost;
- player uncertainty, availability evidence and role flexibility;
- alternative players likely to remain available.

A player's value must not be inflated merely because a franchise needs a player; need changes willingness to pay, not the evidence-based estimate of underlying ability.

### Layer C — bidding policy

A bid proposal uses team-specific value, reserve price, purse, squad feasibility, rival demand beliefs, bid increments and the franchise's risk policy. A bid is never submitted unless the authoritative validator accepts it. Rival agents should not all share identical multipliers or bid distributions.

### Layer D — learning

1. **Bayesian updating:** update player skill beliefs as new real or simulated observations arrive; retain uncertainty and source labels.
2. **Contextual bandits:** learn which recruitment/bidding actions perform well in a context (squad gaps, purse state, role scarcity, conditions). Keep exploration bounded and explainable.
3. **Opponent modelling:** update beliefs about rivals from observed bids and purchases, without claiming to know hidden real-world intentions.
4. **Reinforcement learning (later):** only after the season/match simulator is validated. Reward should balance wins/points, squad value, budget efficiency, player development and constraints; use held-out seeds/seasons to detect simulator exploitation.
5. **Strategy memory:** persist observations and parameter changes per career save, with schema/model versioning and a reset/freeze option.

Real-world observations and simulated observations must be stored separately. Simulated outcomes can train an in-game agent, but must never be re-labelled as real player evidence.

## 7. Delivery phases and exit criteria

### Phase 0 — audit and contract (small, first)
- Map current `auction.ts`, `player-data.ts`, `pre-auction.ts`, season and persistence models.
- Document existing behaviour and compatibility constraints.
- Agree core domain contracts and the first supported auction season/format.
- Exit: architecture decision and migration plan reviewed; no UI expansion in this phase.

### Phase 1 — headless auction kernel
- Introduce typed auction state, immutable snapshots, event types and seeded RNG.
- Implement legal bid validation, purse accounting, squad size and overseas constraints using a rules config.
- Implement nomination, bid, sold/unsold and event replay.
- Exit: complete auction runs in Node without React; invariants/property tests pass.

### Phase 2 — official player data and provenance
- Import the official auction list for a supported season into a validated structured dataset.
- Store country, role, capped status, reserve price, set and registration metadata with source references.
- Join Cricsheet statistics by stable identity; report unmatched/ambiguous players rather than guessing.
- Exit: data audit report, duplicate/identity tests, no fabricated official fields, explicit coverage metrics.

### Phase 3 — valuation engine
- Implement role-aware recency-weighted performance features, uncertainty and explanations.
- Keep reserve price, global estimate and team-specific value separate.
- Back-test against held-out historical seasons and compare calibration/error by role and sample size.
- Exit: benchmark report and tests; missing data produces uncertainty, not fabricated precision.

### Phase 4 — independent franchise agents
- Implement agent interface and configurable profiles for all ten franchises.
- Add squad planner, role needs, purse strategy, pitch fit and distinct bidding policies.
- Add opponent belief model and decision explanations.
- Exit: same auction context produces demonstrably different agent choices; no illegal action reaches state mutation.

### Phase 5 — auction and season simulation harness
- Run full auctions over multiple seeds and season configurations.
- Add a first match/season outcome model only when input data and calibration criteria are defined.
- Record event logs, agent decisions and metrics.
- Exit: repeatable simulations, invariant checks, baseline comparisons and reproducible reports.

### Phase 6 — adaptive learning
- Add Bayesian updates and contextual-bandit learning first.
- Persist per-franchise memory across seasons and expose learning diagnostics.
- Evaluate against frozen baseline agents and held-out scenarios.
- Exit: learning improves a predefined metric without rule violations, runaway spending or strategy collapse.

### Phase 7 — advanced ML/RL experiments
- Evaluate Python/XGBoost for specific prediction targets using curated datasets.
- Evaluate reinforcement learning only against a validated simulator and baseline policies.
- Promote a model only if it beats a simple baseline on held-out data and has a documented rollback path.
- Exit: model card, benchmark, reproducibility and fallback policy.

### Phase 8 — UI integration
- Build auction room, player discovery, squad dashboard, bid console, agent rationale and learning-history views on top of engine APIs.
- UI must not duplicate rules, valuation or bidding logic.
- Exit: UI actions map to use cases; end-to-end tests prove engine state is authoritative.

## 8. Quality gates and metrics

### Hard invariants
- Purse never becomes negative.
- Squad never exceeds configured size or overseas cap.
- Playing-XI/on-field overseas limits are validated in the correct context.
- A player cannot be sold to multiple teams in one auction.
- Ineligible/unregistered players cannot be nominated or purchased.
- A bid is above the current bid and conforms to configured increments.
- Auction transitions follow the state machine; no bids after close.
- Replaying the same event log and seed reproduces the same final state.
- Learning updates cannot rewrite historical auction outcomes.

### Intelligence metrics
- Agent strategy diversity (not just different random seeds).
- Squad role coverage and feasible XI quality.
- Price paid relative to each agent's pre-bid estimate.
- Purse utilisation and unspent-purse opportunity cost.
- Player estimate calibration and uncertainty coverage.
- Prediction error by role, season and sample-size bucket.
- Learning performance versus frozen baselines on held-out scenarios.
- Robustness when pitch conditions, injuries/availability inputs or rival policies change.

Do not optimise a single win-rate number at the expense of squad legality, budget realism or strategic diversity.

## 9. First implementation slice

The first code milestone should not attempt deep learning. It should deliver:

1. Pure TypeScript domain types for players, franchises, auction config/state and rules.
2. A seeded random source interface (even if the first core path is deterministic).
3. A bid validator and purse/squad invariant tests.
4. A minimal headless auction runner with a deterministic baseline agent.
5. A machine-readable event log and replay test.
6. A status report identifying data fields still missing for the chosen season.

This creates a sound platform for the player valuation model and adaptive agents without adding premature ML dependencies.

## 10. Component-level design documents

Detailed contracts, conceptual interfaces, implementation steps, testing strategies and exit criteria are maintained in [`docs/engine/`](./engine/README.md). The component documents cover the auction kernel, player data/valuation, franchise agents, franchise context, learning/memory and simulation harness. The component tracker is [`docs/engine/STATUS.md`](./engine/STATUS.md). Keep those documents aligned with this programme plan as implementation proceeds.

## 11. Definition of done for the engine-first programme

The engine is ready for a full auction UI only when a headless multi-franchise auction can complete under a sourced season ruleset, all invariants pass, player values expose evidence and uncertainty, franchise decisions are distinct and explainable, simulations are reproducible, and learning is demonstrably better than a frozen baseline on held-out scenarios. Until then, UI work is limited to fixes needed to keep the prototype usable.


## 12. Implementation checkpoint (2026-12-08)

PRs #43 and #44 are merged. The venue-context slice is integrated with 2026 schedule-backed venue identities and deterministic samples from neutral broad priors; historical pitch calibration remains deferred. The dependency fix pins patched glob/minimatch release lines; PR workflow #437 reported zero vulnerabilities and passed the complete current quality suite.

The next work is not another broad AI/ML layer. First close remaining data/compatibility gaps (scorecard spot-check breadth, rain-shortened matches, transfers and career-save migration). Then harden the existing auction against verified season-specific rules. Build a calibrated deterministic match/season simulator before implementing policy learning. Existing franchise agents remain deterministic heuristic baselines; no trained model or automatic learning loop is claimed.

## 12. Franchise trading and transfer system (new engine requirement)

The programme includes a first-class **Franchise Trading & Transfer Engine**. It is separate from the auction state machine, but shares canonical player, franchise, contract, season-rules and financial-ledger boundaries.

Required transaction types include cash-consideration transfers, one-for-one swaps, multi-player packages, player-plus-cash deals and any multi-franchise structure explicitly allowed by the selected ruleset. Each side may include multiple players. Contract/salary obligations and transfer consideration must be represented separately from auction purse debits and any league fee/fund accounting.

A season-specific trading calendar must model off-season windows, retention/release and auction-registration deadlines, permitted post-auction/in-season mechanisms, effective dates and trading freezes. Never assume that a transaction or window is permitted in every IPL season; rules require authoritative provenance and effective dates. Unverified or unsupported transactions fail closed. The career timeline is configurable and must not be presented as official IPL regulation.

All proposals use an explicit negotiation state machine (proposal, counter, approval, validation, commit, rejection, withdrawal, expiry/cancellation). Human and AI franchises can negotiate independently. Agents consider squad needs, role fit, contract commitments, financial consideration, alternatives and risk. Player consent/preferences and contract approvals are modeled as configurable simulation/ruleset requirements rather than assumed universal legal rules.

Multi-player deals are atomic across both rosters, player contracts and financial ledgers. Use integer-safe currency, append-only events, expected versions and idempotency keys. A failed validation or partial infrastructure failure must leave all authoritative state unchanged. A committed deal updates the canonical roster/contract state and makes the correct purse/eligibility state available to the auction kernel.

### Delivery phase (add after the initial auction-kernel slice)

- Define trade proposal, package, consideration, contract assignment, approval and event contracts.
- Implement season-specific trading windows and transaction legality with provenance.
- Implement cash transfer and one-for-one exchange, then multi-player and player-plus-cash packages.
- Add atomic commit/rollback, ledger accounting, idempotency and replay.
- Integrate player/contract/roster/purse state with pre-auction and auction setup.
- Add independent AI negotiation policies and human trading-centre workflows.
- Validate with BDD, unit/property, integration, seeded multi-franchise simulation and Selenium UI suites.

Exit criteria: every supported deal type works under a verified or explicitly labelled simulation ruleset; unsupported deals fail closed; all roster/contract/financial invariants hold; replay and retries are deterministic/idempotent; agents cannot bypass the validator; and the full project DoD passes (100% BDD acceptance traceability, 100% applicable Selenium workflow coverage and 100% critical-module unit coverage).

This is a target requirement, not an assertion that trading is currently implemented. Official IPL trading rules and dates must be verified season by season before a ruleset is marked verified.
