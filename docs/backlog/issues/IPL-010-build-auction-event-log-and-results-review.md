# IPL-010: Build auction event log and results review

**Priority:** P1  
**Milestone:** Alpha 0.2  
**Area:** Auction UX  
**Status:** Backlog

Make auction outcomes understandable, reviewable and reproducible.

### User story
As a franchise manager, I want to review how the auction unfolded so that I can understand spending, missed targets and rival strategies.

### Scope
- Immutable auction events for player nomination, bid, withdrawal, sale and unsold result.
- Final squad and purse summary for all franchises.
- Spending by role and player category.
- Overpay/value assessment clearly labelled as game estimate.
- Replay/review timeline based on stored events.
- Seed, ruleset and engine version metadata.

### Non-goals
- Full season analytics dashboard.
- Public sharing of career data.

### Acceptance criteria
- [ ] Every auction state transition is represented in event history.
- [ ] Final purse and roster summaries reconcile with events.
- [ ] User can inspect why a player was sold/unsold.
- [ ] Auction replay uses stored events and does not rerun random decisions.
- [ ] Seed and ruleset metadata are visible in debug/export view.

### Dependencies
IPL-007, IPL-009.

### Test plan
Reconcile event stream against final state; test deterministic auction replay and incomplete/corrupt event handling.
