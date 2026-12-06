# Automated Testing Strategy

**Status:** Active baseline for the TypeScript prototype  
**Applies to:** Domain engine, career workflows, browser UI, local persistence and future match simulation

## 1. Quality goals

1. Protect game-rule invariants: purse, roster, signing caps, legal state transitions and deterministic outcomes.
2. Test player-facing workflows end to end, not only isolated functions.
3. Make bugs reproducible through named seeds and retained browser traces.
4. Catch regressions before merge through required CI checks.
5. Test offline save/reload and migration behaviour as first-class product requirements.
6. Keep test fixtures fictional and deterministic.

## 2. Test pyramid and current automation

| Layer | Tool | Purpose | Current state |
|---|---|---|---|
| Static typing | TypeScript strict mode | Invalid states, unsafe access, contract drift | In CI |
| Domain unit tests | Vitest | Individual rules, transitions and edge cases | In CI |
| Property-based tests | fast-check | Generated inputs against invariants | In CI |
| Domain integration tests | Vitest | Career → offers → player decision → squad/purse | In CI |
| Browser end-to-end | Playwright / Chromium | Real user journeys and IndexedDB reload | In CI |
| Accessibility automation | axe-core + Playwright | WCAG serious/critical violations | In CI |
| Responsive smoke tests | Playwright | Narrow viewport overflow and usability | In CI |
| Production build | Vite | Production bundle and compile-time regressions | In CI |

Run locally from `prototype/`:

```sh
npm install
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

## 3. Domain unit tests

Every domain command should have tests for:
- Valid transition and returned state.
- Invalid transition and clear rejection.
- Boundary values: zero, minimum, maximum, one below and one above.
- Duplicate IDs, unknown IDs and stale references.
- Integer money and safe-integer overflow boundaries.
- Event-log sequence and correct event payload.
- Seed repeatability.
- Immutability: the input state must not be mutated.

For pre-auction recruitment, cover:
- Configured signing cap, including zero and non-five values.
- Roster limit and one-player-one-franchise ownership.
- Offer floor/ceiling, contract duration and purse reservations.
- Competing offers and deterministic player choice.
- Counteroffer limits, acceptance, rejection and withdrawal.
- Expiry boundary and release of reserved purse.
- Window cannot close while active offers remain.
- Custom player permission, one-time limit, age, role and attribute budget.
- Player is not added to a squad until a contract is accepted.

## 4. Property-based and invariant tests

Use fast-check to generate many valid and invalid input combinations. A passing example is evidence against a class of defects, not proof of correctness.

Core invariants:
- Purse never becomes negative.
- A player is sold/signed by at most one franchise.
- Sold price is at least base price and no greater than the winning maximum.
- Squad size never exceeds roster limit.
- Pre-auction signings never exceed the career-configured cap.
- Accepted salary plus active reservations never exceeds purse.
- Scores, overs, wickets, balls and legal-delivery counters remain in valid ranges.
- A deterministic seed and identical input produce identical output.

Increase generated runs in nightly or scheduled CI once runtime is measured. Preserve the seed and shrunk counterexample when a generated test fails.

## 5. Integration tests

Exercise real domain modules together, without mocking the rules engine:
- Career ruleset → franchise market → offer submission → player decision → roster and purse update.
- Custom player creation → player market → negotiation → accepted or rejected outcome.
- Multiple rival offers → one player decision → all losing offers settled consistently.
- Career snapshot → IndexedDB save → reload → identical pending offers, event history and budget.
- Signing window closure → correct main-auction hand-off summary.

Use mocks only at external boundaries (clock, browser storage, network, analytics). Do not mock a domain rule to make an integration test pass.

## 6. Browser end-to-end tests

Playwright should verify high-value user journeys:
1. Create career with a non-default signing cap.
2. Select a franchise and configure the ruleset.
3. Create a custom player and enforce attribute budget.
4. Submit, inspect, withdraw and resolve offers/counters.
5. Advance negotiation rounds and expire offers.
6. Close the signing window only after unresolved offers are cleared.
7. Reload the page and recover the career from IndexedDB.
8. Complete critical journeys at desktop and narrow mobile widths.

Keep selectors user-facing (`getByRole`, `getByLabel`, visible text). Avoid brittle CSS selectors and arbitrary sleeps; wait for meaningful UI states.

On failure, retain Playwright trace and screenshots as CI artifacts. Run Chromium on every pull request; add Firefox and WebKit once the first browser journey is stable.

## 7. Accessibility and usability

Automated axe checks are a baseline, not a substitute for human review. Also test:
- Keyboard-only navigation and visible focus.
- Logical heading order and form labels.
- Error messages announced to assistive technology.
- Colour contrast and non-colour status cues.
- 200% zoom and small-screen layout.
- Reduced motion and touch target sizing.

## 8. Persistence, migration and recovery

Before production:
- Test IndexedDB save/load/list/delete in a real browser.
- Test interrupted writes and transaction errors.
- Test schema-version migrations from every supported previous version.
- Test malformed, partial and unknown-version saves; never silently corrupt or overwrite them.
- Test export/import and backup recovery.
- Test browser storage quota exhaustion and private browsing limitations.
- Verify that a saved mid-negotiation or mid-over state resumes at the exact same state.

A save schema change must include a migration and migration tests in the same pull request.

## 9. Simulation and match-engine testing

For the future ball-by-ball engine:
- Deterministic golden scenarios for fixed seed, teams, pitch and tactics.
- State-machine tests for every legal/illegal delivery transition.
- Property tests for legal balls, overs, wickets, extras, strike rotation and chase termination.
- Statistical calibration suites over large seed batches; compare distributions to declared target ranges rather than asserting a single outcome.
- Manual ball-by-ball and “Proceed with Plan” must use the same delivery resolver.
- Plan mode must pause at every declared checkpoint and allow override/resume.
- Save/reload between deliveries and compare subsequent event streams byte-for-byte for a fixed seed.
- Test edge cases: wides, no-balls, free hits, run-outs, retired hurt, innings end, super overs and rain-revised targets as those rules enter scope.

Statistical tests should use confidence intervals and stable seed sets to avoid flaky thresholds.

## 10. Mandatory 100% feature Definition of Done

This standard applies to the current Phase 1 auction PR and every subsequent feature PR:

1. **BDD: 100% acceptance-criteria traceability.** Every acceptance criterion has one or more executable Gherkin Given/When/Then scenarios. Include success, rejection, boundary and recovery paths. No orphan criteria or scenarios.
2. **Selenium: 100% in-scope workflow coverage.** Every user-facing workflow and critical interaction is executed in a real browser. Critical tests may not be skipped or marked pending.
3. **Unit: 100% code coverage for in-scope critical domain modules.** Enforce statements, branches, functions and lines at 100%. Property-based and integration tests are still required; coverage percentage alone is not correctness.
4. Maintain a traceability map: acceptance criterion → Gherkin scenario → unit/property/integration tests → Selenium journey.
5. CI must fail closed on any missing mapping, skipped critical test, coverage shortfall, typecheck/build/a11y failure or dependency-audit threshold breach.

Coverage scope must be explicit and reviewed with each PR. New critical domain modules are added to the enforced coverage include list in the same change. Do not shrink the scope or remove assertions to make CI pass.

## 11. CI merge gates

Required on each pull request:
- Strict TypeScript typecheck.
- All deterministic unit and integration tests.
- Property-based invariant suite.
- Production build.
- Chromium Playwright journey.
- No serious/critical automated accessibility violations.

Before beta:
- Cross-browser and real-device checks.
- Coverage reporting and agreed thresholds.
- Mutation testing for critical domain rules.
- Performance budgets and long-session tests.
- Storage migration and recovery suite.
- Manual accessibility review and cricket-domain rule review.

The Phase 1 auction kernel and franchise-agent modules now use an enforced 100% statement, branch, function and line coverage gate. Extend that gate to each new critical domain module in the same PR.

## 12. Bug-report template

Every reproducible simulation bug should include:
- Build/commit SHA and ruleset version.
- Career/save schema version.
- Simulation seed and minimal input fixture.
- Steps or command sequence.
- Expected result and actual result.
- Event-log excerpt and browser trace where relevant.
- Whether reload/replay reproduces it.

Never include personal data or private save contents in public bug reports.
