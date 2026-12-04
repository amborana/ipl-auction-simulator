# IPL-004: Define career, franchise and ruleset domain model

**Priority:** P0  
**Milestone:** Alpha 0.1  
**Area:** Domain model  
**Status:** Backlog

Define versioned career, franchise and competition ruleset models before implementing game workflows.

### User story
As a player, I want a career save to preserve its franchise and competition rules so that a save remains consistent across seasons and updates.

### Scope
- Career identity, current season, selected franchise and save metadata.
- Franchise identity, ownership, finances, roster references, leadership and objectives.
- Ruleset version and configurable purse, squad size, overseas limits, retention/RTM and auction settings.
- Validation boundaries and domain invariants.
- Initial schema and domain documentation.

### Non-goals
- Complete IPL rules database.
- Historical season support until data rights and scope are confirmed.

### Acceptance criteria
- [ ] Domain model separates career configuration from mutable career state.
- [ ] Ruleset is versioned and stored with the career.
- [ ] Invalid purse/roster/ruleset combinations are rejected.
- [ ] Model supports existing and custom franchises.
- [ ] Domain decisions are documented in an ADR or design note.

### Dependencies
IPL-003.

### Test plan
Unit tests for ruleset validation and career creation invariants.
