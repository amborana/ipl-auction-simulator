# Phase 1 acceptance criteria and traceability

This is the source-of-truth acceptance-criterion register for PR #36. Every criterion must have a tagged executable Gherkin scenario and linked automated tests before the PR can leave draft.

| ID | Acceptance criterion | BDD scenario | Unit/property coverage | Selenium journey |
|---|---|---|---|---|
| AC-AUC-001 | A registered, nationality-verified player can be nominated, receive legal increment bids, and be sold atomically to the highest bidder. | `@AC-AUC-001` | `auction-kernel.test.ts` | `auction-room.smoke.mjs` |
| AC-AUC-002 | A lot with no accepted bids closes as unsold without changing any franchise purse or squad. | `@AC-AUC-002` | `auction-kernel.test.ts` | `auction-room.smoke.mjs` |
| AC-AUC-003 | A player with unknown nationality is rejected before nomination; the state remains unchanged. | `@AC-AUC-003` | `auction-kernel.test.ts` | `auction-room.smoke.mjs` |
| AC-AUC-004 | A stale command is rejected without mutating the current auction state or event history. | `@AC-AUC-004` | `auction-kernel.test.ts` | Domain-only; no user-facing stale-version control exists. |
| AC-AUC-005 | Progressive bid increments follow the configured price bands and expose one legal next bid. | `@AC-AUC-005` | `phase1-edge-cases.test.ts` | `auction-room.smoke.mjs` |
| AC-AUC-006 | Auctioneer withdrawal is ruleset-gated, does not debit a franchise, and permits accelerated re-entry only when explicitly enabled. | `@AC-AUC-006` | `phase1-edge-cases.test.ts` | `auction-room.smoke.mjs` |
| AC-AUC-007 | A ruleset-enabled matching right can be exercised by its unique eligible holder at the standing bid, with atomic squad and purse updates. | `@AC-AUC-007` | `phase1-edge-cases.test.ts` | `auction-room.smoke.mjs` |
| AC-AUC-008 | A matching-right holder can decline, after which the standing high bidder wins and the right expires. | `@AC-AUC-008` | `phase1-edge-cases.test.ts` | `auction-room.smoke.mjs` |
| AC-AUC-009 | Retained players are capped by the configured season rules, priced with provenance, and reconciled with other commitments and remaining purse. | `@AC-AUC-009` | `phase1-edge-cases.test.ts` | `auction-room.smoke.mjs` |
| AC-AUC-010 | Replaying the same versioned auction command stream reproduces identical events, sold-player ownership, squads and purse balances. | `@AC-AUC-010` | `auction-kernel.test.ts` | `auction-room.smoke.mjs` |
| AC-AUC-011 | In-progress auction snapshots persist and restore the exact current lot, event version, purse and decision state. | `@AC-AUC-011` | `auction-store.test.ts` | `auction-room.smoke.mjs` |

| AC-AUC-012 | A franchise can explicitly pass its bidding turn; the pass is event-sourced and rival bidding continues against the updated version. | @AC-AUC-012 | phase1-edge-cases.test.ts | auction-room.smoke.mjs |

| AC-AUC-013 | One user strategy plus nine distinct rival strategies produce deterministic outcomes across three fixed seeds while preserving purse and squad invariants. | @AC-AUC-013 | agent-simulation.test.ts | auction-room.smoke.mjs |
| AC-AUC-014 | If a saved snapshot disappears before restore, the UI reports a recoverable error and the active session is not corrupted. | @AC-AUC-014 | auction-store.test.ts | auction-room.smoke.mjs |
| AC-AUC-015 | If IndexedDB is unavailable, save/restore reports a recoverable error without corrupting the in-memory auction state. | @AC-AUC-015 | auction-store.test.ts | auction-room.smoke.mjs |

## Remaining Phase 1 validation note

The automated acceptance register is complete for the current Phase 1 scope. Manual screen-reader usability review remains a pre-release human validation; automated WCAG checks and keyboard navigation checks are enforced in CI.

The currently implemented RTM and retention mechanics are generic, explicitly configured simulation rules. They are not a claim that every IPL season uses the same retention limits, prices or matching-right procedure. Official season rules require verified evidence and their own versioned ruleset.

No item in the remaining list is considered implemented merely because a design note or test fixture exists.
