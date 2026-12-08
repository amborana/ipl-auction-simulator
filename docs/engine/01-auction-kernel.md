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

## 11. Franchise trading and transfer requirements (planned; not yet implemented)

Trading is a first-class roster-acquisition lifecycle adjacent to, but separate from, the auction kernel. Do not model a franchise-to-franchise transfer as an auction sale or as an ordinary free-agent pre-auction signing.

### Supported deal structures

The trading domain must represent, validate and negotiate:

- Cash-consideration transfer: one or more players move between franchises with a configured financial consideration, where the selected season's rules permit it.
- One-for-one player exchange, with or without balancing consideration.
- Multi-player packages: one or more players can move in each direction as a single deal.
- Player-plus-cash packages in either direction.
- Multi-franchise packages only if a ruleset explicitly permits them; otherwise constrain each transaction to the permitted counterparties.
- Contract assignment/assumption and any permitted salary or fee obligations as distinct from transfer consideration.

Do not assume that every deal type is legal in every IPL season. The ruleset must explicitly define allowed transaction types, consideration types, limits and timing. An unsupported or unverified transaction must fail closed rather than silently execute.

### Trading calendar and lifecycle

The season configuration must define the applicable off-season trading window, retention/release deadlines, auction registration cut-offs, any permitted post-auction or in-season transfer/replacement mechanism, and the trading freeze. These dates and permissions are season- and competition-specific. The simulator's default career timeline is a configurable planning model, not a claim that IPL regulations are identical every year.

A deal progresses through explicit states such as proposed, negotiating, countered, pending player/contract approvals, pending league validation, accepted, committed, rejected, withdrawn, expired and cancelled. Only a fully approved and validated deal may commit. Deadlines, window closure and freeze rules are enforced by the authoritative rules service.

### Domain invariants and atomicity

- A player cannot be contracted/registered to two franchises for the same effective period.
- All players on both sides, cash consideration, contract obligations, roster slots, overseas limits, registration and purse/financial effects are validated against one consistent pre-transaction snapshot.
- Multi-player packages commit atomically: either every roster/contract/financial change succeeds or none does.
- No partial transfer, double-spend, duplicate player assignment or negative purse/ledger balance is possible.
- Money uses integer-safe units and an append-only, ordered transaction ledger.
- Transfer consideration, player salary/contract value, auction purse debit and any league fee/fund treatment are separate ledger concepts; never conflate them.
- Every deal records season/ruleset version, effective date, counterparties, player IDs, contract terms, consideration, approvals, source/provenance, validation results and event sequence.
- Commands use expected aggregate versions/idempotency keys; retries cannot duplicate a transfer or financial movement.
- Rejected, expired, withdrawn or invalid deals leave authoritative roster and financial state unchanged.
- Event replay reconstructs the exact roster, contract and ledger state.

### Negotiation and franchise/player agency

Human and AI franchises may propose, counter, accept, reject, withdraw or let offers expire. Agents evaluate strategic fit, role scarcity, squad balance, player availability, contract duration, salary commitments, cash consideration, opportunity cost, purse/financial constraints and alternative deals. Player consent/preferences and contract approval are explicit policy inputs, not assumed legal requirements; their necessity is configured by the applicable ruleset and simulation mode. Agents must explain recommendations and may decline a financially attractive deal for strategic reasons. No AI action bypasses validation.

### Integration boundaries

The trading service is a separate domain service from the auction kernel. It shares authoritative player identity, franchise roster, contract, season-rules and financial-ledger interfaces. A committed trade updates the canonical squad/contract state and the appropriate financial ledgers; the auction kernel then receives the correct eligible roster and available purse snapshot. The UI and agents cannot directly mutate these records.

### Test and acceptance requirements

- Unit/branch tests for every deal type, state transition, validator and financial calculation.
- Property tests for conservation/consistency, no duplicate ownership, no negative balances and atomic rollback.
- BDD scenarios trace every trading acceptance criterion.
- Selenium coverage for every user-facing trading workflow, including create/edit/counter/approve/reject/withdraw/expiry and multi-player package review.
- Integration tests across trading, contracts, roster, purse, auction registration and save/restore.
- Seeded multi-franchise simulation tests for fair deals, strategic rejection, competing offers, deadline behaviour and adversarial/exploit attempts.
- Event replay, idempotent retry, concurrency/stale-version and failure-injection tests.
- 100% statements, branches, functions and lines for the changed critical trading-domain modules; all repository quality gates remain mandatory.

Trading remains **planned** until these implementation and evidence gates pass.
