# Component 03 — Franchise agents and bidding intelligence

**Implementation status:** Deterministic heuristic baseline implemented in PR #34; learning is not implemented.  
**Priority:** P1 — depends on kernel, player estimates and franchise context  
**Primary language:** TypeScript.

## 1. Purpose

Represent each franchise as an independent decision-making agent. Agents observe the legal auction context, evaluate their own squad and strategy, model rival behaviour and propose actions. The kernel remains the only authority that accepts bids or changes auction state.

## 2. Responsibilities

- Maintain franchise-specific strategy configuration.
- Evaluate players in context of squad composition, role gaps and conditions.
- Plan for current and future squad slots within purse and eligibility constraints.
- Decide whether to nominate, bid, hold or stop bidding.
- Estimate rival demand from observable auction behaviour.
- Explain each decision with the strongest contributing factors.
- Expose policy version and decision trace for replay/debugging.

## 3. Non-responsibilities

- Bypassing legal validation or changing purse/squad state.
- Editing sourced player facts.
- Using hidden future player performance.
- Sharing one universal bid multiplier across all franchises.
- Claiming knowledge of real franchise private strategies.

## 4. Agent boundary

```ts
interface FranchiseAgent {
  readonly franchiseId: string;
  decide(context: AgentDecisionContext): AgentAction;
  observe(event: PublicAuctionEvent): void;
}

type AgentAction =
  | { type: "nominate"; playerId: string; rationale: string[] }
  | { type: "bid"; playerId: string; amountLakhs: number; rationale: string[] }
  | { type: "pass"; rationale: string[] };
```

Decision context should be a read-only snapshot containing current legal state, the agent's own squad/purse, public auction history, eligible remaining players, player estimates and the agent's own profile. Do not expose other agents' private memory or hidden policy parameters.

## 5. Decision pipeline

1. **Feasibility:** eliminate players/actions that violate eligibility, squad or purse constraints.
2. **Squad planning:** calculate role coverage, backups, overseas balance and remaining roster needs.
3. **Player fit:** combine global player evidence with philosophy, home-condition fit and marginal squad value.
4. **Opportunity cost:** compare the target with alternative players, remaining lots, purse and slots.
5. **Opponent model:** estimate which rivals may compete based only on observable behaviour and public squad/purse state.
6. **Bid policy:** select a bid/pass action under risk and budget policy.
7. **Kernel validation:** submit the proposed command; rejection is handled without mutation.
8. **Explanation:** record concise reason codes and feature contributions.

## 6. Strategy dimensions

Profiles should be editable and versioned. Potential dimensions include:
- risk tolerance and bid aggression;
- preference for proven performance versus development upside;
- batting/bowling role priorities;
- pace/spin balance and phase coverage;
- all-rounder and role-flexibility preference;
- domestic/overseas recruitment strategy within rules;
- reserve purse for later lots;
- willingness to compete in bidding wars;
- development horizon (win-now versus rebuild).

These are simulation parameters, not factual claims about real franchises unless supported by cited evidence. Provide neutral archetypes and let users customise them.

## 7. Opponent modelling

Start with simple, transparent beliefs:
- role demand inferred from visible squad gaps;
- budget capacity from public remaining purse and slots;
- revealed willingness-to-pay from bids and withdrawals;
- observed tendency to pursue particular player profiles.

Represent beliefs with uncertainty and update them only after public events. The agent should never inspect another team's private policy state. Avoid deterministic "mind reading"; rival models estimate probabilities.

## 8. Implementation plan

1. Define agent interface, action schema and read-only decision context.
2. Implement a deterministic baseline agent with hard feasibility checks.
3. Implement squad-needs and role-coverage planner.
4. Add profile-driven player-fit and bid policy.
5. Add opponent beliefs from public event history.
6. Add decision traces and replay tooling.
7. Compare all agents against baseline policies across identical seeded auctions.

## 9. Test strategy

- Agent cannot return an invalid amount without kernel rejection.
- Same agent/profile/context/seed returns same action.
- Two distinct profiles produce explainably different decisions in designed scenarios.
- Agents cannot read rival private memory.
- Squad needs decline when role is filled and increase when a slot/role is missing.
- Purse reserve and alternative-player opportunity costs influence bids.
- Opponent belief updates use only public observations.
- No future statistics leak into the decision context.

## 10. Exit criteria

At least ten independently configured agents can participate in a complete headless auction; decisions differ for strategic reasons rather than only random noise; each decision is explainable; no agent can bypass the kernel; multi-seed benchmark results are reproducible.


## Current implementation evidence (6 December 2026)

PR #34 provides independent franchise strategy configurations, role-need/risk/aggression/purse-reserve calculations, public-state rival-demand heuristics and a deterministic ten-franchise auction runner. Agents propose kernel commands and cannot mutate auction state directly. PR #42 adds uncertainty-aware opponent reports reconstructed from accepted public bids and passes; those reports do not inspect private strategy profiles and do not automatically train or alter rival policies. This remains a deterministic rules/statistics baseline, not trained ML or a model of private IPL franchise intent.