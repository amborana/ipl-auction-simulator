# Mandatory BDD, Selenium and unit-test Definition of Done

This policy applies to Phase 1 and every subsequent feature PR.

## 100% BDD

- Every acceptance criterion has at least one executable Gherkin scenario.
- Scenarios use Given/When/Then and include successful, rejected, boundary and recovery paths where relevant.
- Every scenario is tagged with a stable `@AC-...` acceptance-criterion identifier.
- A traceability map links each criterion to BDD, unit/property/integration tests and Selenium browser journeys.
- CI rejects scenarios without criterion tags and criteria without scenarios.

## 100% Selenium

- Every in-scope user-facing workflow and critical interaction is exercised in a real browser through Selenium WebDriver.
- Cover successful journeys, validation errors, limits, keyboard-operable controls, persistence/reload and recovery.
- No critical test may be skipped, pending or conditionally disabled in CI.
- Test IDs are linked back to the same acceptance-criterion IDs used by BDD.

## 100% unit coverage

- Enforce 100% statements, branches, functions and lines for all in-scope critical domain modules.
- Unit tests cover valid transitions, invalid transitions, boundaries, integer overflow, immutability, determinism and event history.
- Property-based tests generate inputs for core invariants; integration tests exercise actual modules together.
- Coverage scope is explicit and expanded with every new critical module. Never shrink coverage scope or delete assertions to get green CI.

## Merge policy

A PR is not Done unless all three layers pass on the exact proposed head SHA, plus typecheck, build, browser E2E, accessibility and dependency audit. A passing CI job on an older commit does not count. No waiver is assumed. If a requirement cannot be tested, the implementation is not complete.
