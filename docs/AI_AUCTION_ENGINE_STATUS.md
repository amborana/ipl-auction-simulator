# AI-driven auction engine: status tracker

**Last updated:** 6 December 2026  
**Tracking source:** This file is the current snapshot. Update it in the same change as meaningful implementation work.\n**GitHub tracking:** [Implementation issue #29](https://github.com/amborana/ipl-auction-simulator/issues/29) · [Roadmap PR #30](https://github.com/amborana/ipl-auction-simulator/pull/30) · [Preceding player-pool PR #28](https://github.com/amborana/ipl-auction-simulator/pull/28)  
**Detailed design:** [AI auction engine implementation plan](./AI_AUCTION_ENGINE_PLAN.md) · [Component design index](./engine/README.md) · [Component status tracker](./engine/STATUS.md)

## Overall status

<badge>Planning / architecture baseline</badge>

The engine-first direction is agreed. This is a roadmap and tracker commit, not an implementation of the AI engine. PR #28 remains a separate open draft covering season-aware player pools and the current setup/player-discovery experience; it has not been merged.

### Progress summary

| Workstream | Status | Notes |
|---|---|---|
| Existing app/repo audit | Partial | Current auction and pre-auction models are separate; current rival bid logic is base-price multiplier based |
| IPL rules research | Partial | 2025–27 public regulations and 2026 playing conditions documented; not every private BCCI/franchise circular is publicly available |
| Engine architecture | Planned | Target boundaries and phased design documented |
| Headless auction kernel | Not started | Current auction implementation is not yet a rules-complete event-driven engine |
| Official auction data import | Not started | 2027 PDF/register is a source candidate; structured importer and identity audit are still needed |
| Player valuation | Not started | Existing estimate is rudimentary and does not provide confidence or franchise-specific value |
| Franchise agents | Not started | No independent franchise brains or persistent strategic profiles yet |
| Learning system | Not started | No Bayesian, contextual-bandit or RL learning currently implemented |
| Season/match simulation | Not started | Must be designed and calibrated before RL |
| UI integration | Deferred | Existing UI remains a prototype shell; no new auction-room build until engine gates pass |

## Phase tracker

Status vocabulary:
- **Not started:** no implementation exists.
- **In progress:** implementation is underway but acceptance criteria are incomplete.
- **Blocked:** a dependency or unavailable authoritative data prevents progress.
- **Partial:** some groundwork exists, but the phase is not complete.
- **Done:** acceptance criteria and automated tests pass.

| Phase | Deliverable | Status | Exit gate |
|---|---|---|---|
| 0 | Audit current models, contracts and migration plan | Partial | Domain contracts and compatibility plan reviewed |
| 1 | Headless auction kernel, rules validation, seeded replay | Not started | Node-only full auction + invariant/property tests |
| 2 | Official player register import and provenance | Not started | Audited player pool with identity/coverage report |
| 3 | Role-aware valuation, uncertainty and explanation | Not started | Back-test and calibration report |
| 4 | Ten independent franchise agents and opponent model | Not started | Distinct strategies; all actions rule-validated |
| 5 | Auction/season simulation harness | Not started | Reproducible multi-seed reports and baseline metrics |
| 6 | Bayesian + contextual-bandit learning | Not started | Beats frozen baselines on held-out scenarios |
| 7 | Optional XGBoost/RL experiments | Not started | Model card, benchmark, rollback and reproducibility |
| 8 | Auction UI built on engine APIs | Deferred | End-to-end tests prove engine owns authoritative state |

## Current verified code baseline

Based on repository inspection recorded for this plan:

- `prototype/src/auction.ts` currently has a minimal player model and bidder profile. Rival maximum bids are derived from base price and a valuation multiplier with small variance; the model does not yet enforce the full overseas/squad rules.
- `prototype/src/player-data.ts` currently estimates value using a simple runs/wickets formula, clamps the result, and uses a generic fallback when stats are missing. This is not a reliable market valuation.
- `prototype/src/pre-auction.ts` models pre-auction negotiation separately from the live auction types.
- Cricsheet import produces performance aggregates, not nationality, capped status, auction registration, official reserve price or marquee status.
- The 2026 player pool is bundled; other season pools depend on imported data. A 2027 purse helper does not mean a 2027 player pool/auction is supported.
- Vitest and fast-check are already listed in the prototype development dependencies. No new ML package is required for Phase 1.

Re-check these statements against the branch before using this tracker as a release checklist.

## Immediate next tasks (Phase 0 → Phase 1)

| ID | Task | Priority | Status |
|---|---|---|---|
| ENG-001 | Audit current auction, player, pre-auction and save-state types; write migration notes | P0 | In progress |
| ENG-002 | Define season + auction-format rules contract with source/status metadata | P0 | Not started |
| ENG-003 | Define immutable auction state, domain events and seeded RNG interface | P0 | Not started |
| ENG-004 | Implement purse manager and central bid validator | P0 | Not started |
| ENG-005 | Implement squad and overseas eligibility validators | P0 | Not started |
| ENG-006 | Implement deterministic headless auction runner and replay | P0 | Not started |
| ENG-007 | Add property tests for purse, squad, overseas and auction-state invariants | P0 | Not started |
| ENG-008 | Document first supported ruleset and unsupported clauses | P0 | Not started |

## Decisions recorded

| Decision | Current choice | Revisit when |
|---|---|---|
| Core runtime | Custom TypeScript engine | Profiling demonstrates a need for another runtime |
| Initial learning | Bayesian updates + contextual bandits | After sufficient observations and evaluation harness |
| Deep learning | No dependency in Phase 1 | Curated dataset and held-out benchmark justify it |
| RL | Deferred | A validated season/match simulator exists |
| LLMs | Not used for bidding or rule decisions | Optional narrative/scouting assistant only, with no authority over state |
| Franchise identity | Configurable archetypes with evidence labels | Reliable public evidence supports more specific profiles |
| Learning memory | Per-career, versioned and resettable | Persistence architecture evolves |

## Blockers and risks

1. **Official rules coverage:** public IPL regulations and playing conditions are not necessarily the complete franchise auction manual. Any unverified clause must be marked provisional or unsupported.
2. **Player identity matching:** auction-register names and Cricsheet identities may differ. Ambiguous matches require review; never silently merge.
3. **Data completeness:** nationality, capped status, registration, official reserve price and set metadata are not present in current Cricsheet aggregates.
4. **Simulation validity:** agents can exploit a weak match simulator. Do not train RL against it until calibration and held-out tests exist.
5. **Overfitting and convergence:** agents may learn the same exploit or strategy. Track diversity and compare against frozen baselines.
6. **Real franchise claims:** coaching/pitch identities must be sourced or clearly marked as editable simulation assumptions.

## Update policy

- Update this file whenever a phase changes status, an acceptance gate passes, a blocker is resolved or a key architecture decision changes.
- Use **Done** only when code is merged into the working branch and relevant tests pass; record the test command/result and commit SHA in the change log below.
- Keep planned work separate from completed work.
- Do not mark an algorithm "learning" merely because random parameters change.
- Never report a build/test as passing unless it was actually run.

## Change log

| Date | Change | Evidence |
|---|---|---|
| 2026-12-06 | Established engine-first multi-agent roadmap and initial status baseline | Documentation commit; implementation not yet started |
