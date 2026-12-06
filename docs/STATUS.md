# Project Status

**Last updated:** 2026-12-06  
**Overall status:** Offline career, season-data, auction-kernel, valuation and rules/learning foundations are implemented as open PRs. The primary stack is synchronized and under review, not merged.  
**Product mode:** Internal, non-commercial development. External distribution remains gated by data, likeness, branding and redistribution rights review.

## Engineering decisions

- TypeScript owns offline domain logic; React is an adapter. Java/Spring Boot remains deferred for optional cloud sync/admin/ingestion.
- Integer-lakh money, deterministic inputs, explicit evidence/provenance and versioned state transitions.
- Official IPL facts (registration, nationality, capped status, reserve price and rules) remain separate from simulated valuations, bids, career state and agent behaviour.
- Real IPL identities are used only where season-specific sources support them. Do not infer missing facts or fuzzy-match ambiguous identities.
- No trained ML is claimed. Deterministic heuristics and learning contracts are not trained models.
- No PR is merged without explicit user approval.

## Primary dependency stack

| PR | Workstream | Current state | Latest validation |
|---|---|---|---|
| #23 | Offline auction, negotiation and IndexedDB foundation | Ready for review; unmerged | Head `037e96e6f47dd48ebf63575d22f6681c98364b86`; [CI 47641123059](https://github.com/amborana/ipl-auction-simulator/actions/runs/47641123059) passed |
| #25 | Career setup and pre-auction UI | Ready for review; rebased on #23 | Head `68b736811a2f49085571c0e43a14b98e5ef41faa`; [CI 47644375734](https://github.com/amborana/ipl-auction-simulator/actions/runs/47644375734) passed |
| #28 | Season-aware IPL player pools and setup | Ready for review; synchronized on #25 | Head `e77821ac4be7c40261dec22c08a8876a18c80b7c`; [CI 47645128775](https://github.com/amborana/ipl-auction-simulator/actions/runs/47645128775) passed |
| #33 | Headless auction kernel | Ready for review; synchronized on #28 | Head `7ec87dee903035ae9f78a248612c813d5828f788`; [CI 47645629317](https://github.com/amborana/ipl-auction-simulator/actions/runs/47645629317) passed |
| #34 | Player valuation and franchise bidding | Ready for review; synchronized on #33 | Head `315e907dacdf2cdb9db88dbe1652a3e0c9cab995`; [CI 47650479965](https://github.com/amborana/ipl-auction-simulator/actions/runs/47650479965) passed |
| #35 | Official IPL 2027 auction register | Rebased on current #34; fresh CI pending | Code-validated head `7491dc5c5497c0c0955ceb4c99be11d622c3db50`; [CI 47650911631](https://github.com/amborana/ipl-auction-simulator/actions/runs/47650911631) passed both jobs; later commits only refresh documentation |

The primary stack is **#23 → #25 → #28 → #33 → #34 → #35**. Branch ancestry has been synchronized in that order. No merge has occurred.

## Adjacent workstreams

| PR | Workstream | Current state | Gate |
|---|---|---|---|
| #27 | Windows setup/update/run scripts | Ready for review; optional sidecar on #25 | Linux CI passed; real Windows 10/11 + winget smoke remains |
| #30 | Auction architecture/status documentation | Documentation-only; synchronized on #28 | Quality-agent docs now match actual Playwright/Selenium coverage |
| #31 | Versioned cricket rules foundation | Ready for review; synchronized on #28 | Head `9d38cbff34f815098919cee0a2ce9f8f87ff9be9`; [CI 47649813147](https://github.com/amborana/ipl-auction-simulator/actions/runs/47649813147) passed |
| #32 | Learning contracts/reward/evaluation | Rebased on current #31; ready for review | Head `8021fd68d048830db8935326f91fd61d2ab22ce7`; [CI 47649918342](https://github.com/amborana/ipl-auction-simulator/actions/runs/47649918342) passed |
| #19 | Ball-by-ball tactical match design | Documentation-only; rebased on #30 | Match-engine design is future direction, not shipped functionality |
| #21 | Pre-auction signing-window design | Documentation-only; rebased on #19 | Reconciled against #23/#25 implementation; retains future requirements |
| #17 | Initial offline/free-core spike | Superseded | Already an ancestor of #23; do not merge independently |

#27 follows #25. #31 follows #28 and #32 follows #31. Documentation chain is #28 → #30 → #19 → #21. All these branches remain open and unmerged.

## Implemented capabilities and boundaries

### Career and season data
- Configurable pre-auction signing cap, competing offers, counters, acceptance/rejection/withdrawal/expiry, player decisions, custom-player creation and purse reservations.
- IndexedDB career persistence and schema migration for known save boundaries.
- Historical IPL participant pools for 2008–2026 and Cricsheet-derived player-season statistics.
- 3,354 player-season records across 19 seasons. The 2026 audit retains two zero-appearance roster entries and one Cricsheet-only player as explicit reconciliation warnings.
- A season participant pool does not prove auction registration, retention or free-agent eligibility.

### Auction kernel
- Immutable versioned state, nomination/bidding/lot close/completion, purse/squad/overseas constraints, event history and deterministic replay.
- Unknown nationality and unregistered players fail closed.
- Official and simulated reserve-price bases remain distinct.
- Prototype-shaped player/franchise IDs are handled as ordinary own keys and covered by regression tests.
- Fixed bid increments remain configured simulation/ruleset values unless season-specific official rules are verified.
- Retention/RTM, accelerated lots, auctioneer timing, ties/withdrawals, overseas fee-cap/salary rules and full official auction procedures remain future work.

### Valuation and agents
- Deterministic role-weighted performance estimates with recency decay, confidence and explicit simulated-value output.
- Future seasons are excluded; malformed/negative statistics and unsafe simulated-value arithmetic are rejected.
- Franchise bidders propose commands; the kernel remains the only state mutator.
- Multi-agent orchestration is deterministic and explainable; rival demand is a public-state heuristic.
- Bidder input hardening rejects malformed/overflowing valuation inputs and ignores inherited entries in caller-supplied estimate maps.
- No auction-price backtest, trained ML, policy update loop or claim about private real-world franchise intent.

### Cricket rules
- IPL Men 2026 is the only executable competition-season ruleset in the cricket foundation.
- Delivery accounting handles batter runs, extras, legal balls and wicket credit for already-adjudicated deliveries.
- Safe-integer run totals are enforced; returned wicket records are defensively copied; unsupported seasons fail closed.
- Contextual umpire decisions, full dismissal legality, strike changes, bowler quotas, DLS, Impact Player and historical rulesets are not implemented.

### Learning foundation
- Versioned simulated-experience and policy contracts, a transparent weighted reward and paired candidate-vs-baseline evaluation on identical held-out scenarios.
- Real-world player evidence is kept separate from simulated policy experiences.
- No training algorithm, automatic policy updates, persistent experience store or trained agent exists yet.

### Official 2027 register
- Official final list: 282 entries.
- Current reconciliation: 23 unique exact identity matches; 259 records require manual review.
- Unresolved identities remain unresolved; do not attach historical performance until manually verified.
- Official reserve prices remain separate from simulated valuation.
- Generated register is a CI artifact; redistribution rights remain a release gate.

### Windows setup
- Fresh setup and updater target `chore/windows-local-setup`, the branch containing the launcher scripts.
- A Vitest regression test checks branch selection, launcher presence and safe update behaviour.
- Actual Windows device/winget validation remains outstanding.

## Shared CI hardening

The Cricsheet downloader validates ZIP signatures and retries transient/truncated responses. The Accept header was changed after CI observed HTTP 415 from the archive endpoint. Tests cover ZIP signatures, retry success, repeated invalid responses, HTTP errors and request headers.

## Review and merge-readiness policy

A branch is ready only when:
1. Its parent dependency is current and GitHub reports it mergeable.
2. Current CI is green on the branch head (or a docs-only change is explicitly covered by unchanged code validation).
3. Focused domain, security/input, persistence/data and browser/integration review findings are resolved or explicitly accepted.
4. Documentation accurately states implemented scope and known limitations.
5. Unresolved identity, licensing and simulated-vs-official data boundaries remain visible.

Focused review comments have been left on the implementation and documentation PRs. These were separate review passes, not autonomous sub-agent executions. Never merge without explicit user approval.

## Next action

The fresh CI run for rebased PR #35 passed both jobs. Refresh all live PR head/base/mergeability snapshots and present the ordered merge queue for explicit approval.
