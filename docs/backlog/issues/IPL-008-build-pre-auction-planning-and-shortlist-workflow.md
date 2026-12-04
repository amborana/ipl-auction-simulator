# IPL-008: Build pre-auction planning and shortlist workflow

**Priority:** P1  
**Milestone:** Alpha 0.2  
**Area:** Auction UX  
**Status:** Backlog

Allow the user to prepare an auction strategy before bidding begins.

### User story
As a franchise manager, I want to identify squad gaps and prepare player valuations so that I can make deliberate auction decisions.

### Scope
- Squad gap analysis by role and skill.
- Searchable player pool and shortlist.
- User valuation and maximum bid per shortlisted player.
- Alternative targets and saved auction plans.
- Budget allocation by role/category.
- Mock auction entry point with independent seed from the real auction.

### Non-goals
- Predicting exact AI bids.
- Guaranteeing player availability.

### Acceptance criteria
- [ ] User can add/remove players from a shortlist.
- [ ] User can set valuation, maximum bid and fallback targets.
- [ ] Budget allocations reconcile with available purse.
- [ ] Squad gaps are explainable and editable.
- [ ] Multiple plans can be saved and compared.
- [ ] Mock auction does not mutate the actual career auction state.

### Dependencies
IPL-005, IPL-007.

### Test plan
UI tests for shortlist and plan persistence; domain tests for budget allocation validation.
