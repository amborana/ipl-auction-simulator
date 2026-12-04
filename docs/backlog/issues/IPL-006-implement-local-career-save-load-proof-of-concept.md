# IPL-006: Implement local career save/load proof of concept

**Priority:** P1  
**Milestone:** Alpha 0.1  
**Area:** Offline  
**Status:** Backlog

Prove that a career can be created, saved and resumed locally before cloud sync is introduced.

### User story
As a player, I want my career to remain available on my device even when I am offline.

### Scope
- IndexedDB persistence for a minimal career aggregate.
- Versioned local schema.
- Save, load, list and delete local test careers.
- Basic export/import JSON backup with schema validation.
- Error handling for quota and corrupt payloads.

### Non-goals
- Cloud sync.
- Multi-device conflict resolution.
- Full event-sourced persistence implementation.

### Acceptance criteria
- [ ] Career survives reload and browser restart.
- [ ] Career can be opened without network access after initial app load.
- [ ] Export/import round-trip preserves the test career.
- [ ] Invalid backup files are rejected with understandable errors.
- [ ] Local schema version is persisted and migration strategy documented.

### Dependencies
IPL-002, IPL-004.

### Test plan
Automated storage tests and manual offline/reload test in supported browsers.
