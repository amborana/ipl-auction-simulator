#!/usr/bin/env node
/**
 * Build season-scoped IPL player aggregates from Cricsheet's IPL JSON archive.
 * Download https://cricsheet.org/downloads/ipl_json.zip, extract it, then run:
 * node scripts/import-cricsheet-ipl.mjs <extracted-json-directory>
 *
 * Player roles, nationality, age, styles, ratings and auction prices are not inferred.
 */
import { readdir, readFile, mkdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { countsAsBallFaced, formatCricketOvers, isBowlerCreditedDismissal, isLegalBowlingDelivery } from "./cricsheet-aggregates.mjs";

const inputDir = process.argv[2];
if (!inputDir) {
  console.error("Usage: node scripts/import-cricsheet-ipl.mjs <extracted-json-directory>");
  process.exit(1);
}

const sourceUrl = "https://cricsheet.org/downloads/ipl_json.zip";
const retrievedAt = new Date().toISOString();
const files = (await readdir(resolve(inputDir))).filter((name) => name.toLowerCase().endsWith(".json")).sort();
if (files.length === 0) throw new Error("No JSON match files found in the supplied directory.");

const seasons = new Map();

function normalizeSeason(value, dates) {
  const text = String(value ?? "");
  if (text.includes("/")) {
    const firstDate = Array.isArray(dates) ? dates[0] : dates;
    const dateYear = Number(String(firstDate ?? "").slice(0, 4));
    if (Number.isInteger(dateYear) && dateYear >= 2008 && dateYear <= 2100) return dateYear;
    const second = text.split("/")[1] ?? "";
    return Number(second.length === 2 ? "20" + second : second);
  }
  return Number(text.slice(0, 4));
}

for (const file of files) {
  const match = JSON.parse(await readFile(join(resolve(inputDir), file), "utf8"));
  const info = match.info ?? {};
  const season = normalizeSeason(info.season ?? info.dates?.[0], info.dates);
  if (!Number.isInteger(season) || season < 2008 || season > 2100) continue;

  const nameToId = new Map(Object.entries(info.registry?.people ?? {}).map(([name, id]) => [name, id]));
  if (!seasons.has(season)) seasons.set(season, new Map());
  const players = seasons.get(season);
  const appeared = new Set();

  const ensure = (name) => {
    if (!name) return null;
    const id = nameToId.get(name) ?? "name:" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    if (!players.has(id)) players.set(id, {
      playerId: id,
      name,
      season,
      matches: 0,
      teams: [],
      batting: { runs: 0, balls: 0, fours: 0, sixes: 0, dismissals: 0, innings: 0, fifties: 0, hundreds: 0 },
      bowling: { balls: 0, runsConceded: 0, wickets: 0, bestFigures: null },
      source: { name: "Cricsheet IPL JSON", url: sourceUrl, licence: "ODbL-1.0", retrievedAt },
    });
    return players.get(id);
  };

  for (const [teamName, teamPlayers] of Object.entries(info.players ?? {})) {
    for (const playerName of teamPlayers ?? []) {
      appeared.add(playerName);
      const player = ensure(playerName);
      if (player && !player.teams.includes(teamName)) player.teams.push(teamName);
    }
  }

  for (const innings of match.innings ?? []) {
    if (innings.super_over) continue;
    const inningsBattingRuns = new Map();
    const inningsBatters = new Set();
    const inningsBowlingFigures = new Map();

    for (const over of innings.overs ?? []) {
      for (const delivery of over.deliveries ?? []) {
        const batter = delivery.batter;
        const bowler = delivery.bowler;
        const nonStriker = delivery.non_striker;
        [batter, bowler, nonStriker].filter(Boolean).forEach((name) => appeared.add(name));

        const batterStats = ensure(batter);
        const bowlerStats = ensure(bowler);
        if (!batterStats || !bowlerStats) continue;
        const runs = delivery.runs ?? {};
        const extras = delivery.extras ?? {};
        const batterRuns = Number(runs.batter ?? 0);
        const totalRuns = Number(runs.total ?? batterRuns);

        inningsBatters.add(batter);
        // Both players are at the crease for this delivery. A non-striker can
        // finish an innings without facing a ball (for example, a chase ends
        // on an extra), and that still counts as a batting innings.
        if (nonStriker) inningsBatters.add(nonStriker);
        inningsBattingRuns.set(batter, (inningsBattingRuns.get(batter) ?? 0) + batterRuns);
        batterStats.batting.runs += batterRuns;
        if (countsAsBallFaced(extras)) batterStats.batting.balls += 1;
        if (batterRuns === 4 && !runs.non_boundary) batterStats.batting.fours += 1;
        if (batterRuns === 6 && !runs.non_boundary) batterStats.batting.sixes += 1;

        if (isLegalBowlingDelivery(extras)) bowlerStats.bowling.balls += 1;
        const bowlerConceded = Math.max(0,
          totalRuns - Number(extras.byes ?? 0) - Number(extras.legbyes ?? 0) - Number(extras.penalty ?? 0));
        bowlerStats.bowling.runsConceded += bowlerConceded;
        const bowlingFigure = inningsBowlingFigures.get(bowler) ?? { runs: 0, wickets: 0 };
        bowlingFigure.runs += bowlerConceded;
        inningsBowlingFigures.set(bowler, bowlingFigure);

        for (const wicket of delivery.wickets ?? []) {
          if (wicket.player_out) {
            inningsBatters.add(wicket.player_out);
            if (!inningsBattingRuns.has(wicket.player_out)) inningsBattingRuns.set(wicket.player_out, 0);
          }
          const out = ensure(wicket.player_out);
          const dismissal = String(wicket.kind ?? "").toLowerCase();
          if (isBowlerCreditedDismissal(dismissal)) {
            bowlerStats.bowling.wickets += 1;
            inningsBowlingFigures.get(bowler).wickets += 1;
          }
          if (dismissal !== "retired hurt" && out) {
            out.batting.dismissals += 1;
          }
        }
      }
    }

    for (const name of inningsBatters) {
      const batter = ensure(name);
      if (!batter) continue;
      batter.batting.innings += 1;
      const score = inningsBattingRuns.get(name) ?? 0;
      if (score >= 100) batter.batting.hundreds += 1;
      else if (score >= 50) batter.batting.fifties += 1;
    }

    for (const [name, figures] of inningsBowlingFigures) {
      const bowling = ensure(name)?.bowling;
      if (!bowling) continue;
      const best = bowling.bestFigures;
      if (!best || figures.wickets > best.wickets ||
        (figures.wickets === best.wickets && figures.runs < best.runs)) {
        bowling.bestFigures = { wickets: figures.wickets, runs: figures.runs };
      }
    }
  }

  for (const name of appeared) {
    const player = ensure(name);
    if (player) player.matches += 1;
  }
}

const records = [...seasons.values()].flatMap((players) => [...players.values()])
  .sort((a, b) => a.season - b.season || a.name.localeCompare(b.name));
for (const record of records) record.teams.sort((a, b) => a.localeCompare(b));
const output = {
  datasetVersion: 1,
  generatedAt: retrievedAt,
  source: {
    name: "Cricsheet",
    url: sourceUrl,
    licence: "Open Data Commons Attribution License 1.0 (ODbL-1.0)",
  },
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
      overs: formatCricketOvers(record.bowling.balls),
      economy: record.bowling.balls ? Number((record.bowling.runsConceded * 6 / record.bowling.balls).toFixed(2)) : null,
      average: record.bowling.wickets ? Number((record.bowling.runsConceded / record.bowling.wickets).toFixed(2)) : null,
    },
  })),
};

const outputDir = fileURLToPath(new URL("../prototype/src/data/", import.meta.url));
const outputPath = process.env.CRICSHEET_OUTPUT_PATH
  ? resolve(process.env.CRICSHEET_OUTPUT_PATH)
  : join(outputDir, "ipl-player-seasons.json");
await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, JSON.stringify(output, null, 2) + "\n");
console.log("Imported " + records.length + " player-season records across " + output.coverage.length + " seasons.");
console.log("Review source coverage and validate aggregates against official scorecards before release.");
