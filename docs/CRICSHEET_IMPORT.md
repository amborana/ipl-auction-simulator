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
