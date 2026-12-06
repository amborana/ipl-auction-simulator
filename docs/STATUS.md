# Project Status

**Last updated:** 2026-12-06  
**Current milestone:** Season-aware IPL data, career setup, authoritative auction kernel and deterministic valuation baseline  
**Implementation branch:** `feat/player-valuation-engine`, synchronized through PR #33's updated head; no PR is merged.

## Product and engineering direction
- Internal, non-commercial IPL franchise-management simulator.
- Use real franchise/player identities only where season-specific sources support them; preserve provenance and historical naming.
- No official crests, player photographs or broadcast assets are assumed licensed. Public/commercial distribution remains blocked pending documented rights review.
- Keep domain logic pure TypeScript; UI and persistence are adapters.
- Integer-lakh currency, deterministic seeds, immutable/versioned state transitions and replayable event history.
- Keep official facts separate from simulated valuation, bids and agent decisions.
- No trained ML is claimed until an actual training/evaluation pipeline exists.
- No PR is merged without explicit user approval.

## Current workstreams

| Workstream | Status | Notes |
|---|---|---|
| PR #23 foundation | Ready for review | Current main foundation; CI run 47641020924 green |
| PR #25 career setup UI | Synchronized; fresh CI pending | Reconciled with #23 current head; run 47642492289 in progress |
| PR #28 season-aware player pool | Synchronized; fresh CI pending | Reconciled with updated #25; prior run is historical |
| PR #33 headless auction kernel | Synchronized; fresh CI pending | Reconciled with updated #28; prior run is historical |
| PR #34 valuation and franchise bidding | Synchronized; fresh CI pending | This branch adds role-aware valuation, confidence, simulation calibration and deterministic bidder strategies |
| PR #35 official auction register | Downstream; rebase required | Depends on #34; 282 official entries, 23 exact identity matches, 259 remain REVIEW_REQUIRED |
| PR #31 cricket rules | Separate draft | Stale base and browser E2E selector failure; not a dependency for auction release |
| PR #32 trainable-agent contracts | Separate draft | Stacked on #31; browser E2E selector failure; no actual policy training |
| PR #30 architecture/status docs | Separate draft | Older #28 snapshot; recover unique documentation only |
| PR #17 offline/free-core spike | Superseded | Already an ancestor of #23; do not merge independently |
| PR #19 / #21 | Separate legacy documentation/design | Reconcile unique content; #21 likely superseded by #23/#25 |

## Current implementation boundaries

### Season-aware player pool (#28)
- Season-specific franchise catalogue and sourced participant pool.
- Cricsheet-derived season aggregates and provenance.
- Known audit warnings remain: two zero-appearance roster entries and one Cricsheet-only player.
- Participant history does not establish auction registration, retained status or free-agent eligibility.

### Headless auction kernel (#33)
- Pure, versioned state transitions with integer-lakh purse accounting.
- Registration/nationality fail-closed checks and official-vs-simulated reserve-price distinction.
- Nomination, bidding, lot close, completion, event history and deterministic replay.
- Retention/RTM, accelerated lots, auctioneer timing, ties/withdrawals, overseas fee-cap treatment and full official bid-increment rules remain out of scope.

### Valuation and franchise bidding (#34)
- Deterministic role-aware performance index with recency weighting and confidence.
- No valuation when evidence is insufficient.
- Simulated value remains distinct from official reserve price and historical sale price.
- Franchise-specific deterministic strategies and multi-agent orchestration propose kernel commands; they do not mutate kernel state.
- This is a baseline heuristic, not trained ML, a calibrated auction-price predictor or a model of private franchise intent.

### Official auction register (#35)
- Official 2027 register contains 282 rows.
- Current identity reconciliation has 23 unique exact matches and 259 unresolved rows requiring manual review.
- Do not fuzzy-match or guess identities; preserve unresolved status until human curation.

## Validation and next gates
- #23 run 47641020924 passed its domain, simulation, typecheck, audit and Selenium IndexedDB jobs.
- #25 run 47642492289 is running after synchronization; its result is required before readiness.
- #28, #33 and #34 must each rerun full CI after their parent updates.
- #35 must be rebased after #34 is synchronized and its full import/audit/browser suite rerun.
- For each substantial PR, review correctness/security, domain/data integrity, tests/integration and architecture/maintainability.
- The later auction stack uses Playwright Chromium journeys plus Selenium WebDriver smoke coverage; #23 Selenium IndexedDB tests are a separate scope.
- No branch is merge-ready solely because GitHub reports mergeable. Require current green CI, dependency alignment and resolved blocking review findings.
- No PR is merged without explicit user approval.
