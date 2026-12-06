# Franchise Selection and Pre-Auction Signing Window

**Status:** Design reference; core pre-auction flow is implemented in PR #23/#25, while several advanced agent and UX behaviours remain future work  
**Related issue:** [#20 — Franchise selection and pre-auction player signing negotiations](https://github.com/amborana/ipl-auction-simulator/issues/20)

## 1. Career opening

The first meaningful career decision is choosing the franchise the user will lead. The opening flow is:

1. Choose career ruleset and season context.
2. Review the available franchises: identity, leadership, culture, finances, current squad, strengths, weaknesses and expectations.
3. Select the user's franchise and management role.
4. Enter the pre-auction recruitment window.
5. Optionally create one custom player and pursue the career's configured pre-auction signing cap.
6. Resolve negotiations, close the window and review the confirmed squad/purse.
7. Enter the auction planner and main auction with the remaining budget and roster needs.

The user must not be dropped straight into the auction without understanding the chosen franchise's starting position.

## 2. One custom player

The user may design **one** player per career. This is a player creation feature, not a guaranteed signing or a free star.

- Choose name, age band, nationality/eligibility, primary role, batting/bowling style and a limited set of personality/background traits.
- Allocate attributes from a fixed, role-aware creation budget. Higher starting ability must create meaningful trade-offs; no attribute may exceed ruleset limits.
- The created player enters the same player world as generated prospects. Their ambition, preferred role, salary expectations, career goals and franchise preferences are agent-owned.
- The player can receive interest from multiple franchises, negotiate and choose another team—or remain unsigned.
- If signed in the pre-auction window, they consume one of the franchise's five slots and the agreed purse. If not, they remain in the player pool for the applicable later recruitment route.
- The creator cannot edit the player after seeing negotiation outcomes or use creation to bypass scouting, eligibility, age or balance rules.

The creation budget and attribute ranges must be tuned in playtests. Until then, use fictional players and a conservative capped template.

## 3. Five pre-auction signings

Earlier design default: five signings. The current prototype exposes a configurable cap from 0 to 15 per franchise, and a signed custom player consumes a slot. This is a simulation setting, not a claim about official IPL regulations.

The window should have enough time/rounds for teams to identify targets, make offers, receive counteroffers and decide whether to improve, hold or withdraw. The user can close the window early; unused slots remain available only if the ruleset explicitly allows another signing period.

Before making offers, show:
- Remaining signing slots and purse.
- Current squad, role gaps and eligibility constraints.
- Player profiles and scouting confidence, clearly distinguishing known facts from estimates.
- Expected salary/contract range as an estimate, not a guaranteed price.
- Which other teams are interested when that information is legitimately known; otherwise show rumours or confidence ranges rather than omniscient data.

## 4. Player agency and competing offers

A player is an independent decision-maker. An offer is an invitation to negotiate, not a transfer command.

Player preferences may consider:
- Salary and guaranteed contract value.
- Expected playing time and role clarity.
- Fit with the franchise's coach, captain, leadership and playing philosophy.
- Squad competition and opportunity to develop.
- Franchise prestige, recent performance and organisational stability.
- Location, loyalty, relationships, ambition and career stage.
- Contract duration, security and ruleset-permitted incentives.

Each player has a visible profile and an underlying agent preference model. The user sees a readable explanation with uncertainty; hidden weights and rival reservations are not exposed as exact facts.

### Negotiation loop

1. A franchise submits an offer with salary/value, duration and supported role/playing-time terms.
2. The player agent evaluates the offer against their preferences and current alternatives.
3. The agent may accept, reject, counteroffer, request time, or keep the offer open until a deadline.
4. Other franchises may make competing offers within their own budgets and roster plans.
5. The user can accept a counter, submit a revised offer, withdraw, or let it expire.
6. When the player chooses and accepts a final offer, the contract is committed atomically and all other negotiations are closed.

Do not reduce negotiation to a single salary auction. A lower offer can win if role, opportunity and fit are substantially better; a high offer can fail if the player does not want the destination.

## 5. Franchise AI behaviour

Target architecture: every franchise—including the user's rivals—participates in the same signing window. The current prototype does not yet run a complete autonomous rival negotiation loop. Future AI teams should:
- Identify targets from their own squad needs, culture, scouting and leadership priorities.
- Set reservation values and offer limits based on purse, expected auction alternatives and risk.
- Negotiate independently and may compete for the same player.
- Can walk away, over-prioritise a target, misread a player's preference or miss an opportunity.
- Persist negotiation memory and contract consequences into the season.

AI decisions use seeded, bounded randomness and documented factors. They must be reproducible for a given seed and engine version, while still feeling imperfect.

## 6. Contracts, purse and auction hand-off

A completed signing must atomically:
- Add the player to the franchise roster.
- Consume one pre-auction slot.
- Reserve/deduct the agreed purse value using integer-safe money units.
- Apply contract duration and permitted role/status clauses.
- Recalculate overseas, role and total-roster constraints.
- Update the auction planner's remaining purse and squad-gap analysis.

Pending offers do not consume a final roster slot. If the ruleset requires a temporary budget reservation for outstanding offers, track that separately from committed spend and release it on rejection, withdrawal or expiry. Never double-spend the same purse.

The auction begins only after the user confirms the window is closed/resolved. Its opening state must include all signed players, remaining purse, roster limits and unresolved gaps.

## 7. Ruleset configuration

Keep the following configurable and versioned:
- Pre-auction signing cap (prototype default: five).
- Whether a custom player can be signed in this window.
- Eligible player categories and overseas/role restrictions.
- Offer and counteroffer rounds, deadlines and contract terms.
- Budget reservation policy and salary accounting.
- Whether unsigned custom players enter the auction pool or another recruitment path.

Do not hardcode this prototype format as official IPL policy. IPL rules vary by season and require cricket/competition domain review.

## 8. UX and feedback

The signing centre should make the state legible:
- Franchise identity and current squad needs.
- Player market with filters, scouting confidence and target shortlist.
- Offer composer and negotiation timeline per player.
- Competing interest with appropriate fog-of-war.
- Clear statuses: shortlisted, offer sent, counter received, accepted, rejected, withdrawn, expired, signed elsewhere.
- Remaining slots, committed purse and any temporary offer reservations.
- A final pre-auction squad/purse report and explicit **Enter Auction** action.

## 9. Domain model sketch

Suggested domain concepts (names are illustrative):
- `PreAuctionWindow`: ruleset, phase, deadline, signing cap and franchise participation.
- `PlayerAgentProfile`: preferences, ambition, reservation range, decision traits and information state.
- `ContractOffer`: team, player, value, duration, clauses, status, deadline and version.
- `NegotiationThread`: ordered offers, counters, responses and events.
- `PreAuctionSigning`: accepted contract and immutable signing record.
- `CustomPlayerCreation`: career-scoped one-time creation and attribute-budget validation.
- `FranchiseBudgetLedger`: committed contracts, temporary reservations and available purse.

Use explicit state transitions and domain services; keep UI, persistence and simulation concerns separate. All monetary values use integer-safe units.

## 10. Implementation reality check (6 December 2026)

PR #23 implements the deterministic pre-auction domain and offer lifecycle: competing offers, counters, acceptance/rejection/withdrawal/expiry, purse reservations, roster/signing caps and a one-time custom-player rule. PR #25 adds the career setup and negotiation UI, save/restore, and custom-player age, role and batting/bowling attribute-budget controls. PR #28 adds season-aware player pools and franchise selection.

The current custom-player form does not yet implement nationality, batting/bowling style or personality/background traits. The rival-interest control is a prototype test action, not a full autonomous rival-agent negotiation system. The UI does not yet provide a complete auction planner or live auction room. Do not describe these planned behaviours as shipped.

The configured signing cap is not fixed at five; existing retained squad members do not consume the cap for new pre-auction signings. The current implementation and tests are the source of truth where this design note differs.

## 11. Acceptance tests

- One career can create at most one custom player.
- A created player obeys the same validation and balance rules as all other players.
- No franchise exceeds the configured signing cap; prototype default is five total signings.
- A player can receive competing offers and choose a destination based on a deterministic, explainable evaluation.
- A player can reject every offer or choose a rival franchise.
- Counteroffers, expiry, withdrawal and acceptance have valid, tested transitions.
- Contracts cannot overspend a purse or violate roster/eligibility constraints.
- Closing the window produces the correct auction opening purse and roster.
- Save/reload preserves pending negotiations, deadlines, offer history and deterministic outcomes.
- The user explicitly chooses to enter the main auction after reviewing the result.
