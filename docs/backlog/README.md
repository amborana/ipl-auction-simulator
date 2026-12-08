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


## Five-target Gate 0 execution checkpoint — 2026-12-08

See [Gate 0 execution tracker](../GATE_0_EXECUTION_TRACKER.md) for the evidence-backed target sequence, blockers and exit criteria.

1. Issue #47 / PR #48: 4/4 latest CI jobs passed, but PR remains open/unmerged, behind main and not mergeable; dedicated BDD and isolated critical-helper coverage are still gaps.
2. PR #46: both queried runs passed 4/4 jobs, but the PR remains open/unmerged and needs review/base synchronization.
3. IPL 2027 register: 259 of 282 identities remain unresolved for manual evidence-based review.
4. Season-specific auction rule matrix: research and implementation remain pending; do not encode assumptions as official rules.
5. Deterministic match/season simulation: design, calibration data and held-out validation remain prerequisites.

This checkpoint is not a declaration that any of the five targets is complete. Do not merge without explicit user authorization.


New Gate 0 execution issues: [#50](https://github.com/amborana/ipl-auction-simulator/issues/50) for manual IPL 2027 identity reconciliation, [#51](https://github.com/amborana/ipl-auction-simulator/issues/51) for the season-versioned auction rules evidence matrix, and [#52](https://github.com/amborana/ipl-auction-simulator/issues/52) for deterministic match/season simulation. The initial source-backed rules baseline is [docs/auction/IPL_AUCTION_RULES_EVIDENCE_MATRIX.md](../auction/IPL_AUCTION_RULES_EVIDENCE_MATRIX.md). All three remain open; issue creation is not completion evidence.
