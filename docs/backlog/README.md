# Backlog

The `issues/` folder contains detailed Markdown ticket definitions mirrored as GitHub Issues. GitHub Issues are the operational source of truth; the workbook is a planning snapshot refreshed during project reviews.

## Current starter backlog
- IPL-001 to IPL-010: repository foundation, app/backend skeleton, domain model, player data, local saves and auction vertical slice.
- IPL-011: validate target audience and product differentiation.
- IPL-012: review cricket rules and auction format with a domain expert.
- IPL-013: prove offline TypeScript simulation and career persistence.
- IPL-014: research player data, branding and content rights.
- IPL-015: prepare prototype content, UX and playtest package.

## Workflow
Use GitHub Projects with Backlog → Ready → In Progress → In Review → Done; Blocked is a separate status. Add fields for priority, milestone and area.

## Ticket standard
Every ticket must include context, user story, scope/non-goals, requirements, acceptance criteria, dependencies and test plan. Update the matching Markdown ticket if scope changes materially.


## IPL-016 — Free-to-play sustainability

Validate a sustainable funding and operating-cost model while keeping the complete core game free. [GitHub issue #16](https://github.com/amborana/ipl-auction-simulator/issues/16).


## Backlog synchronization checkpoint — 2026-12-08

The engine programme epic is [GitHub issue #29](https://github.com/amborana/ipl-auction-simulator/issues/29). Its Gate 0 checklist and current implementation/next-work summary were refreshed after PR #44. The PR register and project status documents now record PRs #43 and #44 as merged.

**Remaining near-term backlog items**
- Broaden official-scorecard regression coverage across additional seasons, rain-shortened matches and player-transfer edge cases.
- Complete career-save migration/compatibility review across supported schema versions.
- Manually reconcile the 259 unresolved identities in the official IPL 2027 register; never guess or fuzzy-match.
- Harden auction behavior against verified season-specific rules, keeping unsupported rules explicitly labelled as simulation assumptions.
- Design and implement a calibrated deterministic match/season simulator before any trainable-policy work.

GitHub Issues remain the operational backlog. A merged PR does not automatically mean every older issue's acceptance checklist is complete: each linked story must be reconciled against its own acceptance criteria and CI evidence before it is closed. For every future feature PR, update the linked story/epic, project status, engine status and PR register in the same delivery cycle; do not mark a story Done solely because code was merged.


## Backlog synchronization checkpoint — 2026-12-08 (PR #48)

PR #48's rain-shortened/no-result scorecard and pre-season transfer validation slice has passed its complete PR CI run [#48056822727](https://github.com/amborana/ipl-auction-simulator/actions/runs/48056822727) and remains open/unmerged. The two rain fixtures are IPL 2018 RR–DD (DLS-shortened) and IPL 2019 RCB–RR (abandoned/no-result). Trade checks preserve 2023 and 2024 season records separately for Hardik Pandya (GT→MI) and Cameron Green (MI→RCB), with explicit Bangalore/Bengaluru franchise alias handling. The passing run includes 9 Node tests, 27 Vitest files, 22 BDD scenarios/120 steps, 100% coverage, Selenium, Playwright, Windows smoke, typecheck/build and zero dependency vulnerabilities.

**Updated near-term sequence**
- Finish PR #48 review/merge and reconcile Issue #47 acceptance criteria.
- Reconcile PR #46 migration work and ensure its integration state is reflected accurately.
- Manually review the 259 unresolved official IPL 2027 register identities; never guess or fuzzy-match.
- Harden auction behavior against verified season-specific rules, keeping unsupported rules explicitly labelled as simulation assumptions.
- Design and implement a calibrated deterministic match/season simulator before any trainable-policy work.
