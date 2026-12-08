# IPL auction rules evidence matrix

**Status:** Research baseline; not an implementation specification yet  
**Last reviewed:** 8 December 2026  
**Rule principle:** A rule is season-scoped. Do not reuse a value or procedure across seasons unless an authoritative source explicitly carries it forward.

## Evidence register

| Area | Season / scope | Evidence currently available | Implementation treatment |
|---|---|---|---|
| Mega-auction retention / RTM allowance | 2025–2027 player-regulation cycle | IPL Governing Council media advisory dated 28 Sep 2024 says franchises may retain a total of six existing-squad players through retention and/or RTM; maximum five capped and maximum two uncapped. [Official IPL advisory](https://www.iplt20.com/news/article/ipl-governing-council-announces-tata-ipl-player-regulations-2025-27) | Verified for the stated 2025–27 cycle and Big Auction context. Encode only with explicit auction-format and season scope. |
| Salary-cap components | 2025–2027 cycle | Same official advisory states total salary cap includes auction purse, incremental performance pay and match fees; total cap figures are ₹146 crore (2025), ₹151 crore (2026), ₹157 crore (2027). | Keep auction purse, contracted salary, performance pay and match fees as distinct ledger concepts. Do not debit every component from auction purse unless rules explicitly say so. |
| Match fee | 2025–2027 cycle | Official advisory introduces ₹7.5 lakh per playing member per match, including Impact Player, in addition to contracted amount. | Model as a separate season-rule-controlled payment obligation, not auction bid price. |
| IPL 2027 retention snapshot / purse | 2027 | Official IPL retention advisory dated 18 Nov 2026 lists 184 retained players (55 overseas), 66 available squad slots (25 overseas), ₹1,002.05 crore spent and ₹297.95 crore combined purse remaining. It also publishes franchise-level player counts, overseas counts, purse and slots. [Official IPL 2027 retentions](https://www.iplt20.com/news/article/tata-ipl-2027-player-retentions-announced) | Use as a source-backed 2027 mini-auction opening-state fixture. Keep this distinct from the 2025–27 Big Auction six-player retention/RTM allowance; do not infer mini-auction RTM rights from the retention snapshot. |
| IPL 2026 retention snapshot / purse | 2026 | Official IPL retention announcement dated 15 Nov 2025 publishes all franchise squad sizes, overseas counts, total money spent, remaining salary cap, player slots and overseas slots. It reports 173 retained players, 77 player slots, ₹237.55 crore combined purse available and maximum 25-player squads. [Official IPL 2026 retentions](https://www.iplt20.com/news/article/tata-ipl-2026-player-retentions-announced) | Use as a source-backed reconciliation fixture for 2026 roster/purse snapshots. Do not infer a generic mini-auction RTM rule from this table. |
| IPL 2025 retention snapshot | 2025 | Official IPL retention announcement dated 1 Nov 2024 publishes retained players and team-wise purse/slots. It reports ₹120 crore mega-auction purse and the six-player retention/RTM cycle. [Official IPL 2025 retentions](https://www.iplt20.com/news/article/tata-ipl-2025-player-retentions-list-announced) | Use as a source-backed regression fixture for 2025 retention/purse state. |
| Overseas playing-XI limit | Match playing conditions effective from 1 Mar 2024 | Official IPL 2026 Match Playing Conditions say no more than four overseas players may be named in the starting XI or on field at any time. [Official IPL 2026 Match Playing Conditions PDF](https://documents.iplt20.com/bcci/documents/1774265031558_TATA_IPL_2026_Match_Playing_Conditions.pdf) | Match eligibility constraint; do not confuse with squad limit or auction retention cap. Confirm player-regulation definition of overseas status separately. |
| Bid increments / bid ladder | All seasons | No authoritative season-specific auctioneer increment schedule has yet been added to this register. | **Unverified.** Do not hardcode a purported IPL-wide increment ladder. Preserve current configured simulation behavior as an explicitly labelled assumption until official evidence is found. |
| RTM mechanics in each auction format | 2025 mega auction vs 2026/2027 mini auctions | The official 2025–27 advisory establishes six combined retention/RTM slots for its Big Auction cycle. The 2026 retention announcement is a mini-auction squad snapshot, not a complete procedural rulebook. | Mega-auction retention rules are verified as above. Mini-auction RTM availability and detailed RTM bid/raise sequence remain **unverified from primary source** in this register. |
| Accelerated lots, unsold recall, lot order | All seasons | No authoritative detailed auction procedure document is currently recorded here. | **Unverified.** Keep implementation configurable and mark assumptions. |
| Auction clock, tie, withdrawal and auctioneer authority | All seasons | No authoritative procedural source currently recorded here. | **Unverified.** Do not represent current timer/tie behavior as official IPL procedure. |
| Final auction list / reserve-price distribution | 2027 | Official IPL media advisory dated 3 Dec 2026 confirms 282 final auction players (208 Indian, 74 overseas), 66 available squad slots including 25 overseas, and reserve-price bands of ₹200L (25 players), ₹150L (7), ₹125L (2), ₹100L (16), ₹75L (26), ₹50L (6), ₹40L (4), and ₹30L (196). [Official IPL 2027 auction list](https://www.iplt20.com/news/article/tata-ipl-2027-player-auction-list-announced) | Verified as a 2027 auction-pool snapshot and reserve-price distribution. Treat reserve prices as per-player auction registration facts, not bid increments or salary-cap rules. Use as a data-validation fixture; do not infer procedural rules from the list. |
| Overseas player auction-fee cap / settlement | 2025–2027 cycle | Secondary reporting describes a mini-auction cap tied to the lower of the highest retention price and highest mega-auction price; this exact calculation is not yet backed here by a primary official regulation document. | **Not verified.** Do not implement as official rule until the primary IPL/BCCI regulation or official notice is located and archived. |
| Trade windows / package mechanics | Season-specific | No complete primary-source trade regulation matrix is attached to this register. | Trading engine must be ruleset-gated; unsupported deal forms/windows fail closed. See issue #49. |

## Required research follow-up

- Obtain the complete primary IPL/BCCI player regulations and auction operating procedures for each supported season, not just media summaries.
- Record publication date, effective season, official URL, document version and relevant page/section for every procedural rule.
- Confirm bid increments, tie/withdrawal, auctioneer controls, accelerated-round mechanics, unsold recall and overseas mini-auction fee cap from primary sources.
- Confirm whether mini-auction RTM is available in each season from a primary source; do not extrapolate from the mega-auction rules.
- Convert each verified rule into season-specific domain configuration and boundary tests.
- Add a provenance-backed ruleset regression fixture for each supported auction format.

## Sources

1. [IPL Governing Council — TATA IPL Player Regulations 2025–27 (28 Sep 2024)](https://www.iplt20.com/news/article/ipl-governing-council-announces-tata-ipl-player-regulations-2025-27)
2. [IPL — TATA IPL 2025 Player Retentions (1 Nov 2024)](https://www.iplt20.com/news/article/tata-ipl-2025-player-retentions-list-announced)
3. [IPL — TATA IPL 2026 Player Retentions (15 Nov 2025)](https://www.iplt20.com/news/article/tata-ipl-2026-player-retentions-announced)
4. [IPL — TATA IPL 2026 Match Playing Conditions PDF](https://documents.iplt20.com/bcci/documents/1774265031558_TATA_IPL_2026_Match_Playing_Conditions.pdf)
5. [IPL — TATA IPL 2027 Player Auction List (3 Dec 2026)](https://www.iplt20.com/news/article/tata-ipl-2027-player-auction-list-announced)
6. [IPL — TATA IPL 2027 Player Retentions (18 Nov 2026)](https://www.iplt20.com/news/article/tata-ipl-2027-player-retentions-announced)

This matrix is a research baseline, not proof that the current engine implements all listed rules. Every unresolved item remains explicitly unverified.


**Important 2027 ledger distinction:** The official 2027 retention table's franchise-level spend plus remaining purse totals ₹1,300 crore across ten franchises (₹130 crore per franchise on average). This is the auction-purse ledger reflected by that table. It must not be confused with the ₹157 crore 2027 total salary-cap envelope in the 2025–27 regulations, which also includes incremental performance pay and match fees. Model auction purse and total salary-cap components as separate ledgers; do not expose ₹157 crore as the ordinary auction bid purse.
