# Component 01 — Auction kernel and rules

**Implementation status:** Implemented first slice in PR #33; full official auction procedure remains incomplete.  
**Priority:** P0 — foundation  
**Primary language:** TypeScript  
**Runtime constraint:** Must run in Node tests without React or browser APIs.

## 1. Purpose

The auction kernel is the authoritative execution layer. It owns the auction lifecycle, legal state transitions, bid validation, purse accounting, player assignment and squad constraints. It does not decide which player a franchise wants; agents propose actions and the kernel accepts or rejects them.

## 2. Responsibilities

- Load an explicit season + auction-format ruleset.
- Manage auction state and lot lifecycle: queued, nominated, open, sold, unsold, withdrawn.
- Validate nomination and bid actions.
- Apply configured bid increments and auction timing/close conditions.
- Debit purse correctly and atomically on a sale.
- Enforce squad size, overseas squad cap and relevant player eligibility.
- Prevent duplicate purchases and post-close bidding.
- Emit ordered domain events and immutable snapshots.
- Replay an event log to reconstruct state.

## 3. Non-responsibilities

- Player valuation or performance prediction.
- Franchise strategy, rival prediction or bid selection.
- Inferring missing player nationality, registration, capped status or reserve price.
- React presentation, network transport or persistence implementation.
- Match tactics or player performance simulation.

## 4. Conceptual contracts

Illustrative TypeScript only; names and fields may change during implementation.

```ts
type AuctionFormat = "mega" | "mini" | "custom";

interface AuctionRuleset {
  season: number;
  format: AuctionFormat;
  purseLakhs: number;
  squadMin: number;
  squadMax: number;
  overseasSquadMax: number;
  overseasPlayingXIMax: number;
  overseasOnFieldMax?: number;
  bidIncrementPolicy: BidIncrementPolicy;
  retentionPolicy: RetentionPolicy;
  overseasFeeCap?: OverseasFeeCapRule;
  sourceStatus: "verified" | "provisional" | "simulation";
}

interface BidCommand {
  auctionId: string;
  franchiseId: string;
  playerId: string;
  amountLakhs: number;
  expectedVersion: number;
}

interface BidDecision {
  accepted: boolean;
  rejectionCode?: string;
  resultingVersion?: number;
}

interface AuctionEvent {
  id: string;
  sequence: number;
  type: string;
  occurredAtStep: number;
  payload: unknown;
}
```

Use integer lakh values for money. Avoid floating-point currency arithmetic. A command should include an expected state version so stale UI/agent actions cannot overwrite a newer bid.

## 5. State machine and command flow

1. Create auction from a validated ruleset, eligible player pool and franchise starting states.
2. Nominate a registered, eligible and unsold player.
3. Open bidding at the applicable reserve price.
4. Receive a bid command; validate auction phase, franchise, player, amount, increment, purse and squad feasibility.
5. On acceptance, append a bid event and update the current bid atomically.
6. Close lot when the configured close condition is met; assign player and debit purse exactly once, or mark unsold.
7. Continue until lots are exhausted or auction is explicitly ended.
8. Persist/replay events outside the kernel through an adapter.

Rejected commands must not mutate state. Event ordering must be deterministic.

## 6. Rules and source handling

Rules are selected by season and auction format, not by scattered constants. Every rule should carry source URL/document, effective season/date, verification status and a note for interpretation. The engine must distinguish official regulations from simulation defaults. If a necessary rule is unknown, block that auction configuration or require an explicitly labelled simulation assumption.

Important rule groups:
- purse and salary/fee accounting;
- squad minimum/maximum and overseas squad maximum;
- playing-XI and on-field overseas limits, applied in the correct match context;
- registration/eligibility and player availability;
- bid increments and auction close procedure;
- mega-auction retention/RTM versus mini-auction rules;
- overseas fee-cap treatment, where confirmed for that season;
- Impact Player and match-fee accounting where relevant.

The 2025–27 public regulations and 2026 playing conditions are documented in [auction rules research](../AUCTION_RULES_AND_VALUATION.md). Public sources may not contain every private BCCI/franchise circular; never claim completeness where a rule remains unverified.

## 7. Implementation plan

### Kernel slice A — pure domain
- Define money, player eligibility, franchise purse/squad, auction state and command/result types.
- Define typed domain events and state versioning.
- Add ruleset validation and seeded ID/clock abstractions.

### Kernel slice B — invariants
- Implement purse manager using integer lakh values.
- Implement squad and overseas eligibility validators.
- Implement bid increment and reserve-price checks.
- Return structured rejection codes for every invalid action.

### Kernel slice C — lifecycle
- Implement nomination, bidding, lot close, sold/unsold and auction completion.
- Ensure sale and purse debit are atomic.
- Add event log and deterministic replay.

### Kernel slice D — integration boundary
- Expose use cases such as create auction, nominate player, submit bid, close lot and get snapshot.
- Keep React and storage behind adapters.
- Add compatibility adapter for existing prototype flows only if needed; do not preserve flawed legacy rules.

## 8. Test strategy

- Unit tests for every rule validator and transition.
- Property-based tests for purse non-negativity, squad caps, no duplicate player assignment and monotonic bid amount.
- Boundary tests at exact purse, squad, overseas and reserve-price limits.
- Invalid commands leave state unchanged.
- Event replay equals the original final state.
- Same initial state, commands and seed reproduce identical event sequence.
- Tests cover different season/auction-format rulesets and unknown-rule handling.

## 9. Risks and open questions

- Exact bid increment and close procedure must be sourced per auction format.
- Squad minimum enforcement may apply at a different lifecycle point than squad maximum; model this explicitly.
- Overseas fee cap and purse debit/recipient accounting must be season-specific and source-confirmed.
- Retention/RTM requires a separate pre-auction workflow and should not be approximated as ordinary bidding.
- Playing-XI constraints belong to match selection validation, not merely auction purchase validation.

## 10. Exit criteria

A headless auction completes without React; all commands pass central validation; money and squad invariants hold under property tests; event replay is deterministic; rule provenance is inspectable; no agent or UI can mutate authoritative state directly.


## Current implementation evidence (6 December 2026)

PR #33 provides a pure TypeScript kernel with immutable versioned state, fail-closed registration/nationality checks, integer-lakh purse accounting, squad/overseas constraints, nomination/bid/lot-close/completion transitions, event history and deterministic replay. The kernel rejects unknown or unregistered players and keeps official and simulated reserve-price bases distinct. Remaining gaps include season-specific bid-increment ladders, retention/RTM, accelerated lots, auctioneer timing, ties/withdrawals, overseas fee-cap treatment and salary/match-fee rules.