# Pull Request Register and Branch Management

**Last audited:** 6 December 2026  
**Repository:** https://github.com/amborana/ipl-auction-simulator

This file is the source of truth for what each currently tracked PR contains, its target branch, dependencies and merge order. Update it whenever a PR is created, retargeted, materially changes scope, closes or merges.

## Active PR inventory

| PR | Branch | Base branch | Purpose / contents | Scope boundary | Status |
|---|---|---|---|---|---|
| [#28](https://github.com/amborana/ipl-auction-simulator/pull/28) | `feat/season-aware-ipl-player-pools` | `feat/career-setup-preauction-ui` | Season-aware IPL player pools; player data and Cricsheet import; player discovery/search/filter/sort; purse defaults; auction rules and valuation research; related prototype UI/data/tests | Application code and player-data groundwork. Does not implement the proposed engine-first multi-agent system. | Open, draft; first in dependency order |
| [#30](https://github.com/amborana/ipl-auction-simulator/pull/30) | `docs/ai-auction-engine-roadmap` | `feat/season-aware-ipl-player-pools` | Engine-first architecture plan; six component design docs; programme and component status trackers; quality agent profiles; README links | Documentation and agent instruction profiles only; no auction-engine implementation or test execution claimed. | Open, draft; stacked on #28 |

## Dependency graph and merge order

```text
feat/career-setup-preauction-ui
              |
              v
PR #28: feat/season-aware-ipl-player-pools
              |
              v
PR #30: docs/ai-auction-engine-roadmap
```

PR #30 is intentionally based on PR #28's head. Do not merge #30 before #28. Once #28 is merged into its base branch:
1. Refresh the #30 branch against the newly integrated base.
2. Retarget #30 to the branch that received #28 (normally the default/integration branch).
3. Inspect the resulting diff to ensure it contains only the intended documentation/profile changes and no duplicate player-pool commits.
4. Re-run applicable checks and review before considering merge.

No PR is to be merged without explicit user approval.

## Ownership by change type

- PR #28 owns the season-aware player-pool and current pre-auction/player-data groundwork.
- PR #30 owns the engine-first design and quality-agent documentation.
- Future engine implementation should be delivered in focused PRs against the agreed integration branch, with each PR owning one vertical slice (for example, kernel contracts and tests, then purse/bid validation, then auction lifecycle/replay).
- Do not mix unrelated UI redesign, data imports, engine rules and architecture rewrites into one PR.
- If two PRs must depend on one another, state the dependency in the PR description and register it here.

## PR creation and maintenance rules

1. **One purpose per PR.** Title, description and file list must tell the same story.
2. **Describe code, not aspirations.** Separate implemented behavior, documentation, deferred work and known limitations.
3. **Record the base and head.** The branch graph must make dependency order obvious.
4. **Review the file inventory.** Before creating a PR, inspect changed files and remove unrelated changes.
5. **Avoid duplicate ownership.** A file should normally have one active PR owner. If multiple branches touch it, coordinate the sequence and explain the overlap.
6. **Keep PRs reviewable.** Prefer small vertical slices; split only when there is a real dependency boundary, not simply to create more PRs.
7. **Evidence is mandatory.** Record commands run, CI links/results, test artifacts and manual QA evidence. Never mark checks passed without evidence.
8. **Update this register.** Update the inventory and dependency graph whenever PR state, scope, base or head changes.
9. **Close superseded work.** If a PR is replaced, mark it superseded in its description, link the replacement, and close it after confirming no unique work is lost.
10. **Merge deliberately.** Confirm dependency order, latest head SHA, review status and required checks immediately before merging.

## Change inventory and review checklist

For every PR, the reviewer should be able to answer:
- What exact user or engineering outcome does this PR deliver?
- Which files and modules does it own?
- What does it depend on?
- What is explicitly out of scope?
- What tests and manual scenarios were actually run?
- What risks, migrations or follow-up issues remain?
- Does the diff contain any unrelated or duplicated work?

## Audit log

| Date | Change |
|---|---|
| 2026-12-06 | Audited PR #28 and #30 metadata and changed-file lists. Confirmed #30 is stacked on #28 and is documentation/profile work. Added this register and merge-order guidance. |

## Important status note

This register describes the PRs at the time of the last audit. GitHub is authoritative for live status, branch SHAs and CI. Refresh the PR metadata and changed-file lists before any merge or retarget operation.
