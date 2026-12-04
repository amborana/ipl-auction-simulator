# GitHub Project Setup

## Repository identity
Current URL: https://github.com/amborana/ipl-auction-simulator  
Intended name: `ipl-franchise-manager`.

Rename via repository **Settings → General → Repository name**. The connected GitHub action set does not expose rename, so this is not marked complete. After rename, update local `origin` remotes.

## Free work tracking
Use GitHub Issues + GitHub Projects rather than Jira for a solo/small-team project. Issues hold acceptance criteria and discussion; Projects provides Kanban/roadmap views.

Create a Project from the repository Projects tab and add repository issues.

### Suggested fields
Status: Backlog, Ready, In Progress, In Review, Blocked, Done. Priority: P0-P3. Milestone: Alpha 0.1 through Alpha 0.5. Area: frontend, backend, gameplay, data, devops, design.

### Views
1. Board grouped by Status.
2. Roadmap grouped by Milestone and sorted by Priority.
3. My work filtered by assignee.

## Keeping the project updated
At each session, inspect status, current milestone and open issues. During implementation, use small branches/PRs and tests. At session end, update issue state and `docs/STATUS.md`. Never mark Done before acceptance criteria pass.

## CI and secrets
Add frontend/backend GitHub Actions after app skeleton exists. Store secrets only in repository Actions secrets/variables; never commit keys.
