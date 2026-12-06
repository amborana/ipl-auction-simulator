# Project Status

**Last updated:** 2026-12-06  
**Overall status:** Core offline career and auction foundations are implemented; the primary PR stack is in review, not merged.  
**Product mode:** Internal, non-commercial development. External distribution remains gated by documented data, likeness and branding rights review.

## Engineering decisions
- TypeScript owns offline domain logic; React is an adapter. Java/Spring Boot remains deferred for optional cloud sync/admin/ingestion.
- Integer-lakh money, deterministic seeds, explicit evidence/provenance and versioned state transitions.
- Official IPL facts (registration, nationality, capped status, reserve price, rules) remain separate from simulated valuations, bids, career state and agent behaviour.
- Real IPL identities are used only where season-specific sources support them. Do not infer missing facts or fuzzy-match ambiguous identities.
- No trained ML is claimed. Deterministic heuristics and learning contracts are not a trained model.
- No PR is merged without explicit user approval.

## Primary dependency stack

| PR | Workstream | Current state | Latest validation |
|---|---|---|---|
| #23 | Offline auction, negotiation and IndexedDB foundation | Ready for review; unmerged | CI run 47641020924 passed; 28 tests, 100 seeded auctions, 30 franchise-market simulations, typecheck, audit and Selenium IndexedDB smoke |
| #25 | Career setup and pre-auction UI | Ready for review; unmerged | Head 68b736811a2f49085571c0e43a14b98e5ef41faa; CI 47644375734 passed |
| #28 | Season-aware IPL player pools and setup | Ready for review; unmerged | Head e77821ac4be7c40261dec22c08a8876a18c80b7c; CI 47645128775 passed |
| #33 | Headless auction kernel | Ready for review; unmerged | Head e181dfd4b0599dd9cd5dc992b7db24a59c046dd0; CI 47645166525 passed |
| #34 | Player valuation and franchise bidding | Ready for review; unmerged | Head 5d9f97c42949024ebee45b7603f62cc0970bf27d; CI 47645299454 passed |
| #35 | Official IPL 2027 auction register | Ready for review; unmerged | Current head includes shared hardening; fresh full CI must complete before final readiness |

Branches #25 → #28 → #33 → #34 → #35 are intentionally stacked. A green child-branch workflow does not authorize merging out of dependency order.

## Adjacent workstreams

| PR | Workstream | Current state | Gate |
|---|---|---|---|
| #27 | Windows setup/update/run scripts | Draft; optional sidecar on #25 | Requires a real Windows smoke test and script-target review after parent merge |
| #30 | Auction architecture/status documentation | Draft; docs-only sidecar | Reconcile its roadmap/status snapshot with the current implementation plan |
| #31 | Versioned cricket rules foundation | Ready for review; unmerged | Head 7bff56e08605746547553cb1f131ed70c935c77c; CI 47645142045 passed |
| #32 | Trainable-agent contracts/reward/evaluation foundation | Draft; stacked on #31 | Current branch must complete its latest CI and dependency review; no actual policy training is implemented |
| #19 | Ball-by-ball tactical match design | Independent documentation/design work | Review unique content and align with the current engine boundaries |
| #21 | Pre-auction signing-window design | Superseded in implementation by #23/#25 | Preserve only unique useful documentation; do not merge duplicate implementation claims |
| #17 | Initial offline/free-core spike | Superseded | Its work is already included in #23; do not merge independently |

## Implemented capabilities and boundaries

### Career and season data
- Configurable pre-auction signing cap, competing offers, counters, expiry, player decisions, custom-player creation and purse reservations.
- IndexedDB career persistence and schema migration for known save boundaries.
- Historical IPL participant pools for 2008–2026 and Cricsheet-derived player-season statistics.
- The 2026 data audit retains explicit reconciliation warnings: two zero-appearance roster entries and one Cricsheet-only player.
- A participant pool does not prove auction registration, retention or free-agent eligibility.

### Auction kernel
- Immutable versioned state, nomination/bidding/lot close/completion, purse/squad/overseas constraints, event history and deterministic replay.
- Unknown nationality and unregistered players fail closed.
- Official and simulated reserve-price bases remain distinct.
- Prototype-shaped IDs are handled as ordinary own keys; tests cover `__proto__` and `constructor`.
- Fixed bid increments remain configured simulation/ruleset values unless season-specific official rules are verified.
- Retention/RTM, accelerated lots, auctioneer timing, ties/withdrawals, overseas fee-cap/salary rules and full official auction procedures remain future work.

### Valuation and agents
- Deterministic role-weighted player performance estimates with recency decay, confidence and explicit simulated-value output.
- Malformed/negative statistics and unsafe simulated-value arithmetic are rejected.
- Franchise bidders propose commands; the kernel remains the only state mutator.
- Multi-agent orchestration is deterministic and explainable; rival demand is a public-state heuristic.
- No auction-price backtest, trained ML, policy update loop or claim about private real-world franchise intent.

### Cricket rules
- IPL Men 2026 is the only executable competition-season ruleset in the current cricket foundation.
- Delivery accounting handles batter runs, extras, legal balls and wicket credit for already-adjudicated deliveries.
- Safe-integer run totals are enforced; unsupported seasons fail closed.
- Contextual umpire decisions, full dismissal legality, strike changes, bowler quotas, DLS, Impact Player and historical rulesets are not yet implemented.

### Official 2027 register
- The official final register contains 282 entries.
- Current reconciliation has 23 unique exact identity matches and 259 records marked for manual review.
- Do not guess unresolved identities or infer auction eligibility from Cricsheet participation.
- The official register is separate from performance-derived simulated valuation.

## Shared CI hardening
The Cricsheet download step now validates ZIP signatures and retries transient/truncated responses before extraction. Unit tests cover ZIP signatures, retry success, repeated invalid responses and HTTP errors. This addresses intermittent CI failures where an HTML/error response was saved as a .zip file.

## Merge-readiness policy
A branch is ready only when:
1. Its parent dependency is current and GitHub reports it mergeable.
2. Current CI is green on the branch head (or a docs-only change is explicitly covered by unchanged code validation).
3. Focused domain, security/input, persistence/data and browser/integration review findings are resolved or explicitly accepted.
4. Documentation accurately states implemented scope and known limitations.
5. No unresolved identity, licensing or simulated-vs-official data boundary is obscured.

Never merge without explicit user approval.