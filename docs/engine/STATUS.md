# Engine component status tracker

**Last updated:** 8 December 2026  
**Programme plan:** [AI auction engine plan](../AI_AUCTION_ENGINE_PLAN.md)  
**Overall status:** Multiple first implementation slices exist; the complete multi-season engine remains in progress.

## Status definitions

- **Not started:** no implementation exists.
- **Foundation:** contracts or an initial slice exist; key acceptance criteria remain.
- **Implemented baseline:** working implementation and automated tests exist; not necessarily production-complete.
- **Blocked:** an external dependency or authoritative data gap prevents progress.
- **Done:** component acceptance criteria and relevant tests/evaluation pass.

Documentation being written does not mean the corresponding software component is implemented.

## Component dashboard

| ID | Component | Status | Evidence / next step |
|---|---|---|---|
| ENG-01 | Auction kernel and rules | Implemented baseline | PR #33: versioned transitions, fail-closed eligibility, purse/squad constraints and replay. Extend official increment bands, retention/RTM, timing, ties and withdrawals from verified rules |
| ENG-02 | Player data and valuation | Implemented baseline; identity review incomplete | PR #28/#34/#35: season stats, confidence-aware simulated valuation and official 2027 register importer. Manually reconcile 259 unresolved identities |
| ENG-03 | Franchise agents and bidding | Deterministic baseline + public opponent reports | PR #34: independent strategy profiles and kernel-validated bids; PR #42 adds public-event-only opponent tendencies and confidence ranges. Private rival strategy remains inaccessible |
| ENG-04 | Franchise identity and context | Partial: 2026 venue registry + neutral pitch prior scaffold | PR #43 merged: official schedule-backed venue identities, explicit city-only ambiguity and deterministic seeded samples. Historical venue priors and evidence-backed coaching context remain future work |
| ENG-05 | Learning and strategic memory | Foundation; no policy training | PR #32: simulated experience contracts, reward and paired holdout evaluation. PR #42's descriptive public reports are not a training loop. Add idempotent experience persistence and a real update algorithm only after simulation baselines are trustworthy |
| ENG-06 | Auction and season simulation | Implemented auction-level baseline; match/season not started | PR #34: deterministic ten-franchise auction orchestration. Build and calibrate a match/season simulator before RL |

## Quality engineering agents

| ID | Agent | Status | Evidence / next step |
|---|---|---|---|
| QLT-01 | Code Review | Profile defined | Validate in compatible agent host; use focused review passes on implementation PRs |
| QLT-02 | Automated Testing | CI configured | Typecheck, Vitest, Playwright, Selenium, Cricsheet audit and dependency audit are run in GitHub Actions |
| QLT-03 | Manual QA | Profile defined | Execute manual journeys on supported desktop/mobile browsers and retain evidence |

Agent profile files live in .github/agents/. Profiles are instructions, not proof that autonomous agents ran. Reviews in this project have been focused review passes, not independent autonomous-agent executions.

## Cross-cutting gates

- Preserve the distinction between official facts, sourced historical statistics, simulated valuations and simulated policy rewards.
- Do not infer auction eligibility from Cricsheet participant records.
- Keep unresolved official-register identities visible until human review.
- Keep rights/provenance and asset licensing as release gates.
- Never merge a stacked PR before its parent; never merge without explicit user approval.


## Latest repository maintenance

- PR #44 merged on 2026-12-08; transitive `glob` and `minimatch` overrides remove the moderate advisories. PR CI run #437 reported zero vulnerabilities.
- The full PR validation also passed 260 unit/integration tests, 22 BDD scenarios/120 steps, 100% coverage, Selenium, browser E2E, Windows smoke, typecheck and build.
- Next: broaden source-backed scorecard/data validation; harden auction-rule fidelity; career-save compatibility is validated in PR #46 and pending merge; then build calibrated match/season simulation. Do not start policy training before the simulation/evaluation gates.


## Career-save compatibility validation (2026-12-08)

Issue #45 tracks the next compatibility slice on branch `test/career-save-compatibility`. The implementation adds stricter save-envelope timestamp/schema validation, schema 3 → 4 and future-version preservation tests, IndexedDB v1 → v2 data-preservation coverage, a real browser startup recovery journey, BDD traceability and documentation correction. PR #46 has passed its complete CI workflow and is ready for review, but remains unmerged pending explicit user approval. Database version 2 adds the auction object store while preserving career records. **Validation evidence (2026-12-08, GitHub Actions run #463):** 275/275 unit/integration tests; 24/24 BDD scenarios and 129/129 steps; 100% statements, branches, functions and lines for configured critical modules; Playwright E2E 5/5; all four Selenium browser journeys passed; Windows setup smoke; typecheck; production build; dependency audit reported 0 vulnerabilities.
