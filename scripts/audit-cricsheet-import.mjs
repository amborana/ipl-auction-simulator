#!/usr/bin/env node
/**
 * Validate the generated Cricsheet player-season dataset and print a compact audit.
 * Usage: node scripts/audit-cricsheet-import.mjs <path-to-ipl-player-seasons.json>
 */
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const input = process.argv[2];
if (!input) throw new Error("Usage: node scripts/audit-cricsheet-import.mjs <dataset.json>");
const dataset = JSON.parse(await readFile(resolve(input), "utf8"));
const errors = [];
const warnings = [];
const records = dataset.playerSeasonRecords ?? [];
const seasons = [...new Set(records.map((r) => r.season))].sort((a, b) => a - b);
const counts = new Map();
const playerIds = new Set();
let multiTeamRecords = 0;
let missingTeamRecords = 0;
let missingRegistryIds = 0;
let unknownRoleInputs = 0;

if (dataset.source?.licence !== "Open Data Commons Attribution License 1.0 (ODbL-1.0)") {
  errors.push("Dataset source licence is missing or unexpected.");
}
if (!Array.isArray(dataset.coverage) || dataset.coverage.join(",") !== seasons.join(",")) {
  errors.push("coverage must exactly match seasons represented by playerSeasonRecords.");
}
for (const record of records) {
  const key = record.season + ":" + record.playerId;
  if (!Number.isInteger(record.season) || record.season < 2008 || record.season > 2100) errors.push("Invalid season: " + key);
  if (!record.playerId || !record.name) errors.push("Missing player identity: " + key);
  if (playerIds.has(key)) errors.push("Duplicate player-season identity: " + key);
  playerIds.add(key);
  counts.set(record.season, (counts.get(record.season) ?? 0) + 1);
  if (!Array.isArray(record.teams) || record.teams.length === 0) missingTeamRecords += 1;
  else {
    if (new Set(record.teams).size !== record.teams.length) errors.push("Duplicate team membership for " + key);
    if (record.teams.length > 1) multiTeamRecords += 1;
  }
  if (String(record.playerId).startsWith("name:")) missingRegistryIds += 1;
  if (!Number.isFinite(record.matches) || record.matches < 0) errors.push("Invalid matches: " + key);
  const batting = record.batting ?? {};
  const bowling = record.bowling ?? {};
  for (const field of ["runs", "balls", "fours", "sixes", "dismissals", "innings"]) {
    if (!Number.isFinite(batting[field]) || batting[field] < 0) errors.push("Invalid batting " + field + ": " + key);
  }
  for (const field of ["balls", "runsConceded", "wickets"]) {
    if (!Number.isFinite(bowling[field]) || bowling[field] < 0) errors.push("Invalid bowling " + field + ": " + key);
  }
  if (batting.dismissals > batting.innings) warnings.push("Dismissals exceed innings: " + key);
  if (batting.fours * 4 + batting.sixes * 6 > batting.runs) warnings.push("Boundary runs exceed batting runs: " + key);
  if (typeof bowling.overs !== "string" || !/^\d+\.[0-5]$/.test(bowling.overs)) errors.push("Invalid cricket-notation overs: " + key);
  if (!record.source?.url || record.source?.licence !== "ODbL-1.0") errors.push("Missing record provenance: " + key);
}
const rosterUrl = new URL("../prototype/src/data/ipl-2026-player-pool.json", import.meta.url);
const roster = JSON.parse(await readFile(rosterUrl, "utf8"));
const rosterPlayers = roster.players ?? [];
const records2026 = records.filter((record) => record.season === 2026);
const records2026ById = new Set(records2026.map((record) => record.playerId));
const records2026ByName = new Set(records2026.map((record) => record.name.trim().toLowerCase()));
const rosterMatchedById = rosterPlayers.filter((player) => records2026ById.has(player.id)).length;
const rosterMatchedByName = rosterPlayers.filter((player) =>
  !records2026ById.has(player.id) && records2026ByName.has(player.displayName.trim().toLowerCase())).length;
const rosterUnmatchedWithAppearances = rosterPlayers
  .filter((player) => Number(player.matches) > 0 &&
    !records2026ById.has(player.id) && !records2026ByName.has(player.displayName.trim().toLowerCase()))
  .map((player) => ({ id: player.id, name: player.displayName, matches: player.matches }));
const rosterUnmatchedWithoutAppearances = rosterPlayers
  .filter((player) => Number(player.matches) === 0 &&
    !records2026ById.has(player.id) && !records2026ByName.has(player.displayName.trim().toLowerCase()))
  .map((player) => ({ id: player.id, name: player.displayName }));
const recordsNotInRoster = records2026
  .filter((record) => !rosterPlayers.some((player) =>
    player.id === record.playerId || player.displayName.trim().toLowerCase() === record.name.trim().toLowerCase()))
  .map((record) => ({ id: record.playerId, name: record.name }));
if (rosterUnmatchedWithAppearances.length) {
  errors.push(rosterUnmatchedWithAppearances.length + " 2026 roster players with appearances have no Cricsheet identity/statistics match.");
}
if (recordsNotInRoster.length) warnings.push(recordsNotInRoster.length + " 2026 Cricsheet records do not match the openIPL roster.");
if (rosterUnmatchedWithoutAppearances.length) {
  warnings.push(rosterUnmatchedWithoutAppearances.length + " 2026 roster players have zero listed appearances and no scorecard record.");
}

/*
 * Official pre-season trade reconciliation. These records intentionally live
 * in different seasons/franchises: they must never be merged into one
 * player-season or treated as an in-season multi-franchise appearance.
 * Official source: https://www.iplt20.com/news/article/hardik-pandya-and-cameron-green-traded-to-mi-and-rcb
 */
function exactPlayerSeason(name, aliases, season) {
  const acceptedNames = new Set([name, ...aliases].map((value) => value.trim().toLowerCase()));
  const matches = records.filter((record) =>
    record.season === season && acceptedNames.has(record.name.trim().toLowerCase()));
  if (matches.length > 1) errors.push("Ambiguous player-season identity for " + name + " in " + season + ".");
  return matches.length === 1 ? matches[0] : null;
}
// Franchise names are not stable identifiers: Cricsheet uses the Bengaluru
// spelling while the official 2023 trade notice uses Bangalore.
const franchiseAliases = {
  "royal challengers bangalore": ["royal challengers bengaluru"],
};
function hasFranchise(teams, expected) {
  const accepted = new Set([expected, ...(franchiseAliases[expected.toLowerCase()] ?? [])]
    .map((value) => value.trim().toLowerCase()));
  return (teams ?? []).some((team) => accepted.has(team.trim().toLowerCase()));
}
// Cricsheet uses scorecard-style abbreviated display names in its registry.
const hardikAliases = ["HH Pandya", "H Pandya", "Hardik Himanshu Pandya"];
const greenAliases = ["C Green", "Cameron Donald Green"];
const hardik2023 = exactPlayerSeason("Hardik Pandya", hardikAliases, 2023);
const hardik2024 = exactPlayerSeason("Hardik Pandya", hardikAliases, 2024);
const green2023 = exactPlayerSeason("Cameron Green", greenAliases, 2023);
const green2024 = exactPlayerSeason("Cameron Green", greenAliases, 2024);
if (!hardik2023) errors.push("Missing Cricsheet Hardik Pandya 2023 player-season record for official trade reconciliation.");
if (!hardik2024) errors.push("Missing Cricsheet Hardik Pandya 2024 player-season record for official trade reconciliation.");
if (!green2023) errors.push("Missing Cricsheet Cameron Green 2023 player-season record for official trade reconciliation.");
if (!green2024) errors.push("Missing Cricsheet Cameron Green 2024 player-season record for official trade reconciliation.");
const tradeReconciliation = {
  sourceUrl: "https://www.iplt20.com/news/article/hardik-pandya-and-cameron-green-traded-to-mi-and-rcb",
  classification: "PRE_SEASON_TRADE_NOT_IN_SEASON_MULTI_FRANCHISE_APPEARANCE",
  cases: [
    { player: "Hardik Pandya", fromSeason: 2023, fromTeam: "Gujarat Titans", toSeason: 2024, toTeam: "Mumbai Indians",
      sourceRecordTeams: { 2023: hardik2023?.teams ?? null, 2024: hardik2024?.teams ?? null } },
    { player: "Cameron Green", fromSeason: 2023, fromTeam: "Mumbai Indians", toSeason: 2024, toTeam: "Royal Challengers Bangalore",
      sourceRecordTeams: { 2023: green2023?.teams ?? null, 2024: green2024?.teams ?? null } },
  ],
};
if (hardik2023 && !hasFranchise(hardik2023.teams, "Gujarat Titans")) errors.push("Hardik Pandya 2023 franchise attribution does not match official IPL trade history.");
if (hardik2024 && !hasFranchise(hardik2024.teams, "Mumbai Indians")) errors.push("Hardik Pandya 2024 franchise attribution does not match official IPL trade history.");
if (green2023 && !hasFranchise(green2023.teams, "Mumbai Indians")) errors.push("Cameron Green 2023 franchise attribution does not match official IPL trade history.");
if (green2024 && !hasFranchise(green2024.teams, "Royal Challengers Bangalore")) errors.push("Cameron Green 2024 franchise attribution does not match official IPL trade history.");

const expectedSeasons = Array.from({ length: 19 }, (_, i) => 2008 + i);
const missingSeasons = expectedSeasons.filter((year) => !seasons.includes(year));
if (missingSeasons.length) warnings.push("No records for supported seasons: " + missingSeasons.join(", "));
if (missingRegistryIds) warnings.push(missingRegistryIds + " records use name-derived IDs rather than Cricsheet registry IDs.");
if (missingTeamRecords) warnings.push(missingTeamRecords + " player-season records have no franchise membership.");

const report = {
  source: dataset.source,
  generatedAt: dataset.generatedAt,
  totalPlayerSeasonRecords: records.length,
  seasons,
  playerSeasonRecordsBySeason: Object.fromEntries([...counts.entries()].sort((a, b) => a[0] - b[0])),
  multiTeamPlayerSeasonRecords: multiTeamRecords,
  missingTeamPlayerSeasonRecords: missingTeamRecords,
  nameDerivedIdentityRecords: missingRegistryIds,
  missingSupportedSeasons: missingSeasons,
  errorCount: errors.length,
  warningCount: warnings.length,
  errors,
  warnings,
  rosterReconciliation2026: {
    sourceRosterPlayers: rosterPlayers.length,
    importedSeasonRecords: records2026.length,
    matchedByRegistryId: rosterMatchedById,
    matchedByExactName: rosterMatchedByName,
    unmatchedWithAppearances: rosterUnmatchedWithAppearances,
    unmatchedWithoutAppearances: rosterUnmatchedWithoutAppearances,
    importedRecordsNotInRoster: recordsNotInRoster,
  },
  officialTradeReconciliation: tradeReconciliation,
  scorecardValidation: process.env.CRICSHEET_SCORECARD_VALIDATION ??
    "NOT_PERFORMED — run the official scorecard validator before treating aggregates as verified.",
};
const output = JSON.stringify(report, null, 2) + "\n";
console.log(output);
if (process.env.CRICSHEET_AUDIT_REPORT) await writeFile(resolve(process.env.CRICSHEET_AUDIT_REPORT), output);
if (errors.length) process.exitCode = 1;
