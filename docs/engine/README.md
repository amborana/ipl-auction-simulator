# Engine component documentation

This directory contains component-level design contracts for the engine-first IPL franchise simulator.

## How to use these documents

- The [overall AI auction engine plan](../AI_AUCTION_ENGINE_PLAN.md) defines the programme architecture and delivery phases.
- Each component document defines responsibilities, boundaries, conceptual contracts, implementation sequence, test strategy and acceptance criteria.
- [Component status](./STATUS.md) is the live progress tracker. Update it in the same PR as implementation changes.
- [Auction rules and valuation research](../AUCTION_RULES_AND_VALUATION.md) records sourced IPL constraints and known evidence gaps.

## Component map

| Component | Document | Owns |
|---|---|---|
| Auction kernel | [01 — Auction kernel and rules](./01-auction-kernel.md) | State machine, rules, bid validation, purse, squad legality |
| Player data and valuation | [02 — Player data and valuation](./02-player-data-valuation.md) | Source ingestion, identity resolution, statistical features, value and uncertainty |
| Franchise agents | [03 — Franchise agents and bidding intelligence](./03-franchise-agents.md) | Agent decisions, squad planning, bidding policy, opponent modelling |
| Franchise context | [04 — Franchise identity and context](./04-franchise-context.md) | Philosophy, coaching archetypes, home venues, pitch conditions and team preferences |
| Learning and memory | [05 — Learning and strategic memory](./05-learning-memory.md) | Bayesian updates, contextual bandits, per-career memory and evaluation |
| Simulation | [06 — Auction and season simulation](./06-simulation-harness.md) | Seeded runs, event replay, match/season environment, benchmarks |

## Dependency direction

```text
Player data ──> Valuation ─────────────┐
                                       v
Franchise context ──> Franchise agents ──> Auction kernel
          ^                    ^                |
          |                    |                v
          └──── Learning <── Simulation <── Events / outcomes

UI and persistence adapters sit outside the core and call application use-cases.
```

The diagram is conceptual: the auction kernel remains authoritative and must not import agent, learning, UI or storage implementation details.

## Document lifecycle

1. Design documents are living specifications, not proof of implementation.
2. Keep conceptual interfaces aligned with actual code as it is introduced.
3. Record unresolved questions and assumptions explicitly.
4. Update the status tracker only with evidence (commit, tests, benchmark or data audit).
5. A component is **Done** only when its exit criteria are met; documentation completion alone does not complete an implementation phase.
6. Record breaking contract changes in an Architecture Decision Record (ADR) or in the overall plan's decision log.
