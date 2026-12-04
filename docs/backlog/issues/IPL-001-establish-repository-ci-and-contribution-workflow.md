# IPL-001: Establish repository, CI and contribution workflow

**Priority:** P0  
**Milestone:** Alpha 0.1  
**Area:** Project foundation  
**Status:** Backlog

Create the project repository structure and automated quality gates so all subsequent work has a stable, reproducible baseline.

### User story
As a contributor, I want a consistent repository and CI workflow so that every change can be reviewed and verified.

### Scope
- Establish `frontend/`, `backend/`, `docs/`, `infra/` and `scripts/` layout.
- Add root README, `.gitignore`, editor settings and contribution guide.
- Add GitHub Actions workflows for frontend and backend checks.
- Add issue/PR templates and CODEOWNERS only if ownership is known.
- Add a lightweight security/dependency scan where practical.

### Non-goals
- Production cloud deployment.
- Microservice decomposition.
- Release automation.

### Acceptance criteria
- [ ] Repository has documented module layout and local setup instructions.
- [ ] CI runs frontend lint/typecheck/tests/build when frontend exists.
- [ ] CI runs backend tests/build when backend exists.
- [ ] Secrets are not committed; example environment file contains placeholders only.
- [ ] PR template asks for tests, screenshots (when UI), docs and migration notes.
- [ ] `main` branch protection recommendations are documented.

### Dependencies
None.

### Test plan
Create a test commit/PR and verify both pipelines run; intentionally fail a check to confirm CI blocks the change.
