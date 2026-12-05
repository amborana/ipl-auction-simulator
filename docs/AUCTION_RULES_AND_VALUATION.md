# IPL auction rules, player pricing and valuation model

Research baseline: 5 December 2026. This document separates sourced league rules from simulation design choices. It is not a substitute for the complete franchise/player regulations circulated by BCCI.

## Season purse baselines

| Season | Auction purse per franchise | Evidence |
|---|---:|---|
| 2025 | ₹120 Cr | IPL Governing Council announcement |
| 2026 | ₹125 Cr | Official IPL retention table: ₹1,012.45 Cr committed + ₹237.55 Cr available = ₹1,250 Cr across 10 franchises |
| 2027 | ₹130 Cr | Official IPL auction-register table: ₹1,004.40 Cr committed + ₹295.60 Cr available = ₹1,300 Cr across 10 franchises |

The UI must allow a custom purse, but the default should follow the selected season. Older seasons currently use an editable ₹120 Cr simulation default until season-specific official purse history is added; it must not be labelled as verified historical data.

## Sourced squad and match constraints

- Maximum registered squad: 25 players.
- Maximum overseas players in a squad: 8.
- Maximum overseas players in the playing XI: 4.
- No more than 4 overseas players may be on the field at a time under the 2026 playing conditions.
- The 2025-27 cycle includes the Impact Player regulation.
- Match fees are ₹7.5 lakh per playing member per match, including the Impact Player, in addition to contracted salary.
- The 2025-27 regulations allow up to six retentions/RTMs for the 2025 mega-auction, with at most five capped and two uncapped players. Do not apply this mega-auction retention limit to mini-auctions.
- The capped/uncapped reclassification rule for Indian players uses international starting-XI participation in the preceding five calendar years and BCCI central-contract status. This status is season-relative and must not be inferred from IPL appearances alone.

## Base price is not player value

The official 2026 and 2027 auction lists use reserve-price slabs of ₹30L, ₹40L, ₹50L, ₹75L, ₹1Cr, ₹1.25Cr, ₹1.5Cr and ₹2Cr. The official register is the source of an individual player's actual reserve price and auction set. A marquee-set label is a lot-order/grouping designation, not a price band.

Never invent an official reserve price. For seasons where the official auction register is unavailable, the app must label any generated reserve as a **simulated base price**, and the UI must distinguish it from a sourced official base price.

## Player profile fields required

- Nationality/country and overseas eligibility (sourced; associate-nation handling must follow the applicable player regulations).
- Capped/uncapped status with the relevant season and evidence.
- Official base price, auction set and marquee-set membership where an official auction list exists.
- Role and role provenance.
- Recent IPL season aggregates and career/rolling T20 evidence, with source and sample size.
- Availability/registration status for the selected auction pool.
- Market-value estimate, confidence band and a short explanation of the drivers.

The current Cricsheet importer supplies season performance aggregates; it does not supply nationality, capped status, auction registration, reserve price or marquee status. Those must come from an official auction register or a separately documented source. Do not infer nationality from a player's name or infer overseas status from their IPL team.

## Valuation model requirements

Keep these independent:
1. **Official base price**: the reserve price chosen by the registered player in the official auction list.
2. **Estimated market value**: a game estimate, not an official price or a claim about a player's actual worth.
3. **Live bid / winning bid**: the amount teams bid based on the market, their remaining purse, squad gaps and competition.

The market estimate should use a role-aware, recency-weighted evidence model:
- batting: runs, average, strike rate, boundary rate, consistency and innings/sample size;
- bowling: wickets, economy, average, strike rate, phase/role where available;
- all-round value: both batting and bowling contribution without double-counting;
- role scarcity and squad need for each franchise;
- Indian/overseas slot scarcity and eligibility constraints;
- age/development upside only where age is sourced;
- availability, injury/participation status only where reliable data exists;
- form decay/recency, career baseline and uncertainty when data is sparse.

A marquee tag may increase expected auction attention/demand, but must not be a free superstar multiplier. Historical winning prices may be used for calibration only when the auction season and player identity match; never present an estimate as an actual historical sale price.

The bidding engine should model franchise-specific willingness to pay from the player's estimated market value, squad need, role scarcity, purse, remaining slots, overseas slots and rival demand. It must not calculate every rival's maximum bid as a random multiplier of base price.

## Overseas mini-auction fee cap

The 2026 mini-auction applied a maximum overseas player fee of the lower of the highest retention price (₹18 Cr) and the highest bid at the previous mega-auction (₹27 Cr). The player's fee was capped at ₹18 Cr while the winning franchise's purse was debited by the full winning bid; the excess was directed to the BCCI player-welfare fund. Treat this as a season/auction-type rule, not a universal rule for all IPL history. Confirm the 2027 application from the applicable BCCI circular before enforcing it in the 2027 ruleset.

## Sources

- IPL Governing Council, Player Regulations 2025-27: https://www.iplt20.com/news/article/ipl-governing-council-announces-tata-ipl-player-regulations-2025-27
- Official IPL 2026 auction list and reserve-price distribution: https://www.iplt20.com/news/article/tata-ipl-2026-player-auction-list-announced
- Official IPL 2026 retentions, purse totals and squad composition: https://www.iplt20.com/news/article/tata-ipl-2026-player-retentions-announced
- Official IPL 2027 auction list and reserve-price distribution: https://www.iplt20.com/news/article/tata-ipl-2027-player-auction-list-announced
- Official IPL 2027 auction register and franchise purse/slot table: https://www.iplt20.com/news/article/1-220-players-feature-on-auction-register-for-tata-ipl-2027-player-auction
- IPL 2026 Match Playing Conditions (overseas playing-XI and on-field limits): https://documents.iplt20.com/bcci/documents/1774265031558_TATA_IPL_2026_Match_Playing_Conditions.pdf
