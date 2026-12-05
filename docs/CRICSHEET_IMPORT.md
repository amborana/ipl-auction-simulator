# IPL Player Data Import

The prototype's bundled player pool remains fictional until a verified real-player dataset is generated. Do not relabel it as real.

## Cricsheet import

1. Download the IPL JSON archive from [Cricsheet downloads](https://cricsheet.org/downloads/).
2. Extract the JSON match files into a local directory.
3. From the repository root run:

```bash
node scripts/import-cricsheet-ipl.mjs /path/to/extracted/ipl-json
```

On Windows, use a quoted path, for example:

```powershell
node scripts/import-cricsheet-ipl.mjs "D:\\Data\\cricsheet\\ipl"
```

The importer writes `prototype/src/data/ipl-player-seasons.json` with season-by-season appearances, batting runs/balls/fours/sixes/average/strike rate, bowling balls/runs conceded/wickets/average/economy/best figures, batting 50s/100s, and provenance. It does not fabricate roles, nationality, age, batting/bowling style, auction price, or ratings.

## Data quality and licence

- Cricsheet JSON data is published under the Open Data Commons Attribution License 1.0 (ODbL-1.0). Preserve attribution and comply with share-alike obligations where applicable.
- The importer is a first-pass aggregation pipeline. Validate edge cases (super overs, retired hurt, penalty runs, wides/no-balls and player registry aliases) against official scorecards before production.
- The archive's actual season coverage is written into the output; missing seasons remain missing.
- A player-season record is not a full player biography. Supplement roles and biographical fields only from separately reviewed sources, with field-level provenance.
- Do not use CricArcade's player database, images, ratings, source code or derived data.
