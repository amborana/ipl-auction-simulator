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
- [x] Complete career-save migration/compatibility review across supported schema versions (PR #46, validated; pending merge).
- Manually reconcile the 259 unresolved identities in the official IPL 2027 register; never guess or fuzzy-match.
- Harden auction behavior against verified season-specific rules, keeping unsupported rules explicitly labelled as simulation assumptions.
- Design and implement a calibrated deterministic match/season simulator before any trainable-policy work.

GitHub Issues remain the operational backlog. A merged PR does not automatically mean every older issue's acceptance checklist is complete: each linked story must be reconciled against its own acceptance criteria and CI evidence before it is closed. For every future feature PR, update the linked story/epic, project status, engine status and PR register in the same delivery cycle; do not mark a story Done solely because code was merged.


## IPL-017 — Career-save compatibility and safe migrations

[GitHub issue #45](https://github.com/amborana/ipl-auction-simulator/issues/45). Verify schema 3 → 4 migration, preserve legacy and unknown/future saves, prove IndexedDB v1 → v2 upgrade data retention, and test startup recovery. Implementation and automated validation are complete on PR #46 (run #463: 275 unit/integration tests, 24 BDD scenarios/129 steps, 100% critical coverage, Playwright 5/5, all Selenium journeys, Windows smoke, typecheck/build and zero audit vulnerabilities). Ready for review; keep the issue open until the PR is merged.
