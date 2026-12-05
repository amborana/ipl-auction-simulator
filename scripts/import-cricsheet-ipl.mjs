#!/usr/bin/env node
/**
 * Build season-scoped IPL player aggregates from Cricsheet's IPL JSON archive.
 *
 * Download the IPL JSON archive from https://cricsheet.org/downloads/ and extract it first.
 * Usage: node scripts/import-cricsheet-ipl.mjs <extracted-json-directory>
 *
 * The output contains source player identifiers and factual match aggregates only.
 * Player roles, nationality, age, styles, ratings and auction prices are not inferred.
 */
import { readdir, readFile, mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const inputDir = process.argv[2];
if (!inputDir) {
  console.error("Usage: node scripts/import-cricsheet-ipl.mjs <extracted-json-directory>");
  process.exit(1);
}

const sourceUrl = "https://cricsheet.org/downloads/";
const retrievedAt = new Date().toISOString();
const files = (await readdir(resolve(inputDir))).filter((name) => name.toLowerCase().endsWith(".json")).sort();
if (files.length === 0) throw new Error("No JSON match files found in the supplied directory.");

const seasons = new Map();
const nonBowlerDismissals = new Set(["run out", "retired hurt", "obstructing the field", "retired out", "handled the ball"]);
const playerNameById = new Map();

for (const file of files) {
  const match = JSON.parse(await readFile(join(resolve(inputDir), file), "utf8"));
  const info = match.info ?? {};
  const dates = info.dates ?? [];
  const seasonValue = info.season ?? (dates[0] ? Number(String(dates[0]).slice(0, 4)) : null);
  const season = Number(String(seasonValue).slice(0, 4));
  if (!Number.isInteger(season) || season < 2008 || season > 2100) continue;

  const playerIds = info.registry?.people ?? {};
  const nameToId = new Map();
  for (const [name, id] of Object.entries(playerIds)) {
    nameToId.set(name, id);
    playerNameById.set(id, name);
  }

  if (!seasons.has(season)) seasons.set(season, new Map());
  const players = seasons.get(season);
  const appeared = new Set();
  const ensure = (name) => {
    const id = nameToId.get(name) ?? `name:${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
    if (!players.has(id)) players.set(id, {
      playerId: id, name, season, matches: 0,
      batting: { runs: 0, balls: 0, fours: 0, sixes: 0, dismissals: 0 },
      bowling: { balls: 0, runsConceded: 0, wickets: 0 },
      source: { name: "Cricsheet IPL JSON", url: sourceUrl, licence: "ODbL-1.0", retrievedAt },
    });
    return players.get(id);
  };

  for (const innings of match.innings ?? []) {
    for (const over of innings.overs ?? []) {
      for (const delivery of over.deliveries ?? []) {
        const batter = delivery.batter;
        const bowler = delivery.bowler;
        const nonStriker = delivery.non_striker;
        [batter, bowler, nonStriker].filter(Boolean).forEach((name) => appeared.add(name));
        const batterStats = ensure(batter);
        const bowlerStats = ensure(bowler);
        const runs = delivery.runs ?? {};
        const extras = delivery.extras ?? {};
        const batterRuns = Number(runs.batter ?? 0);
        const totalRuns = Number(runs.total ?? batterRuns);
        const isWide = Number(extras.wides ?? 0) > 0;
        const isNoBall = Number(extras.noballs ?? extras.no_balls ?? 0) > 0;

        inningsBatters.add(batter);\n        inningsBattingRuns.set(batter, (inningsBattingRuns.get(batter) ?? 0) + batterRuns);\n        batterStats.batting.runs += batterRuns;
        if (!isWide) batterStats.batting.balls += 1;
        if (batterRuns === 4) batterStats.batting.fours += 1;
        if (batterRuns === 6) batterStats.batting.sixes += 1;

        if (!isWide && !isNoBall) bowlerStats.bowling.balls += 1;
        const bowlerConceded = totalRuns
          - Number(extras.byes ?? 0)
          - Number(extras.legbyes ?? 0)
          - Number(extras.penalty ?? 0);
        bowlerStats.bowling.runsConceded += Math.max(0, bowlerConceded);\n        const bowlingFigure = inningsBowlingFigures.get(bowler) ?? { runs: 0, wickets: 0 };\n        bowlingFigure.runs += Math.max(0, bowlerConceded);\n        inningsBowlingFigures.set(bowler, bowlingFigure);

        for (const wicket of delivery.wickets ?? []) {
          const out = ensure(wicket.player_out);
          if (!nonBowlerDismissals.has(String(wicket.kind ?? "").toLowerCase())) {\n            bowlerStats.bowling.wickets += 1;\n            inningsBowlingFigures.get(bowler).wickets += 1;\n          }
          if (!["retired hurt", "obstructing the field"].includes(String(wicket.kind ?? "").toLowerCase())) {
            out.batting.dismissals += 1;
          }
        }
      }
    }
  }
  for (const name of appeared) ensure(name).matches += 1;
}

const records = [...seasons.values()].flatMap((players) => [...players.values()])
  .sort((a, b) => a.season - b.season || a.name.localeCompare(b.name));
const output = {
  datasetVersion: 1,
  generatedAt: retrievedAt,
  source: { name: "Cricsheet", url: sourceUrl, licence: "Open Data Commons Attribution License 1.0 (ODbL-1.0)" },
  coverage: [...new Set(records.map((record) => record.season))].sort((a, b) => a - b),
  playerSeasonRecords: records.map((record) => ({
    ...record,
    batting: {
      ...record.batting,
      average: record.batting.dismissals ? Number((record.batting.runs / record.batting.dismissals).toFixed(2)) : null,
      strikeRate: record.batting.balls ? Number((record.batting.runs * 100 / record.batting.balls).toFixed(2)) : null,
    },
    bowling: {
      ...record.bowling,
      overs: Number((record.bowling.balls / 6).toFixed(1)),
      economy: record.bowling.balls ? Number((record.bowling.runsConceded * 6 / record.bowling.balls).toFixed(2)) : null,
      average: record.bowling.wickets ? Number((record.bowling.runsConceded / record.bowling.wickets).toFixed(2)) : null,
    },
  })),
};
const outputDir = resolve("prototype/src/data");
await mkdir(outputDir, { recursive: true });
await writeFile(join(outputDir, "ipl-player-seasons.json"), JSON.stringify(output, null, 2) + "\n");
console.log(`Imported ${records.length} player-season records across ${output.coverage.length} seasons.`);
console.log("Review source coverage and validate aggregates against official scorecards before release.");
