# Engineering Quality Agents

**Status:** Agent profiles documented; application-specific agent execution and QA evidence remain to be established.

These are repository-scoped custom agent profiles for compatible GitHub Copilot agent environments. They provide role-specific instructions when selected; they are not three independently hosted background services. A compatible agent host, repository access and a development/test environment are still required to execute them.

## Agent catalogue

| Agent | Profile | Responsibility | Primary outputs |
|---|---|---|---|
| Code Review | .github/agents/code-review.agent.md | Independent diff review for correctness, architecture, security, maintainability and project rules | Severity-ranked findings with file/line references; residual risks |
| Automated Testing | .github/agents/automated-testing.agent.md | Add/run unit, integration, property-based and browser regression tests | Test changes, command results, reproducible failures and artifacts |
| Manual QA | .github/agents/manual-qa.agent.md | Exercise user journeys in a real browser, including keyboard, responsive, persistence and error behavior | Defect reports, screenshots, traces, console evidence and retest results |

## How they work together

1. The implementation author states scope, acceptance criteria and changed behavior.
2. Automated Testing adds or updates tests and runs the required local checks.
3. Manual QA validates the important user journeys against the running application and records evidence.
4. Code Review independently reviews the complete diff and test evidence.
5. The PR owner resolves findings and reruns impacted checks. Human approval remains the merge decision.

The agents should not approve/merge their own work, weaken tests to obtain green checks, or claim a check passed without command/CI evidence.

## Browser automation decision

The prototype uses Playwright with Chromium, a Vite webServer, screenshots, accessibility checks and trace-on-failure for the full UI journey. Selenium WebDriver is also installed and used for a deliberately narrow IndexedDB persistence smoke test. Playwright remains the default for UI regression; Selenium must not duplicate the same broad UI journey without an evidenced need.

## Safe test environment

- Local prototype: run from prototype/ with npm install and npm run dev.
- Playwright test server: http://127.0.0.1:4173, started by prototype/playwright.config.ts.
- Playwright: Chromium UI journey, accessibility and mobile viewport checks; Selenium: isolated Chromium IndexedDB save/load/list/delete smoke.
- Browser: Chromium currently configured; expand to Firefox/WebKit after stable baseline and runtime review.
- Data: fictional fixtures and isolated browser contexts only.
- Persistence: explicitly test IndexedDB save/reload and clean-state setup.
- Evidence: retain Playwright trace and screenshots on failure; CI retains prototype/test-results/ for seven days.
- Production: no agent may run destructive or state-changing tests against production.

## Execution checklist

- [x] Define code review agent profile.
- [x] Define automated testing agent profile.
- [x] Define manual browser QA agent profile.
- [x] Reuse existing Playwright configuration and Chromium CI job.
- [ ] Validate the profiles in the user's chosen compatible agent host.
- [ ] Run the current test suite and record a clean baseline on this branch.
- [ ] Expand meaningful browser journeys as application features are delivered.
- [ ] Expand to Firefox/WebKit only when the browser matrix and CI runtime are justified.

## Status semantics

A profile being present in the repository means its instructions are available to a compatible agent host. It does not mean an agent has been started, a browser session has been run, or the application has passed tests. Record those execution results separately in PR/CI evidence.
