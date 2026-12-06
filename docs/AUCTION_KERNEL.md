# Headless auction kernel

**Status:** First implementation slice on `feat/headless-auction-kernel`; not yet merged.  
**Runtime:** Pure TypeScript; no React, browser, persistence or network dependencies.

## Responsibility

The kernel is the authority for auction lifecycle and purchase legality. Agents and UI may propose commands, but only the kernel can change the auction state. Player valuation and franchise strategy are intentionally outside this module.

## Implemented contracts

- Versioned immutable snapshots and expected-version command checks.
- Season/format ruleset metadata with verified, provisional or simulation evidence status.
- Explicit opt-in for provisional/simulated rule assumptions.
- Player registration and nationality states; unknown nationality and unverified registration fail closed at nomination.
- Official and simulated reserve prices remain distinguishable; official prices require a source URL.
- Integer-lakh purse accounting, squad maximum and overseas squad maximum.
- Nomination, bid, lot close (sold/unsold) and auction completion transitions.
- Duplicate lot re-entry is rejected until accelerated/second-chance auction rules are explicitly implemented.
- Central bid-increment, purse, squad and overseas checks.
- Atomic sold-player assignment and purse debit.
- Ordered event log and accepted-command replay.

## Deliberate scope boundaries

- The configured fixed bid increment is a simulation/configuration parameter unless the selected season/format has a verified source. This implementation does not claim to encode every IPL bid-increment band or auctioneer close procedure.
- The minimum squad size is checked only when the auction is completed. It is not used to prevent intermediate states.
- Playing-XI/on-field overseas limits belong to match selection, not auction purchase.
- Retention/RTM, accelerated auction lots, withdrawals, ties, overseas fee-cap accounting and salary/match-fee rules are not implemented here.
- The kernel does not infer nationality, capped status, registration, age, injury or official reserve prices.
- No player valuation, rival-agent strategy, learning algorithm or UI integration is included.

## Input requirements

A production auction must supply:
1. A season and auction-format ruleset with evidence metadata.
2. A complete franchise starting state including retained/pre-auction squad and remaining purse.
3. A player pool whose registration status, nationality and reserve-price basis are explicit.
4. An explicit simulation-assumption opt-in wherever official facts/rules are unavailable.

A player with unknown nationality or non-registered status cannot be nominated. A simulated base price cannot be passed off as an official reserve price.

## Determinism and replay

Each accepted command records its expected version, sequence and resulting version. Replaying the command log against the same creation input reconstructs the same state and event sequence. Rejected commands return the original state reference and do not append events or increment the version.

## Validation

The test suite covers transition legality, stale commands, bid increments, purse constraints, squad and overseas limits, registration/nationality fail-closed behaviour, sold/unsold outcomes, minimum squad completion and replay. Property-based tests exercise purse non-negativity over generated budgets/reserves.

The existing `runAuction` function remains available as a compatibility prototype; new authoritative flows should use this kernel API.
