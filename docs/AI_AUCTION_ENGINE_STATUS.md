# AI-driven auction engine: status tracker

**Last updated:** 6 December 2026  
**Tracking source:** This tracker reflects the implementation branches and CI evidence available today.  
**Programme plan:** [Implementation plan](./AI_AUCTION_ENGINE_PLAN.md) · [Component status](./engine/STATUS.md)  
**Current product mode:** Internal, non-commercial development.

## Overall status

<badge>First engine slices implemented; roadmap remains in progress</badge>

The engine-first architecture is no longer only a proposal. The repository now contains a season-aware player-data foundation, a headless auction kernel, deterministic valuation/bidding, cricket delivery accounting, and learning/evaluation contracts. These are separate unmerged PRs, so the stack is not yet integrated on main.

## Progress summary

| Workstream | Status | Evidence / limitation |
|---|---|---|
| Repository and domain audit | Done for current prototype scope | PR #23/#25/#28 foundations reviewed; further audits remain as systems expand |
| Season-aware player data | Implemented baseline | PR #28; 3,354 player-season records across 19 seasons; known 2026 reconciliation warnings remain |
| Official auction register | Implemented importer; identity reconciliation incomplete | PR #35; official 2027 register has 282 entries, 23 unique exact matches and 259 manual-review records |
| Headless auction kernel | Implemented first slice | PR #33; immutable versioned transitions, eligibility, purse/roster limits, event log and replay; not full official auction procedure |
| Player valuation | Implemented deterministic baseline | PR #34; recency, confidence and role-aware features; no auction-price backtest or trained ML |
| Franchise bidding agents | Implemented deterministic heuristic baseline | PR #34; strategy profiles and multi-agent auction runner; no private-franchise intelligence or learning |
| Cricket rules | Partial foundation | PR #31; IPL 2026 ruleset and adjudicated-delivery accounting only, not a complete match engine |
| Learning contracts/reward/evaluation | Foundation implemented | PR #32; no training algorithm, persistent experience store or automatic policy updates |
| Franchise context/coaching | Not started | Requires neutral, evidence-labelled archetypes and venue data |
| Multi-season match simulation | Not started | Must be calibrated and evaluated before RL |
| UI integration with live auction kernel | Not started | Existing career UI is pre-auction; live auction room remains a later vertical slice |

## Current implementation stack

1. **Career/persistence:** PR #23 foundation and PR #25 career setup UI.
2. **Season/player data:** PR #28.
3. **Authoritative auction kernel:** PR #33.
4. **Valuation and deterministic bidding:** PR #34.
5. **Official 2027 auction register:** PR #35.
6. **Cricket delivery/rules foundation:** PR #31.
7. **Learning/evaluation contracts:** PR #32.

The primary auction dependency stack is #23 → #25 → #28 → #33 → #34 → #35. PR #31 and #32 are adjacent workstreams stacked on the season-aware branch; they are not substitutes for the main auction kernel.

## Evidence and data boundaries

- Cricsheet participation/statistics do not prove auction registration, retention or free-agent eligibility.
- The 2027 final auction list is an official eligibility source for that auction; it does not establish a winning bid or final squad.
- Unresolved player identities remain unresolved; do not guess or fuzzy-match them into canonical IDs.
- Simulated valuation and agent rewards remain separate from official player facts and real match statistics.
- Official crests, player photos and broadcast assets are not assumed licensed. Public/commercial distribution remains blocked pending rights review.

## Next gates

1. Complete review and merge the primary stack in dependency order, only with explicit user approval.
2. Complete manual review of the 259 unresolved 2027 identity records before joining official registration to historical performance.
3. Add auction-room UI against the authoritative kernel.
4. Extend season-specific auction rules (increments, retention/RTM, accelerated lots, timing, tie/withdrawal and fee-cap rules) only with authoritative evidence.
5. Build a validated match/season simulator before implementing any policy training.
6. Add experience persistence, idempotent observations, policy updates and held-out multi-seed evaluation only after the simulation harness is reliable.

## Status vocabulary

- **Not started:** no implementation exists.
- **Foundation:** contracts or first slice exist, but acceptance criteria remain incomplete.
- **Implemented baseline:** working deterministic implementation and automated tests exist; not necessarily production-complete.
- **Done:** all defined acceptance criteria, data/rights checks and integration gates are complete.
