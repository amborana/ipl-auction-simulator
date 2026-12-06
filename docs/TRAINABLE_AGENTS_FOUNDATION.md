# Trainable franchise agents — foundation

## Commitment

Franchise agents and statistical models must be trainable, measurable, reproducible and replaceable. The authoritative auction/cricket engines remain independent of learning algorithms.

This foundation defines contracts and evaluation safeguards. It does **not** claim that a learned policy or production ML model already exists.

## Separation of responsibilities

- **Rules/domain engine:** authoritative legality and state transitions.
- **Agent runtime:** observes a read-only context and proposes actions.
- **Learning runtime:** consumes completed, attributable simulated experiences and proposes versioned policy updates.
- **Evaluation harness:** compares candidate policies with frozen baselines on identical held-out scenarios.
- **Persistence adapter:** stores experiences, policy versions, update records and rollback snapshots. Storage is outside the pure domain.

An agent must never directly mutate auction or match state. All proposed actions pass through the relevant authoritative validator.

## Training data provenance

Agent-policy experiences are explicitly marked `sourceKind: "simulated"` and carry:
- experiment, scenario and train/validation/holdout split;
- seed, competition ruleset and engine version;
- franchise and agent identifiers;
- policy version and selected action;
- action acceptance and reward metrics.

Real-world player evidence has a separate type and pipeline. Real match statistics may inform player-performance estimates, but must not be relabelled as simulated policy experience. Simulated match outcomes must never be written into real-world player-stat datasets.

Observation IDs must be idempotent in the eventual learning store. Replaying an observation must not apply the same update twice.

## Initial reward definition

The first franchise reward is an interpretable weighted score in basis points:

| Objective | Weight |
|---|---:|
| Squad quality | 25% |
| Role coverage | 20% |
| Budget efficiency | 15% |
| Player development | 10% |
| Season performance | 30% |

Every metric is normalised to 0–10,000 basis points. Any rule violation disqualifies the run from policy learning. The reward is a starting benchmark, not a final claim about the ideal objective; weights must be tested for incentives and revised through documented experiments.

Do not optimise trophy/win rate alone. Monitor squad legality, role balance, purse efficiency, player development, strategic diversity and robustness.

## Evaluation protocol

1. Freeze and version the baseline policy.
2. Partition scenario IDs and seeds into train, validation and holdout sets before training.
3. Never tune policy parameters against the holdout set.
4. Evaluate candidate and baseline on exactly the same holdout scenarios.
5. Report mean reward, paired delta, candidate wins, baseline wins and ties.
6. Retain policy/model version, ruleset, engine version, seeds and experiment metadata.
7. Promote a candidate only when predeclared metrics improve without increased rule violations or strategy collapse.

The initial evaluation utility requires identical scenario sets and rejects duplicates or missing scenarios.

## What is deliberately not implemented yet

- No reinforcement-learning algorithm.
- No neural network or LLM fine-tuning.
- No automatic policy update or persistence adapter.
- No complete auction event stream / headless multi-franchise simulation harness.
- No validated match/season simulator.
- No claim that the existing prototype's heuristic bidders are already learning.

The current auction implementation is a prototype baseline, not yet the final authoritative auction kernel. Build the kernel and complete repeatable simulation loop before training policies.

## Next milestones

1. Complete the authoritative headless auction kernel and event replay.
2. Implement independent franchise-agent interfaces and decision traces.
3. Run multi-seed auctions and persist simulated experience records.
4. Add a transparent Bayesian/contextual-bandit update with idempotent observations.
5. Compare candidate policies with frozen baselines on held-out seeds.
6. Only investigate reinforcement learning after a validated match/season simulator exists.
