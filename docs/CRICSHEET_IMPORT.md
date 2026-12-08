# Real IPL player pool and statistics

The career market now uses real season-scoped IPL player records. The repository includes the 2026 player roster (204 player records with sourced role, franchise and appearances metadata). Batting and bowling aggregates for seasons present in the Cricsheet archive can be generated with the import command below. The checked-in bootstrap file may have empty coverage until the import is run; do not assume every season is available.

## One-command data import

From the `prototype` directory:

```bash
npm run data:import:cricsheet
```

This downloads `https://cricsheet.org/downloads/ipl_json.zip`, extracts the archive to a temporary directory, and writes:

`prototype/src/data/ipl-player-seasons.json`

Restart the Vite dev server after import. The season selector marks seasons with available player records as data-ready. Historical seasons without imported records cannot be started with a fictional fallback.

On Windows, the script uses PowerShell `Expand-Archive`; on macOS/Linux it uses the `unzip` command.

## Included player facts

Per player and season, the importer derives:
- Matches played (including players listed in the match XI who did not face a delivery)
- Franchise membership for each season, retaining multiple teams when a player represented more than one franchise during that season
- Batting innings, runs, balls faced, fours, sixes, average, strike rate, 50s and 100s
- Bowling legal balls, cricket-notation overs (`completed overs.remaining legal balls`, e.g. `0.5` for five legal balls), runs conceded, wickets, average, economy and best innings figures. No-balls and wides do not count as legal bowling balls; no-balls still count as balls faced by the batter, while wides do not.

Super-over deliveries are excluded from the standard IPL season aggregates. Boundary counts exclude non-boundary fours/sixes. Split season labels are normalized using each match’s actual date year (for example, `2007/08` matches are assigned to 2008). This is important for the `2020/21` label: IPL 2020 matches remain in 2020, and IPL 2021 matches remain in 2021 rather than being combined.

## Roles, identity and simulation boundaries

- 2026 player roles and team membership come from the 2026 openIPL player roster and are labelled as sourced metadata.
- For earlier seasons, roles are statistical estimates derived from that season's runs and wickets. If evidence is insufficient, the player is marked `ROLE UNVERIFIED`.
- The Cricsheet match files do not supply reliable age, nationality, batting style or bowling style. These fields remain absent until separately sourced.
- Real season statistics are immutable facts. Simulated market valuations, negotiation preferences and player acceptance behaviour are separate game fields and are labelled as estimates.
- The 2026 roster file is a real participant pool, not a claim that every listed player was available at the historical auction. Historical career pools are filtered to the selected season and never include future-season statistics.

## Sources and licences

- **Cricsheet**: official IPL ball-by-ball JSON archive, [cricsheet.org](https://cricsheet.org/). Cricsheet JSON is licensed under the Open Data Commons Attribution License 1.0 (ODbL-1.0). Preserve attribution and comply with ODbL share-alike obligations for the derived database.
- **2026 roster metadata**: [sachin-dul/openIPL](https://github.com/sachin-dul/openIPL), data licensed CC BY 4.0. Attribution: openIPL, with upstream data derived from Cricsheet. See the source repository's `LICENSE` and `DATA_DICTIONARY.md`.
- The project does not copy CricArcade data, code, images, player ratings or simulation logic.

## CI and local development

The quality-gate workflow imports the Cricsheet archive before typechecking, running the application tests and building the prototype. It audits coverage, player-season identity uniqueness, team membership and the join between the 2026 openIPL roster and Cricsheet registry IDs/names. In the current snapshot, all 202 roster players with listed appearances match Cricsheet registry IDs; two additional openIPL entries have zero appearances and no scorecards, and one Cricsheet-only 2026 player (Mayank Rawat) is retained with Cricsheet provenance and a statistical role estimate. These are reported as reconciliation warnings, not silently dropped. The workflow then uploads the generated player-season JSON and its audit report as an artifact so reviewers can inspect the exact data used by that build. The generated dataset is not committed automatically: a fresh checkout still has the small empty bootstrap file until `npm run data:import:cricsheet` is run locally. This keeps source data regeneration explicit and avoids silently changing the checked-in database during routine builds.

## Validation

The importer is a deterministic aggregation pipeline. The one-command import runs two independent scorecard regressions. IPL 2025 Match 1 (KKR v RCB) checks both team totals, four batter runs/balls-faced lines, and two bowling figures against the [official IPL match report](https://www.iplt20.com/news/article/tata-ipl-2025-match-01-kkr-v-rcb-match-report). The IPL 2024 Final (KKR v SRH) checks both team totals, wickets, and Venkatesh Iyer/Rahmanullah Gurbaz batting figures against the [official IPL final report](https://www.iplt20.com/news/article/tata-ipl-2024-final-kkr-vs-srh-match-report). These are focused regression checks, not a substitute for broad multi-season scorecard validation. Before treating the generated file as a production release, compare additional player-season totals and best bowling figures against official scorecards, especially seasons with rain-shortened matches, player transfers, impact substitutes and incomplete source coverage. The output `coverage` field is authoritative for which seasons were actually present in the archive. The player pool represents season participants, not an official auction-registration or free-agent list; auction eligibility and retained-player status require separate season-specific official data.


## Expanded official scorecard regression matrix

The importer now runs additional official regressions after generating season data:

| Season / fixture | Official outcome | Assertions |
|---|---|---|
| 2018 RR v DD (11 Apr) | RR 153/5 in 17.5 overs; DD 60/4 in 6 overs; DLS target 71 | Innings runs, wickets, legal balls, Rahane/Samson/Pant runs, Laughlin and Nadeem bowling runs/wickets |
| 2019 RCB v RR (30 Apr) | RCB 62/7 in 5 overs; RR 41/1 in 3.2 overs; no result | Innings runs, wickets, legal balls, Kohli/Samson runs, Gopal and Thomas bowling runs/wickets |
| 2024 KKR v SRH Final | Full-innings final | Team totals, wickets and selected batter lines |
| 2025 KKR v RCB Match 1 | Full-innings opening match | Team totals, wickets, selected batter lines and bowling figures |

Official rain-match sources: [IPL 2018 RR v DD](https://www.iplt20.com/news/article/report-m06-rr-vs-dd) and [IPL 2019 RCB v RR](https://www.iplt20.com/news/article/match-report-m49-rcb-vs-rr). The validation deliberately does not attempt to recalculate DLS targets; it verifies the Cricsheet innings data against the official reported result. An abandoned/no-result fixture is still validated as an innings record, not treated as a completed match.

### Trade and replacement attribution

The official [Hardik Pandya and Cameron Green trade notice](https://www.iplt20.com/news/article/hardik-pandya-and-cameron-green-traded-to-mi-and-rcb) is used to reconcile season-scoped records: Hardik's 2023 Gujarat Titans record remains separate from his 2024 Mumbai Indians record; Cameron Green's 2023 Mumbai Indians record remains separate from his 2024 Royal Challengers Bangalore record. The audit fails closed if those expected player-season records are missing or attributed to a different franchise. These are **pre-season trades across seasons**: the 2023 season records retain the pre-trade franchises, and the 2024 season records carry the post-trade franchises. They are not evidence that either player represented two franchises during one season.

Official replacement notices are not treated as proof of match appearances. For example, IPL replacement announcements for 2023 identify replacement contracts, but the scorecard importer must still derive team membership from the match files. No in-season multi-franchise appearance has been asserted without an official match-level record. A replacement who never appears in a Cricsheet match remains a roster/registration fact, not a player-season statistics record.

### Scope and browser testing

This is a headless import/audit pipeline. It changes no UI, browser interaction, or user-facing workflow; therefore Selenium coverage is not applicable to this scope. The existing application Selenium and Playwright suites remain mandatory CI gates and continue to run unchanged. The importer, official fixture selection, and reconciliation are exercised through Node unit/integration tests and the CI import job.


### Trade-name normalization note (2026-12-08)

Cricsheet records Cameron Green's 2024 franchise as **Royal Challengers Bengaluru**, while the official 2023 IPL trade notice uses **Royal Challengers Bangalore**. The audit recognizes these two labels as aliases for the same franchise identity when validating the 2024 record; it preserves the original imported team label in the dataset and report. The validated season records are Cameron Green 2023 Mumbai Indians → 2024 Royal Challengers Bengaluru, and Hardik Pandya 2023 Gujarat Titans → 2024 Mumbai Indians. The passing CI evidence is run [#48056822727](https://github.com/amborana/ipl-auction-simulator/actions/runs/48056822727). PR #48 remains open pending merge.
