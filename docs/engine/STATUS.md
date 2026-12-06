# Engine component status tracker

**Last updated:** 6 December 2026  
**Programme plan:** [AI auction engine plan](../AI_AUCTION_ENGINE_PLAN.md)  
**Overall status:** Architecture documented; implementation not started.

## Status definitions

- **Not started:** no implementation exists.
- **In progress:** code is underway; exit criteria are incomplete.
- **Blocked:** an external dependency or authoritative data gap prevents progress.
- **Partial:** some groundwork exists but the component is not complete.
- **Done:** component acceptance criteria and relevant tests/evaluation pass.

Documentation being written does not mean the corresponding software component is implemented.

## Component dashboard

| ID | Component | Status | Dependencies | Current next step |
|---|---|---|---|---|
| ENG-01 | Auction kernel and rules | Not started | None | Audit existing auction types; define ruleset and event contracts |
| ENG-02 | Player data and valuation | Partial groundwork | Official register, player identity mapping | Design official-register import and identity audit |
| ENG-03 | Franchise agents and bidding | Not started | ENG-01, ENG-02, ENG-04 | Define agent context/action interface |
| ENG-04 | Franchise identity and context | Not started | Profile schema and venue evidence | Define neutral editable archetypes |
| ENG-05 | Learning and strategic memory | Not started | ENG-03, ENG-06 | Define event observation and versioned memory contracts |
| ENG-06 | Auction and season simulation | Partial groundwork | ENG-01, ENG-03 | Build seeded headless auction runner after kernel slice |

"Partial groundwork" refers to existing data and research only; it does not imply the new component has been implemented.

## Quality engineering agents\n\n| ID | Agent | Status | Evidence / next step |\n|---|---|---|---|\n| QLT-01 | Code Review | Profile defined | Validate in compatible Copilot agent host; use on every implementation PR |\n| QLT-02 | Automated Testing | Profile defined; Playwright/Vitest CI already configured | Run a clean baseline and expand tests with each feature |\n| QLT-03 | Manual QA | Profile defined; browser harness configured | Execute user journeys in isolated Chromium context and attach trace/screenshots |\n\nAgent profile files live in .github/agents/; see [Engineering Quality Agents](../QUALITY_AGENTS.md). Profiles are instructions, not proof that an agent has run or that tests passed. The repository uses Playwright rather than Selenium because Playwright is already the configured browser harness.\n\n## Detailed task tracker

| Task | Component | Priority | Status | Acceptance evidence |
|---|---|---:|---|---|
| Audit current auction/player/pre-auction types | ENG-01 | P0 | In progress | Migration notes and source paths |
| Define season + format rules contract | ENG-01 | P0 | Not started | Ruleset schema with provenance and validation |
| Define auction state/events/versioning | ENG-01 | P0 | Not started | Typed contracts and transition tests |
| Implement purse and bid validator | ENG-01 | P0 | Not started | Boundary and property tests |
| Implement squad/overseas validator | ENG-01 | P0 | Not started | Rule boundary tests by season/context |
| Implement auction lifecycle and replay | ENG-01 | P0 | Not started | Deterministic replay test |
| Import official auction register | ENG-02 | P0 | Not started | Row counts, source metadata and audit report |
| Resolve player identities across sources | ENG-02 | P0 | Not started | Match/ambiguous/unmatched report |
| Implement role-aware feature pipeline | ENG-02 | P1 | Not started | Fixtures and feature-version metadata |
| Implement value estimate and uncertainty | ENG-02 | P1 | Not started | Back-test and calibration report |
| Define agent interface and baseline policy | ENG-03 | P1 | Not started | Contract tests |
| Implement squad planner and fit model | ENG-03 | P1 | Not started | Scenario tests |
| Implement opponent belief model | ENG-03 | P2 | Not started | Public-observation-only tests |
| Define franchise and coaching profiles | ENG-04 | P1 | Not started | Profile schema and defaults |
| Add venue/pitch condition distributions | ENG-04 | P1 | Not started | Source/uncertainty validation |
| Implement Bayesian player updates | ENG-05 | P2 | Not started | Synthetic-data update tests |
| Implement contextual bandit policy | ENG-05 | P2 | Not started | Held-out benchmark vs frozen policy |
| Persist and migrate career memory | ENG-05 | P2 | Not started | Save/reload and migration tests |
| Build seeded auction runner | ENG-06 | P1 | Not started | Same-seed replay |
| Build multi-seed benchmark reports | ENG-06 | P1 | Not started | Reproducible report artifact |
| Design match/season simulator | ENG-06 | P2 | Not started | Assumptions and calibration plan |
| Evaluate optional XGBoost/RL | Cross-cutting | P3 | Deferred | Evidence that simpler models are insufficient |

## Milestone gates

### Gate A — trustworthy auction kernel
- [ ] Ruleset schema and provenance implemented.
- [ ] Bid/purse/squad/overseas validation passes.
- [ ] Full headless auction works without React.
- [ ] Event replay is deterministic.

### Gate B — trustworthy player intelligence
- [ ] Official player registration data is sourced and audited.
- [ ] Player identity match coverage is reported.
- [ ] Valuation is role-aware and uncertainty-aware.
- [ ] No unsupported field is fabricated.

### Gate C — distinct franchise agents
- [ ] Ten agents have independently configurable profiles.
- [ ] Agents make different explainable choices in test scenarios.
- [ ] Rival models use public information only.
- [ ] Kernel rejects all illegal proposals.

### Gate D — adaptive learning
- [ ] Real and simulated observations are isolated.
- [ ] Bayesian and bandit updates are reproducible and versioned.
- [ ] Learned policies beat frozen baselines on held-out scenarios.
- [ ] Reset/freeze/rollback is supported.

### Gate E — UI readiness
- [ ] Engine APIs are stable and documented.
- [ ] UI does not duplicate rules or bidding logic.
- [ ] End-to-end tests cover nomination, bid, sale, unsold and invalid action.
- [ ] Accessibility and responsive UI work can proceed on top of stable snapshots.

## Current known blockers and risks

1. Official auction-register records need structured import and QA; current Cricsheet aggregates do not provide all auction registration fields.
2. Identity matching between auction PDFs and ball-by-ball datasets may be ambiguous.
3. Public IPL regulations/playing conditions may not expose every franchise auction procedure; unverified rules must remain provisional.
4. Venue and coaching profiles for real franchises need evidence or must be labelled simulation archetypes.
5. Reinforcement learning is blocked until a match/season simulator has defensible calibration and held-out testing.
6. Learning may converge on simulator exploits; diversity and frozen baselines are required.

## Change log

| Date | Change | Evidence |
|---|---|---|
| 2026-12-06 | Initial component-level status baseline | Documentation only; no component implementation claimed |\n| 2026-12-06 | Added code review, automated testing and manual QA agent profiles; linked existing Playwright/Chromium CI | Profile definitions and QA workflow documentation; no test execution claimed |

## Update protocol

For each implementation PR:
1. Update the component's own design document if its contract or plan changes.
2. Update the task row and component status here.
3. Add commit/test/benchmark evidence to the PR description or change log.
4. Mark Done only after its exit criteria pass.
5. Record any new dependency, blocker or architecture change.
6. Keep planned and implemented work visibly separate.
