# IPL-007: Implement auction ruleset and purse/roster invariants

**Priority:** P1  
**Milestone:** Alpha 0.2  
**Area:** Auction  
**Status:** Backlog

Build the rules foundation for configurable auctions and guarantee that no auction action can create an invalid squad or negative purse.

### User story
As a franchise manager, I want auction rules and budgets enforced consistently so that the auction feels fair and auditable.

### Scope
- Configurable purse, squad size, overseas-player limits and role constraints.
- Three pre-auction signings per team for the selected custom format.
- Optional retentions and RTM rules.
- Base price and bid increment rules.
- Bid validation and transaction-safe purse updates.
- Unsold and accelerated-round state model.

### Non-goals
- Full AI strategy.
- Real-time multiplayer auction.

### Acceptance criteria
- [ ] Every bid is validated against purse and roster constraints.
- [ ] No transaction can overspend a purse.
- [ ] Ruleset is persisted with the auction.
- [ ] Unsold and accelerated states are represented.
- [ ] Auction event history records each accepted/rejected bid and reason.
- [ ] Unit/property tests cover boundary cases.

### Dependencies
IPL-004, IPL-005.

### Test plan
Property tests for purse non-negativity, roster caps, overseas limits and bid increment validity.
