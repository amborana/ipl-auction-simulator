# Valuation and franchise bidding intelligence

**Status:** Baseline implementation on `feat/player-valuation-engine`; stacked on the headless kernel PR.  
**Model type:** Deterministic, explainable rules/statistics baseline. No trained ML model is claimed.

## Data flow

1. `getPlayerSeasonHistory(playerId, throughSeason)` supplies Cricsheet-derived IPL season aggregates.
2. `estimatePlayerValue` creates a role-weighted performance index using only seasons up to the requested evaluation season.
3. A separately versioned `SIMULATION_TUNING` calibration converts that index to a simulated game-economy value in integer lakh units.
4. `decideFranchiseBid` combines the global estimate with the franchise's own target role counts, risk tolerance, aggression and purse reserve.
5. The agent emits a proposed next-increment command. It dry-runs the authoritative kernel validator; only the caller can apply the command to mutate auction state.

## Global valuation model

- Batter: runs per match, batting average, strike rate and boundary share.
- Bowler: wickets per match, economy, bowling average and bowling strike rate.
- All-rounder: equal batting/bowling component blend; missing disciplines reduce confidence.
- Wicketkeeper: batting estimate only; confidence is reduced because fielding/keeping impact is not present in Cricsheet batting/bowling aggregates.
- Unclassified: uses available components with a larger confidence penalty.
- Historical seasons are weighted by a configurable recency decay. Future seasons are excluded.
- Sample size, number of seasons and component coverage determine confidence.
- No usable data or insufficient confidence produces no simulated rupee estimate; the model does not invent a precise value.

## Currency and calibration boundary

The model's output is named `simulatedValueLakhs`. Its baseline values and maximum performance premium are game-balance tuning parameters, not trained coefficients or observed IPL market prices. They are not official reserve prices, actual winning bids, expected salaries or guaranteed player worth.

Official reserve price, registration status, nationality and capped status must come from the official auction register. Those fields remain separate from performance estimates. The official IPL 2027 final list is a versioned source record; do not infer that every historical Cricsheet participant is auction-registered.

## Franchise-specific bidding

Each `FranchiseBidderStrategy` is independently configurable and versioned:
- role targets and current role deficit;
- risk tolerance and aggression;
- maximum premiums for need, risk and aggression;
- purse reserve retained for future lots.

The agent's maximum willingness-to-pay is separate from the global estimate. Its budget ceiling is remaining purse less the configured reserve. It proposes only the next legal increment and checks the proposal against the kernel without mutating the auction.

A public rival-demand heuristic uses only visible roster composition, purse, slots and overseas capacity. It is explicitly labelled a heuristic and does not claim access to real IPL franchise strategies or private agent state.

## Current limitations

- This baseline is deterministic and rule-based, not trainable. Learning requires separate training data, reward definitions, policy versioning and multi-seed evaluation.
- No historical auction-price calibration/backtest is implemented. Reserve price is never used as an ability label.
- Official 2027 auction-register ingestion and identity reconciliation are still a separate data task; this model can value historical player-season evidence but cannot make an unregistered/unknown player auction-eligible.
- Fielding, injury, availability, domestic competition data and context-adjusted venue/opposition features are not included.
- Rival-demand estimates are simple public-state heuristics, not probabilistic opponent models.

## Validation coverage

Tests cover role differentiation, recency weighting, future-season leakage, sparse/empty samples, zero denominators, confidence penalties, simulation calibration, purse reserve, value ceilings, strategy differences, rival public-state heuristics, self-bid prevention and kernel command validation.
