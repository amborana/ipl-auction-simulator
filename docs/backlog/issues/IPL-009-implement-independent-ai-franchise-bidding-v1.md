# IPL-009: Implement independent AI franchise bidding v1

**Priority:** P1  
**Milestone:** Alpha 0.2  
**Area:** AI  
**Status:** Backlog

Create nine distinguishable rival bidding agents with persistent needs, budgets, valuations and controlled decision randomness.

### User story
As a player, I want rival franchises to bid for their own reasons so that each auction feels competitive and different.

### Scope
- AI state per franchise: purse, squad gaps, role priorities, shortlist, valuation and alternatives.
- Culture and risk preferences as weighted inputs.
- Bid/hold/withdraw decisions with hard purse constraints.
- Controlled randomness and deterministic seed support.
- AI event rationale stored for post-auction review.
- Basic adaptation within the auction as targets are won/lost.

### Non-goals
- Full leadership politics or multi-season learning in this ticket.
- Generative AI decision-making.

### Acceptance criteria
- [ ] Rival franchises have independently persisted state.
- [ ] Same inputs and seed reproduce the same decisions.
- [ ] AI never bids beyond its legal budget.
- [ ] Different profiles produce measurably different bidding behaviour.
- [ ] AI can change priorities after losing a target.
- [ ] Decision rationale is available for debugging and user-facing summaries.

### Dependencies
IPL-007, IPL-008.

### Test plan
Run seeded auction batches; assert invariants and compare behaviour distributions across at least three strategy profiles.
