# Valuation and franchise bidding intelligence

**Status:** Baseline implementation on `feat/player-valuation-engine`; stacked on the headless kernel PR.  
**Model type:** Deterministic, explainable rules/statistics baseline. No trained ML model is claimed.

## Data flow

1. `getPlayerSeasonHistory(playerId, throughSeason)` supplies Cricsheet-derived IPL season aggregates.
2. `estimatePlayerValue` creates a role-weighted performance index using only seasons up to the requested evaluation season.
3. A separately versioned `SIMULATION_TUNING` calibration converts that index to a simulated game-economy value in integer lakh units.
4. `decideFranchiseBid` combines the global estimate with the franchise's own target role counts, risk tolerance, aggression and purse reserve.
5. The agent emits a proposed next-increment command. It dry-runs the authoritative kernel validator; only the caller can apply the command to mutate auction state. The multi-agent runner rotates first move by lot, lets each strategy propose/pass until a full cycle of passes closes the lot, and records the decision trace.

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

Official reserve price, registration status, nationality and capped status must come from the official auction register. Those fields remain separate from performance estimates. The official IPL 2027 final list is a versioned source record; do not infer that every historical Cricsheet participant is auction-registered. The BCCI/official IPL final list was published on 3 December 2026 and contains 282 players with country, specialism, capped/uncapped/associate status, auction set and reserve price: [official auction-list PDF](https://www.iplt20.com/cms/files/jot2qw8s50z1/1C2rzkzPKzoAooxX6DUxJ2/98f575a1549feb25c4834476e1cfd4cb/TATA_IPL_2027_Auction_List_3rd_December.pdf). This PR does not yet import that register; structured extraction and identity reconciliation remain a separate gate.

## Franchise-specific bidding

Each `FranchiseBidderStrategy` is independently configurable and versioned:
- role targets and current role deficit;
- risk tolerance and aggression;
- maximum premiums for need, risk and aggression;
- purse reserve retained for future lots.

The agent's maximum willingness-to-pay is separate from the global estimate. Its budget ceiling is remaining purse less the configured reserve. It proposes only the next legal increment and checks the proposal against the kernel without mutating the auction.

A public rival-demand heuristic uses only visible roster composition, purse, slots and overseas capacity. It is explicitly labelled a heuristic and does not claim access to real IPL franchise strategies or private agent state.

## Multi-agent orchestration\n\n`runAgentAuction` runs one independently configured strategy per franchise over a nomination order. It is deterministic for the same initial state, strategies and estimates. It records accepted bids and passes, closes unbid lots as unsold, and returns an incomplete result if minimum squad requirements are not met. It does not train agents or claim real franchise strategy.\n\n## Current limitations

- This baseline is deterministic and rule-based, not trainable. Learning requires separate training data, reward definitions, policy versioning and multi-seed evaluation.
- No historical auction-price calibration/backtest is implemented. Reserve price is never used as an ability label.
- Official 2027 auction-register ingestion and identity reconciliation are still a separate data task; this model can value historical player-season evidence but cannot make an unregistered/unknown player auction-eligible.
- Fielding, injury, availability, domestic competition data and context-adjusted venue/opposition features are not included.
- Rival-demand estimates are simple public-state heuristics, not probabilistic opponent models.

## Validation coverage

Tests cover role differentiation, recency weighting, future-season leakage, sparse/empty samples, zero denominators, confidence penalties, simulation calibration, purse reserve, value ceilings, strategy differences, rival public-state heuristics, self-bid prevention and kernel command validation.
