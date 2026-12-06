import rosterData from "./data/ipl-2026-player-pool.json";
import seasonData from "./data/ipl-player-seasons.json";
import type { PlayerAgentProfile, PlayerSeasonStats } from "./pre-auction";
import type { PlayerRole } from "./auction";

interface ImportedBatting {
  innings: number; runs: number; balls: number; fours: number; sixes: number;
  dismissals: number; average: number | null; strikeRate: number | null;
  highestScore?: number; fifties: number; hundreds: number;
}
interface ImportedBowling {
  innings?: number; balls: number; overs: string; runsConceded: number; wickets: number;
  economy: number | null; average: number | null; bestFigures: { wickets: number; runs: number } | null;
}
interface ImportedSeasonRecord {
  playerId: string; name: string; season: number; matches: number; teams?: string[];
  batting: ImportedBatting; bowling: ImportedBowling;
  source: { name: string; url: string; licence: string; retrievedAt: string };
}
interface CurrentRosterPlayer {
  id: string; displayName: string; season: number; team: string; role: PlayerRole;
  matches: number; batting: null | ImportedBatting; bowling: null | ImportedBowling;
  statsStatus: string; provenance: { source: string; url: string; license: string; upstream: string; upstreamLicense: string };
}
const roster = rosterData as { players: CurrentRosterPlayer[] };
const historical = seasonData as { playerSeasonRecords: ImportedSeasonRecord[] };

function roleFromStats(record: ImportedSeasonRecord): PlayerRole {
  const runs = record.batting.runs;
  const wickets = record.bowling.wickets;
  if (runs >= 100 && wickets >= 5) return "ALL_ROUNDER";
  if (runs >= 100) return "BATTER";
  if (wickets >= 5) return "BOWLER";
  return "UNCLASSIFIED";
}

function valuation(record?: ImportedSeasonRecord): number {
  if (!record) return 100;
  const impact = record.batting.runs * 0.25 + record.bowling.wickets * 12;
  return Math.max(20, Math.min(2000, Math.round(20 + impact)));
}

function toSeasonStats(record: ImportedSeasonRecord): PlayerSeasonStats {
  return {
    season: record.season,
    matches: record.matches,
    batting: {
      innings: record.batting.innings,
      runs: record.batting.runs,
      balls: record.batting.balls,
      fours: record.batting.fours,
      sixes: record.batting.sixes,
      average: record.batting.average,
      strikeRate: record.batting.strikeRate,
      ...(record.batting.highestScore !== undefined ? { highestScore: record.batting.highestScore } : {}),
      fifties: record.batting.fifties,
      hundreds: record.batting.hundreds,
    },
    bowling: {
      ...(record.bowling.innings !== undefined ? { innings: record.bowling.innings } : {}),
      balls: record.bowling.balls,
      overs: record.bowling.overs,
      runsConceded: record.bowling.runsConceded,
      wickets: record.bowling.wickets,
      economy: record.bowling.economy,
      average: record.bowling.average,
      bestFigures: record.bowling.bestFigures,
    },
    source: record.source.name,
  };
}

export function getAvailablePlayerPoolSeasons(): number[] {
  const years = new Set(historical.playerSeasonRecords.map((record) => record.season));
  years.add(2026);
  return [...years].sort((a, b) => a - b);
}

export function getRealPlayersForSeason(season: number): PlayerAgentProfile[] {
  const seasonRecords = historical.playerSeasonRecords.filter((record) => record.season === season);
  const statsById = new Map(seasonRecords.map((record) => [record.playerId, record]));
  const statsByName = new Map(seasonRecords.map((record) => [record.name.toLowerCase(), record]));
  const currentPlayers = season === 2026 ? roster.players : [];
  const ids = new Set<string>();
  const profiles: PlayerAgentProfile[] = [];

  const add = (id: string, name: string, role: PlayerRole, team: string | undefined, record: ImportedSeasonRecord | undefined, roleBasis: NonNullable<PlayerAgentProfile["roleBasis"]>) => {
    if (ids.has(id)) return;
    ids.add(id);
    const expected = valuation(record);
    profiles.push({
      id,
      displayName: name,
      role: record && role === "UNCLASSIFIED" ? roleFromStats(record) : role,
      minimumSalaryLakhs: Math.max(20, Math.round(expected * 0.6)),
      expectedSalaryLakhs: expected,
      preferredContractYears: 2,
      salaryWeightBps: 4000,
      opportunityWeightBps: 3500,
      cultureWeightBps: 1200,
      prestigeWeightBps: 1300,
      acceptanceThresholdBps: 4400,
      ...(record ? { seasonStats: toSeasonStats(record) } : {}),
      ...(team ? { team } : {}),
      ...(record?.teams?.length ? { teams: record.teams } : team ? { teams: [team] } : {}),
      seasonMatches: record?.matches ?? currentPlayers.find((player) => player.id === id)?.matches ?? 0,
      dataOrigin: "REAL",
      roleBasis,
      valuationBasis: "SIMULATED_ESTIMATE",
    });
  };

  for (const player of currentPlayers) {
    const record = statsById.get(player.id) ?? statsByName.get(player.displayName.toLowerCase());
    add(player.id, player.displayName, player.role, player.team, record, "VERIFIED_SOURCE");
  }
  for (const record of seasonRecords) {
    add(record.playerId, record.name, roleFromStats(record), undefined, record, "STATISTICAL_ESTIMATE");
  }
  if (profiles.length === 0) {
    throw new Error(`No real IPL ${season} player records are available yet. Import the Cricsheet IPL JSON archive using the documented data command, then restart the app.`);
  }
  return profiles;
}

/** Returns canonical season aggregates up to (and excluding no part of) the requested season. */
export function getPlayerSeasonHistory(playerId: string, throughSeason = 2026): PlayerSeasonStats[] {
  if (!playerId.trim()) throw new Error("playerId must be non-empty");
  if (!Number.isSafeInteger(throughSeason) || throughSeason < 2008) throw new Error("throughSeason must be a supported IPL season");
  return historical.playerSeasonRecords
    .filter((record) => record.playerId === playerId && record.season <= throughSeason)
    .sort((a, b) => a.season - b.season)
    .map(toSeasonStats);
}
