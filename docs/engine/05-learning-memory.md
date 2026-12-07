# Component 05 — Learning and persistent strategic memory

**Implementation status:** Reward/evaluation contracts in PR #32; public-event opponent reports in PR #42. No trained policy or automatic learning loop.  
**Priority:** P2 — depends on event stream, agent policies and outcome evaluation  
**Primary language:** TypeScript initially; optional offline Python experiments later.

## 1. Purpose

Allow franchise agents to adapt across auctions and seasons by updating beliefs and policy parameters from attributable observations. Learning must be measurable, reversible, versioned and distinct from random variation.

## 2. Responsibilities

- Update player-skill beliefs when new evidence arrives.
- Learn recruitment and bidding preferences from contextual outcomes.
- Update opponent beliefs from public bidding events.
- Persist per-franchise, per-career strategy memory.
- Keep real-world observations and simulated observations in separate namespaces.
- Track model versions, update reasons, evaluation metrics and rollback points.
- Support freeze, reset, export and migration of learning state.

## 3. Non-responsibilities

- Changing official player facts or auction rules.
- Mutating a completed auction retroactively.
- Treating a simulated performance as real-world evidence.
- Training an RL policy before the match/season simulator is validated.
- Making opaque model changes without an audit trail.

## 4. Learning stages

### Stage A — Bayesian player-belief updates

Maintain a prior estimate and uncertainty for relevant player skills. Update from new observations with a likelihood appropriate to the statistic and role. Use shrinkage and sample-size awareness. Real match data and in-game simulated match outcomes must update separate belief tracks unless an explicit policy defines how they combine.

### Stage B — contextual bandits

Learn which recruitment/bidding actions are effective in a context such as role gap, purse state, overseas slots, player uncertainty and rival demand. Begin with a simple interpretable algorithm (e.g. epsilon-greedy or Thompson sampling over well-defined action buckets). Bound exploration and preserve a stable baseline.

### Stage C — opponent belief updates

Update probability estimates from observable bids, nominations and pass decisions. Store evidence counts and uncertainty. Do not inspect rival agents' private profiles.

### Stage D — reinforcement learning (deferred)

Only consider RL after a match/season simulator has calibration evidence, stable reward definitions, held-out scenarios and baseline policies. Guard against reward hacking and simulator exploitation. Do not use RL to enforce rules.

## 5. Observation and memory contract

```ts
interface LearningObservation {
  observationId: string;
  careerId: string;
  franchiseId: string;
  sourceKind: "real-world" | "simulated";
  eventType: string;
  contextVersion: string;
  payload: unknown;
  observedAtSeason: number;
}

interface LearningState {
  careerId: string;
  franchiseId: string;
  algorithm: string;
  schemaVersion: number;
  modelVersion: string;
  parameters: Record<string, number>;
  updatedThroughEventId?: string;
}
```

Every update should record prior state reference, observation IDs, algorithm/version, resulting parameters and evaluation outcome. Use idempotent observation IDs so replaying an event does not double-train an agent.

## 6. Implementation plan

1. Define observation schema, provenance namespaces and versioned memory.
2. Add event consumer that processes only completed, attributable observations.
3. Implement Bayesian updates for a small set of measurable skills.
4. Implement contextual-bandit policy for bounded strategic choices.
5. Add per-career persistence adapter and migration/reset support.
6. Build evaluation harness against frozen agents and held-out seeds.
7. Add learning diagnostics and strategy-diversity monitoring.
8. Revisit RL only after simulator validation gates are met.

## 7. Evaluation and safety

- Compare learned agents with frozen baselines on identical held-out seeds.
- Track budget efficiency, squad quality, role coverage and outcomes—not just win rate.
- Monitor strategy diversity and detect collapse into one exploit.
- Keep a rollback snapshot and a no-learning mode.
- Ensure exploration cannot violate rules or spend beyond constraints.
- Ensure simulated observations never enter real-world player-stat datasets.
- Test idempotency, schema migration and deterministic replay.

## 8. Exit criteria

Learning demonstrably improves a predeclared metric on held-out scenarios versus frozen baselines, with no increase in rule violations or exploit behaviour; every update is explainable and reversible; memory survives save/reload and version migration.


## Current implementation evidence (6 December 2026)

PR #32 defines simulated experience/policy contracts, a weighted franchise reward with rule-violation disqualification, and paired candidate-versus-frozen-baseline evaluation over identical held-out scenarios. PR #42 adds descriptive opponent reports derived from public bid/pass commands; this is not policy training, automatic memory updates or access to private rival state. Bayesian player-belief updates, contextual bandits, RL and an idempotent experience store remain unimplemented. The next gate is a validated simulation harness and idempotent experience persistence.