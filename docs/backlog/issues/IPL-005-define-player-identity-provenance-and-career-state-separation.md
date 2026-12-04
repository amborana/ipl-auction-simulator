# IPL-005: Define player identity, provenance and career-state separation

**Priority:** P0  
**Milestone:** Alpha 0.1  
**Area:** Data  
**Status:** Backlog

Establish trustworthy player records that distinguish real sourced facts from generated prospects and simulated career attributes.

### User story
As a player, I want to understand which player information is factual and which is simulated so that the game does not present invented statistics as history.

### Scope
- Stable player identity and player type classification.
- Source/provenance records for factual fields.
- Historical statistics separated from career-specific simulated attributes.
- Generated fictional player marker and identity safeguards.
- Missing/estimated values with confidence and source notes.
- Import validation rules.

### Non-goals
- Bulk ingestion of a full historical IPL dataset.
- Real player photos or likenesses.
- Unverified scraping.

### Acceptance criteria
- [ ] Real and generated players cannot be accidentally merged.
- [ ] Factual stats carry source and data-period metadata.
- [ ] Simulated form, morale, fitness and development are stored separately.
- [ ] Missing facts remain missing or are explicitly labelled estimated.
- [ ] Player profile API exposes provenance metadata.
- [ ] Data policy is linked from the schema documentation.

### Dependencies
IPL-003, IPL-004.

### Test plan
Test imports with missing provenance, duplicate identities, generated player collisions and mixed factual/simulated fields.
