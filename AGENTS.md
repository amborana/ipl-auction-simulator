# Repository Instructions for Coding Agents and Contributors

## Product constraints
- This is a cricket franchise strategy/management game, not an unattended auto-simulator.
- Match play is tactical ball by ball. “Proceed with Plan” is an explicit opt-in and must pause at declared checkpoints.
- Pre-auction signing limits are configurable per career. Never hardcode a universal five-signing limit.
- For this internal, non-commercial prototype, use real IPL franchise and player identities where supported by reliable season-specific sources. Preserve historical names and provenance; do not invent missing fields. Do not assume permission to reproduce official logos, photographs, broadcast graphics or other branded artwork. Follow `docs/INTERNAL_USE_AND_RIGHTS.md`; external/public/commercial release is blocked on a documented rights review.
- The full core career loop must remain free and offline-capable; never add pay-to-win mechanics.

## Architecture
- Keep UI components thin: render state and dispatch application/domain commands.
- Keep game rules in pure TypeScript domain modules, independent of React, IndexedDB and network APIs.
- Use ports/adapters for persistence and external services.
- Prefer immutable state transitions, explicit dependencies and small cohesive modules.
- Apply SOLID pragmatically; avoid speculative abstractions, microservices and unnecessary inheritance.
- Use integer lakh units for money and safe integers for discrete game values.
- Never use `Math.random()` in domain logic. Inject or derive deterministic named RNG streams.
- Validate all external and persisted data at boundaries.

## Mandatory test Definition of Done (all feature PRs)

Every feature PR must meet all of these gates; this standard is cumulative and may not be waived to obtain a green build:
- 100% BDD traceability: every acceptance criterion maps to an executable Given/When/Then scenario, including negative and boundary behaviour.
- 100% Selenium workflow coverage: every in-scope user-facing workflow and critical interaction is exercised in a real browser. No skipped critical tests.
- 100% unit coverage for in-scope critical domain modules: statements, branches, functions and lines. Property and integration tests must cover invariants and cross-module contracts.
- CI fails on missing BDD scenarios, coverage below 100%, skipped Selenium tests, browser failures, type errors, build failures or accessibility regressions.
- Keep a traceability map from acceptance criterion to BDD scenario, unit/property test and Selenium journey.

## Required checks before proposing a change as complete

Run from `prototype/`:
1. `npm run typecheck`
2. `npm test`
3. `npm run build`
4. `npm run test:e2e` after `npx playwright install chromium`

Add tests in the same change as behaviour:
- Unit tests for domain rules and edge cases.
- Property-based tests for invariants.
- Integration tests for complete domain workflows.
- Playwright end-to-end tests for important user journeys and persistence.
- axe-core checks for serious/critical accessibility violations.

Never claim a test passed unless the command or CI result confirms it. Preserve reproducible seeds and Playwright traces for failures. Do not weaken or delete tests merely to get a green build; fix the underlying defect or document a justified test change.

## TypeScript and UI
- Strict TypeScript; no `any` without a documented boundary reason.
- Use discriminated unions for state machines and explicit return types on domain APIs.
- Keep money integer/decimal-safe; validate IDs, bounds and references.
- UI must be keyboard accessible, responsive and provide visible focus and actionable errors.
- Avoid hardcoded business rules in components; use career rulesets and domain APIs.

## Pull requests
- Keep PRs focused and vertical.
- Include intent, scope, non-goals, test evidence, migration impact and screenshots where UI changes.
- Update README, status, architecture and test documentation when behaviour or delivery status changes.
- Do not mark work Done while acceptance criteria, CI or review remain outstanding.
