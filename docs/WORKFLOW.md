# Project Workflow and Update Policy

**Version:** 1.1  
**Last updated:** 2026-12-04

## Source of truth
Product/design decisions: `docs/`. Work status: GitHub Issues/Projects. Snapshot: `docs/STATUS.md`. Scope: `docs/ROADMAP.md`. Technical decisions: `docs/adr/`. Executable behaviour: source code/tests. The workbook is a planning snapshot, not the authoritative backlog.

## Issue lifecycle
Backlog → Ready → In Progress → In Review → Done. Use Blocked where a dependency prevents progress. Every issue contains context, user story, scope/non-goals, requirements, acceptance criteria, dependencies, test plan and documentation impact.

## Branch and PR policy
Use `feature/IPL-###-short-description`, `fix/IPL-###-short-description` or `docs/IPL-###-short-description`. Link PRs with `Closes #N`. Keep main buildable. Include tests, UI screenshots, docs and migration notes where relevant.

## Session update protocol
1. Read status, active milestone and open issues.
2. Select one vertical slice and verify dependencies.
3. Agree acceptance criteria before implementation.
4. Update issue state as work moves.
5. Add tests/docs with code and record material choices as ADRs.
6. At session end update issue state, status, roadmap if scope changed, and next action.

## Definition of Done
Acceptance criteria pass; tests pass; no known critical regression; docs/provenance updated; responsive/accessibility review complete for UI work; changes committed and linked to issue.

## ADRs
Create `docs/adr/NNNN-title.md` with context, decision, alternatives, consequences and date for architecture, data, simulation, sync, monetisation or rights choices.
