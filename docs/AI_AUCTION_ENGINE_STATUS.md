# AI-driven auction engine: status tracker

**Last updated:** 8 December 2026  
**Tracking source:** This tracker reflects the implementation branches and CI evidence available today.  
**Programme plan:** [Implementation plan](./AI_AUCTION_ENGINE_PLAN.md) · [Component status](./engine/STATUS.md)  
**Current product mode:** Internal, non-commercial development.

## Overall status

<badge>First engine slices implemented; roadmap remains in progress</badge>

The engine-first architecture is integrated on `main` through PR #44. The repository contains season-aware player data, a headless auction kernel, deterministic valuation/bidding, a playable auction lifecycle, franchise culture/governance/staff/team dynamics/player development, public-event-only rival intelligence, season-aware venue context, cricket delivery accounting and learning/evaluation contracts. This remains an implemented simulation baseline, not a fully calibrated multi-season cricket simulator or trained agent system.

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
| Franchise context/coaching | Partial | PR #37–#43: culture, governance, staff, relationships, player development, public rival reports and a 2026 venue/pitch-context scaffold. Historical venue calibration and evidence-backed coaching profiles remain future work |
| Multi-season match simulation | Not started | Must be calibrated and evaluated before RL |
| UI integration with live auction kernel | Implemented baseline | PR #36: live auction room, explicit bidding controls, rival decisions, save/restore and replay. Continue UX, accessibility and season-rule hardening based on validation |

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


## Validation checkpoint — 8 December 2026

PR #48 adds two official rain-affected scorecard regressions and season-specific trade attribution. The 2023→2024 movements are Hardik Pandya GT→MI and Cameron Green MI→RCB; the reconciliation accepts the historical franchise-name alias Royal Challengers Bangalore / Royal Challengers Bengaluru while preserving Cricsheet's original team label. CI run #48056822727 passed all four jobs, including 9 Node tests, 27 Vitest files, 22 BDD scenarios/120 steps, 100% statement/branch/function/line coverage, Playwright, Selenium, Windows smoke, typecheck, build and zero dependency vulnerabilities. PR #48 is still open and not merged.

The engine remains an implemented deterministic auction baseline with partial cricket rules and no trained ML. The immediate programme focus is finish Gate 0 data/compatibility integration, manually resolve the 259 auction-register identities, then harden verified season-specific auction rules. Calibrated match/season simulation and policy training remain later milestones.
