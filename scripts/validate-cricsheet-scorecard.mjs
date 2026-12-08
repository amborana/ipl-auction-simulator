#!/usr/bin/env node
/**
 * Spot-check Cricsheet ball-by-ball aggregation against the official IPL 2025
 * opening-match scorecard: KKR v RCB, 22 March 2025.
 * Official reference: https://www.iplt20.com/news/article/tata-ipl-2025-match-01-kkr-v-rcb-match-report
 * Usage: node scripts/validate-cricsheet-scorecard.mjs <extracted-json-directory>
 */
import { readdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { countsAsBallFaced, isBowlerCreditedDismissal, isLegalBowlingDelivery } from "./cricsheet-aggregates.mjs";

const directory = process.argv[2];
if (!directory) throw new Error("Usage: node scripts/validate-cricsheet-scorecard.mjs <extracted-json-directory>");
const files = (await readdir(resolve(directory))).filter((file) => file.toLowerCase().endsWith(".json")).sort();
const candidates = [];
for (const file of files) {
  const match = JSON.parse(await readFile(join(resolve(directory), file), "utf8"));
  const info = match.info ?? {};
  const dateMatches = (info.dates ?? []).includes("2025-03-22");
  const teams = info.teams ?? [];
  if (dateMatches && teams.includes("Kolkata Knight Riders") &&
      teams.some((team) => /Royal Challengers/.test(team))) candidates.push({ file, match });
}
if (candidates.length !== 1) {
  throw new Error("Expected exactly one KKR v RCB match on 2025-03-22; found " + candidates.length);
}

const { match } = candidates[0];
const inningsByTeam = new Map();
for (const innings of match.innings ?? []) {
  if (innings.super_over) continue;
  const batters = new Map();
  const bowlers = new Map();
  let totalRuns = 0;
  let wickets = 0;
  for (const over of innings.overs ?? []) {
    for (const delivery of over.deliveries ?? []) {
      const extras = delivery.extras ?? {};
      const runs = delivery.runs ?? {};
      const batterRuns = Number(runs.batter ?? 0);
      const total = Number(runs.total ?? batterRuns);
      totalRuns += total;
      const batter = batters.get(delivery.batter) ?? { runs: 0, balls: 0 };
      batter.runs += batterRuns;
      if (countsAsBallFaced(extras)) batter.balls += 1;
      batters.set(delivery.batter, batter);

      const bowlerRuns = Math.max(0, total - Number(extras.byes ?? 0) -
        Number(extras.legbyes ?? 0) - Number(extras.penalty ?? 0));
      const bowler = bowlers.get(delivery.bowler) ?? { runs: 0, wickets: 0 };
      bowler.runs += bowlerRuns;
      for (const dismissal of delivery.wickets ?? []) {
        wickets += 1;
        if (isBowlerCreditedDismissal(dismissal.kind)) bowler.wickets += 1;
      }
      bowlers.set(delivery.bowler, bowler);
    }
  }
  inningsByTeam.set(innings.team, { totalRuns, wickets, batters, bowlers });
}

function assertEqual(actual, expected, label) {
  if (actual !== expected) throw new Error(label + ": expected " + expected + ", got " + actual);
}
function findPlayer(map, names) {
  for (const name of names) if (map.has(name)) return map.get(name);
  const normalize = (name) => name.toLowerCase().replace(/[^a-z0-9]/g, "");
  for (const [actualName, value] of map) {
    if (names.some((name) => normalize(name) === normalize(actualName))) return value;
  }
  return undefined;
}
const kkr = inningsByTeam.get("Kolkata Knight Riders");
const rcbEntry = [...inningsByTeam.entries()].find(([team]) => /Royal Challengers/.test(team));
if (!kkr || !rcbEntry) throw new Error("Expected both KKR and RCB innings in the selected match");
const rcb = rcbEntry[1];

assertEqual(kkr.totalRuns, 174, "KKR total");
assertEqual(kkr.wickets, 8, "KKR wickets");
assertEqual(rcb.totalRuns, 177, "RCB total");
assertEqual(rcb.wickets, 3, "RCB wickets");

const expectedBatting = [
  [kkr, ["Ajinkya Rahane", "AM Rahane"], 56, 31],
  [kkr, ["Sunil Narine", "SP Narine"], 44, 26],
  [rcb, ["Virat Kohli", "V Kohli"], 59, 36],
  [rcb, ["Phil Salt", "Philip Salt", "P Salt", "PD Salt"], 56, 31],
  [rcb, ["Rajat Patidar", "R Patidar", "RM Patidar"], 34, 16],
];
for (const [innings, playerAliases, runs, balls] of expectedBatting) {
  const actual = findPlayer(innings.batters, playerAliases);
  const label = playerAliases[0];
  if (!actual) throw new Error("Missing batting entry for " + label + ". Available batters: " + [...innings.batters.keys()].join(", "));
  assertEqual(actual.runs, runs, label + " runs");
  assertEqual(actual.balls, balls, label + " balls faced");
}
for (const [player, wickets, runs] of [
  ["Krunal Pandya", 3, 29],
  ["Josh Hazlewood", 2, 22],
]) {
  const aliases = player === "Krunal Pandya" ? ["Krunal Pandya", "K Pandya", "KH Pandya"] : ["Josh Hazlewood", "J Hazlewood", "JR Hazlewood"];
  const actual = findPlayer(kkr.bowlers, aliases);
  if (!actual) throw new Error("Missing bowling entry for " + player + ". Available bowlers: " + [...kkr.bowlers.keys()].join(", "));
  assertEqual(actual.wickets, wickets, player + " wickets");
  assertEqual(actual.runs, runs, player + " runs conceded");
}
// Independent second-season check: IPL 2024 Final, KKR v SRH (26 May 2024).
// Official report: https://www.iplt20.com/news/article/tata-ipl-2024-final-kkr-vs-srh-match-report
const finalCandidates = [];
for (const file of files) {
  const match = JSON.parse(await readFile(join(resolve(directory), file), "utf8"));
  const info = match.info ?? {};
  if ((info.dates ?? []).includes("2024-05-26") &&
      (info.teams ?? []).includes("Kolkata Knight Riders") &&
      (info.teams ?? []).includes("Sunrisers Hyderabad")) finalCandidates.push(match);
}
if (finalCandidates.length !== 1) {
  throw new Error("Expected exactly one KKR v SRH IPL 2024 Final on 2024-05-26; found " + finalCandidates.length);
}
const finalInnings = new Map();
for (const innings of finalCandidates[0].innings ?? []) {
  if (innings.super_over) continue;
  let totalRuns = 0;
  let wickets = 0;
  const batters = new Map();
  for (const over of innings.overs ?? []) {
    for (const delivery of over.deliveries ?? []) {
      const batterRuns = Number(delivery.runs?.batter ?? 0);
      totalRuns += Number(delivery.runs?.total ?? batterRuns);
      const batter = batters.get(delivery.batter) ?? { runs: 0, balls: 0 };
      batter.runs += batterRuns;
      if (countsAsBallFaced(delivery.extras ?? {})) batter.balls += 1;
      batters.set(delivery.batter, batter);
      wickets += (delivery.wickets ?? []).length;
    }
  }
  finalInnings.set(innings.team, { totalRuns, wickets, batters });
}
const finalKkr = finalInnings.get("Kolkata Knight Riders");
const finalSrh = finalInnings.get("Sunrisers Hyderabad");
if (!finalKkr || !finalSrh) throw new Error("Missing KKR or SRH innings in IPL 2024 Final");
assertEqual(finalSrh.totalRuns, 113, "IPL 2024 Final SRH total");
assertEqual(finalKkr.totalRuns, 114, "IPL 2024 Final KKR total");
assertEqual(finalKkr.wickets, 2, "IPL 2024 Final KKR wickets");
assertEqual(finalSrh.wickets, 10, "IPL 2024 Final SRH wickets");
const venkatesh = findPlayer(finalKkr.batters, ["Venkatesh Iyer", "V Iyer", "VR Iyer"]);
if (!venkatesh) throw new Error("Missing Venkatesh Iyer in IPL 2024 Final scorecard");
assertEqual(venkatesh.runs, 52, "Venkatesh Iyer IPL 2024 Final runs");
assertEqual(venkatesh.balls, 26, "Venkatesh Iyer IPL 2024 Final balls faced");
const gurbaz = findPlayer(finalKkr.batters, ["Rahmanullah Gurbaz", "R Gurbaz"]);
if (!gurbaz) throw new Error("Missing Rahmanullah Gurbaz in IPL 2024 Final scorecard");
assertEqual(gurbaz.runs, 39, "Rahmanullah Gurbaz IPL 2024 Final runs");


/**
 * Rain-affected official-scorecard regressions.
 * 2018 RR v DD: official IPL report documents RR 153/5 (17.5 ov), DD 60/4
 * (6 ov), DLS target 71/6. Source:
 * https://www.iplt20.com/news/article/report-m06-rr-vs-dd
 * 2019 RCB v RR: official IPL report documents RCB 62/7 (5 ov), RR 41/1
 * (3.2 ov), no result. Source:
 * https://www.iplt20.com/news/article/match-report-m49-rcb-vs-rr
 */
async function loadUniqueMatch(date, teamA, teamB) {
  const matches = [];
  for (const file of files) {
    const candidate = JSON.parse(await readFile(join(resolve(directory), file), "utf8"));
    const info = candidate.info ?? {};
    const teams = info.teams ?? [];
    if ((info.dates ?? []).includes(date) && teams.includes(teamA) && teams.includes(teamB)) {
      matches.push(candidate);
    }
  }
  if (matches.length !== 1) {
    throw new Error("Expected exactly one " + date + " " + teamA + " v " + teamB + " fixture; found " + matches.length);
  }
  return matches[0];
}
function summarizeOfficialRegression(match) {
  const result = new Map();
  for (const innings of match.innings ?? []) {
    if (innings.super_over) continue;
    let runs = 0;
    let wickets = 0;
    let legalBalls = 0;
    const batters = new Map();
    const bowlers = new Map();
    for (const over of innings.overs ?? []) {
      for (const delivery of over.deliveries ?? []) {
        const extras = delivery.extras ?? {};
        const deliveryRuns = delivery.runs ?? {};
        const batterRuns = Number(deliveryRuns.batter ?? 0);
        const totalRuns = Number(deliveryRuns.total ?? batterRuns);
        runs += totalRuns;
        const batter = batters.get(delivery.batter) ?? { runs: 0, balls: 0 };
        batter.runs += batterRuns;
        if (countsAsBallFaced(extras)) batter.balls += 1;
        batters.set(delivery.batter, batter);
        const bowler = bowlers.get(delivery.bowler) ?? { runs: 0, wickets: 0, balls: 0 };
        bowler.runs += Math.max(0, totalRuns - Number(extras.byes ?? 0) -
          Number(extras.legbyes ?? 0) - Number(extras.penalty ?? 0));
        if (isLegalBowlingDelivery(extras)) {
          bowler.balls += 1;
          legalBalls += 1;
        }
        for (const dismissal of delivery.wickets ?? []) {
          wickets += 1;
          if (isBowlerCreditedDismissal(dismissal.kind)) bowler.wickets += 1;
        }
        bowlers.set(delivery.bowler, bowler);
      }
    }
    result.set(innings.team, { runs, wickets, legalBalls, batters, bowlers });
  }
  return result;
}
function expectLine(map, playerAliases, expected, fields, label) {
  const line = findPlayer(map, playerAliases);
  const player = playerAliases[0];
  if (!line) throw new Error("Missing " + label + " entry for " + player + ". Available: " + [...map.keys()].join(", "));
  for (const field of fields) assertEqual(line[field], expected[field], label + " " + player + " " + field);
}
const rain2018 = summarizeOfficialRegression(await loadUniqueMatch(
  "2018-04-11", "Rajasthan Royals", "Delhi Daredevils"));
const rr2018 = rain2018.get("Rajasthan Royals");
const dd2018 = rain2018.get("Delhi Daredevils");
if (!rr2018 || !dd2018) throw new Error("Missing innings for IPL 2018 RR v DD rain-shortened fixture");
assertEqual(rr2018.runs, 153, "IPL 2018 RR v DD RR total");
assertEqual(rr2018.wickets, 5, "IPL 2018 RR v DD RR wickets");
assertEqual(rr2018.legalBalls, 107, "IPL 2018 RR v DD RR legal balls");
assertEqual(dd2018.runs, 60, "IPL 2018 RR v DD DD total");
assertEqual(dd2018.wickets, 4, "IPL 2018 RR v DD DD wickets");
assertEqual(dd2018.legalBalls, 36, "IPL 2018 RR v DD DD legal balls");
expectLine(rr2018.batters, ["Ajinkya Rahane", "AM Rahane"], { runs: 45 }, ["runs"], "IPL 2018 batting");
expectLine(rr2018.batters, ["Sanju Samson", "SV Samson"], { runs: 37 }, ["runs"], "IPL 2018 batting");
expectLine(dd2018.batters, ["Rishabh Pant", "RR Pant"], { runs: 20 }, ["runs"], "IPL 2018 batting");
expectLine(dd2018.bowlers, ["Ben Laughlin", "BA Laughlin", "B Laughlin"], { wickets: 2, runs: 20 }, ["wickets", "runs"], "IPL 2018 bowling");
expectLine(rr2018.bowlers, ["Shahbaz Nadeem", "S Nadeem"], { wickets: 2, runs: 34 }, ["wickets", "runs"], "IPL 2018 bowling");

const rain2019 = summarizeOfficialRegression(await loadUniqueMatch(
  "2019-04-30", "Royal Challengers Bangalore", "Rajasthan Royals"));
const rcb2019 = rain2019.get("Royal Challengers Bangalore");
const rr2019 = rain2019.get("Rajasthan Royals");
if (!rcb2019 || !rr2019) throw new Error("Missing innings for IPL 2019 RCB v RR no-result fixture");
assertEqual(rcb2019.runs, 62, "IPL 2019 RCB v RR RCB total");
assertEqual(rcb2019.wickets, 7, "IPL 2019 RCB v RR RCB wickets");
assertEqual(rcb2019.legalBalls, 30, "IPL 2019 RCB v RR RCB legal balls");
assertEqual(rr2019.runs, 41, "IPL 2019 RCB v RR RR total");
assertEqual(rr2019.wickets, 1, "IPL 2019 RCB v RR RR wickets");
assertEqual(rr2019.legalBalls, 20, "IPL 2019 RCB v RR RR legal balls");
expectLine(rcb2019.batters, ["Virat Kohli", "V Kohli"], { runs: 25 }, ["runs"], "IPL 2019 batting");
expectLine(rr2019.batters, ["Sanju Samson", "SV Samson"], { runs: 28 }, ["runs"], "IPL 2019 batting");
expectLine(rcb2019.bowlers, ["Shreyas Gopal", "S Gopal"], { wickets: 3, runs: 12 }, ["wickets", "runs"], "IPL 2019 bowling");
expectLine(rcb2019.bowlers, ["Oshane Thomas", "O Thomas"], { wickets: 2, runs: 6 }, ["wickets", "runs"], "IPL 2019 bowling");

console.log("PASS: official scorecard regressions for IPL 2018 RR v DD DLS rain-shortened match and IPL 2019 RCB v RR rain-abandoned match.");

console.log("PASS: IPL 2025 Match 1 KKR v RCB and IPL 2024 Final KKR v SRH scorecard totals and selected player figures match official IPL reports.");
