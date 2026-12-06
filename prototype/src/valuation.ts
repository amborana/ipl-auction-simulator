import type { PlayerRole } from "./auction";
import type { PlayerSeasonStats } from "./pre-auction";

export interface ValuationCalibration {
  readonly version: string;
  readonly basis: "SIMULATION_TUNING";
  readonly roleBaselineLakhs: Readonly<Record<PlayerRole, number>>;
  readonly maximumPerformancePremiumBps: number;
  readonly minimumConfidenceBpsForPrice: number;
  readonly recencyDecayBpsPerSeason: number;
}

export const DEFAULT_VALUATION_CALIBRATION: ValuationCalibration = {
  version: "ipl-role-baseline-v1",
  basis: "SIMULATION_TUNING",
  roleBaselineLakhs: {
    BATTER: 150,
    BOWLER: 140,
    ALL_ROUNDER: 175,
    WICKET_KEEPER: 120,
    UNCLASSIFIED: 90,
  },
  maximumPerformancePremiumBps: 15_000,
  minimumConfidenceBpsForPrice: 2_500,
  recencyDecayBpsPerSeason: 7_500,
};

export interface ValuationFeature {
  readonly key: string;
  readonly value: number;
  readonly unit: string;
  readonly contributionBps: number;
}

export interface PlayerValuationEstimate {
  readonly playerId: string;
  readonly evaluationSeason: number;
  readonly role: PlayerRole;
  readonly modelVersion: "role-weighted-performance-v1";
  readonly calibrationVersion: string;
  readonly performanceIndexBps: number | null;
  readonly confidenceBps: number;
  /** Simulated game-economy estimate only; never an official reserve or winning bid. */
  readonly simulatedValueLakhs: number | null;
  readonly seasonsUsed: readonly number[];
  readonly weightedMatches: number;
  readonly features: readonly ValuationFeature[];
  readonly explanation: readonly string[];
}

interface ScoredComponent {
  readonly scoreBps: number;
  readonly metrics: Readonly<Record<string, number>>;
}

interface SeasonScore {
  readonly scoreBps: number;
  readonly batting: ScoredComponent | null;
  readonly bowling: ScoredComponent | null;
  readonly componentCoverageBps: number;
}

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));
const scale = (value: number, low: number, high: number): number => clamp(Math.round(((value - low) / (high - low)) * 10_000), 0, 10_000);

function weightedScore(features: readonly { key: string; value: number | null; scoreBps: number | null; weightBps: number }[]): ScoredComponent | null {
  const available = features.filter((feature): feature is typeof feature & { value: number; scoreBps: number } =>
    feature.value !== null && feature.scoreBps !== null);
  if (available.length === 0) return null;
  const totalWeight = available.reduce((sum, feature) => sum + feature.weightBps, 0);
  const scoreBps = Math.round(available.reduce((sum, feature) => sum + feature.scoreBps * feature.weightBps, 0) / totalWeight);
  return {
    scoreBps,
    metrics: Object.fromEntries(available.map((feature) => [feature.key, feature.value])),
  };
}

function battingScore(stats: PlayerSeasonStats): ScoredComponent | null {
  const batting = stats.batting;
  if (batting.balls <= 0 && batting.runs <= 0) return null;
  const runsPerMatch = stats.matches > 0 ? batting.runs / stats.matches : null;
  const boundaryShare = batting.runs > 0 ? (batting.fours * 4 + batting.sixes * 6) / batting.runs : null;
  return weightedScore([
    { key: "runsPerMatch", value: runsPerMatch, scoreBps: runsPerMatch === null ? null : scale(runsPerMatch, 0, 30), weightBps: 3_000 },
    { key: "battingAverage", value: batting.average, scoreBps: batting.average === null ? null : scale(batting.average, 10, 50), weightBps: 2_500 },
    { key: "strikeRate", value: batting.strikeRate, scoreBps: batting.strikeRate === null ? null : scale(batting.strikeRate, 80, 180), weightBps: 3_000 },
    { key: "boundaryShare", value: boundaryShare, scoreBps: boundaryShare === null ? null : scale(boundaryShare, 0, 0.7), weightBps: 1_500 },
  ]);
}

function bowlingScore(stats: PlayerSeasonStats): ScoredComponent | null {
  const bowling = stats.bowling;
  if (bowling.balls <= 0 && bowling.wickets <= 0) return null;
  const wicketsPerMatch = stats.matches > 0 ? bowling.wickets / stats.matches : null;
  const bowlingStrikeRate = bowling.wickets > 0 ? bowling.balls / bowling.wickets : null;
  return weightedScore([
    { key: "wicketsPerMatch", value: wicketsPerMatch, scoreBps: wicketsPerMatch === null ? null : scale(wicketsPerMatch, 0, 2.5), weightBps: 4_500 },
    { key: "economy", value: bowling.economy, scoreBps: bowling.economy === null ? null : scale(12 - bowling.economy, 0, 7), weightBps: 2_500 },
    { key: "bowlingAverage", value: bowling.average, scoreBps: bowling.average === null ? null : scale(45 - bowling.average, 0, 30), weightBps: 1_500 },
    { key: "bowlingStrikeRate", value: bowlingStrikeRate, scoreBps: bowlingStrikeRate === null ? null : scale(40 - bowlingStrikeRate, 0, 25), weightBps: 1_500 },
  ]);
}

function scoreSeason(role: PlayerRole, stats: PlayerSeasonStats): SeasonScore | null {
  const batting = battingScore(stats);
  const bowling = bowlingScore(stats);
  if (!batting && !bowling) return null;

  switch (role) {
    case "BATTER":
    case "WICKET_KEEPER":
      if (!batting) return null;
      return { scoreBps: batting.scoreBps, batting, bowling, componentCoverageBps: role === "WICKET_KEEPER" ? 7_500 : 10_000 };
    case "BOWLER":
      if (!bowling) return null;
      return { scoreBps: bowling.scoreBps, batting, bowling, componentCoverageBps: 10_000 };
    case "ALL_ROUNDER":
      if (batting && bowling) return { scoreBps: Math.round((batting.scoreBps + bowling.scoreBps) / 2), batting, bowling, componentCoverageBps: 10_000 };
      return { scoreBps: (batting ?? bowling)!.scoreBps, batting, bowling, componentCoverageBps: 6_500 };
    case "UNCLASSIFIED":
      if (batting && bowling) return { scoreBps: Math.round((batting.scoreBps + bowling.scoreBps) / 2), batting, bowling, componentCoverageBps: 8_000 };
      return { scoreBps: (batting ?? bowling)!.scoreBps, batting, bowling, componentCoverageBps: 5_500 };
  }
}

function validateCalibration(calibration: ValuationCalibration): void {
  if (!calibration.version.trim() || calibration.basis !== "SIMULATION_TUNING") throw new Error("valuation calibration must be versioned simulation tuning");
  for (const role of ["BATTER", "BOWLER", "ALL_ROUNDER", "WICKET_KEEPER", "UNCLASSIFIED"] as const) {
    if (!Number.isSafeInteger(calibration.roleBaselineLakhs[role]) || calibration.roleBaselineLakhs[role] <= 0) {
      throw new Error("role baseline values must be positive integer lakh amounts");
    }
  }
  if (!Number.isSafeInteger(calibration.maximumPerformancePremiumBps) || calibration.maximumPerformancePremiumBps < 0 || calibration.maximumPerformancePremiumBps > 30_000) {
    throw new Error("maximumPerformancePremiumBps must be between 0 and 30000");
  }
  if (!Number.isSafeInteger(calibration.minimumConfidenceBpsForPrice) || calibration.minimumConfidenceBpsForPrice < 0 || calibration.minimumConfidenceBpsForPrice > 10_000) {
    throw new Error("minimumConfidenceBpsForPrice must be between 0 and 10000");
  }
  if (!Number.isSafeInteger(calibration.recencyDecayBpsPerSeason) || calibration.recencyDecayBpsPerSeason < 0 || calibration.recencyDecayBpsPerSeason > 10_000) {
    throw new Error("recencyDecayBpsPerSeason must be between 0 and 10000");
  }
}

function validateSeasonStats(stats: PlayerSeasonStats): void {
  const countFields: Array<[string, number | undefined]> = [
    ["matches", stats.matches],
    ["batting.innings", stats.batting?.innings],
    ["batting.runs", stats.batting?.runs],
    ["batting.balls", stats.batting?.balls],
    ["batting.fours", stats.batting?.fours],
    ["batting.sixes", stats.batting?.sixes],
    ["batting.fifties", stats.batting?.fifties],
    ["batting.hundreds", stats.batting?.hundreds],
    ["bowling.balls", stats.bowling?.balls],
    ["bowling.runsConceded", stats.bowling?.runsConceded],
    ["bowling.wickets", stats.bowling?.wickets],
  ];
  if (stats.bowling?.innings !== undefined) countFields.push(["bowling.innings", stats.bowling.innings]);
  if (stats.batting?.highestScore !== undefined) countFields.push(["batting.highestScore", stats.batting.highestScore]);
  for (const [field, value] of countFields) {
    if (!Number.isSafeInteger(value) || (value ?? -1) < 0) throw new Error("season statistics contain invalid " + field);
  }
  const rateFields: Array<[string, number | null | undefined]> = [
    ["batting.average", stats.batting?.average],
    ["batting.strikeRate", stats.batting?.strikeRate],
    ["bowling.economy", stats.bowling?.economy],
    ["bowling.average", stats.bowling?.average],
  ];
  for (const [field, value] of rateFields) {
    if (value !== null && value !== undefined && (!Number.isFinite(value) || value < 0)) {
      throw new Error("season statistics contain invalid " + field);
    }
  }
  if (typeof stats.source !== "string" || !stats.source.trim()) throw new Error("season statistics source must be non-empty");
  if (typeof stats.bowling.overs !== "string") throw new Error("season statistics bowling overs must be a string");
  if (stats.bowling.bestFigures !== null) {
    if (!stats.bowling.bestFigures || !Number.isSafeInteger(stats.bowling.bestFigures.wickets) ||
        stats.bowling.bestFigures.wickets < 0 || !Number.isSafeInteger(stats.bowling.bestFigures.runs) ||
        stats.bowling.bestFigures.runs < 0) {
      throw new Error("season statistics contain invalid bowling best figures");
    }
  }
}

export function estimatePlayerValue(
  playerId: string,
  role: PlayerRole,
  seasonStats: readonly PlayerSeasonStats[],
  evaluationSeason: number,
  calibration: ValuationCalibration = DEFAULT_VALUATION_CALIBRATION,
): PlayerValuationEstimate {
  if (!playerId.trim()) throw new Error("playerId must be non-empty");
  if (!Number.isSafeInteger(evaluationSeason) || evaluationSeason < 2008) throw new Error("evaluationSeason must be a safe IPL season");
  if (!["BATTER", "BOWLER", "ALL_ROUNDER", "WICKET_KEEPER", "UNCLASSIFIED"].includes(role)) {
    throw new Error("player role is invalid");
  }
  validateCalibration(calibration);

  const bySeason = new Map<number, PlayerSeasonStats>();
  for (const stats of seasonStats) {
    validateSeasonStats(stats);
    if (!Number.isSafeInteger(stats.season) || stats.season < 2008 ||
        !Number.isSafeInteger(stats.matches) || stats.matches < 0) {
      throw new Error("season statistics contain an invalid season or match count");
    }
    if (stats.season > evaluationSeason) continue;
    if (bySeason.has(stats.season)) throw new Error("duplicate player statistics for season " + stats.season);
    bySeason.set(stats.season, stats);
  }

  const scored = [...bySeason.values()]
    .sort((a, b) => a.season - b.season)
    .map((stats) => {
      const score = scoreSeason(role, stats);
      const age = evaluationSeason - stats.season;
      const recencyWeight = Math.pow(calibration.recencyDecayBpsPerSeason / 10_000, age);
      const sampleWeight = Math.min(1, stats.matches / 10);
      return { stats, score, weight: recencyWeight * sampleWeight, recencyWeight };
    })
    .filter((entry) => entry.score !== null && entry.weight > 0);

  if (scored.length === 0) {
    return {
      playerId, evaluationSeason, role, modelVersion: "role-weighted-performance-v1",
      calibrationVersion: calibration.version, performanceIndexBps: null, confidenceBps: 0,
      simulatedValueLakhs: null, seasonsUsed: [], weightedMatches: 0, features: [],
      explanation: ["No usable IPL season statistics are available in or before the evaluation season; no value was fabricated."],
    };
  }

  const totalWeight = scored.reduce((sum, entry) => sum + entry.weight, 0);
  const performanceIndexBps = Math.round(scored.reduce((sum, entry) => sum + entry.score!.scoreBps * entry.weight, 0) / totalWeight);
  const weightedMatches = scored.reduce((sum, entry) => sum + entry.stats.matches * entry.recencyWeight, 0);
  const sampleConfidenceBps = Math.round((1 - Math.exp(-weightedMatches / 12)) * 10_000);
  const coverageConfidenceBps = Math.min(10_000, scored.length * 2_500);
  const componentCoverageBps = Math.round(scored.reduce((sum, entry) => sum + entry.score!.componentCoverageBps * entry.weight, 0) / totalWeight);
  const confidenceBps = Math.round((sampleConfidenceBps * 0.7 + coverageConfidenceBps * 0.3) * componentCoverageBps / 10_000);

  const battingScoreBps = scored.reduce((sum, entry) => sum + (entry.score!.batting?.scoreBps ?? 0) * entry.weight, 0) /
    scored.reduce((sum, entry) => sum + (entry.score!.batting ? entry.weight : 0), 0) || 0;
  const bowlingWeight = scored.reduce((sum, entry) => sum + (entry.score!.bowling ? entry.weight : 0), 0);
  const bowlingScoreBps = bowlingWeight > 0
    ? scored.reduce((sum, entry) => sum + (entry.score!.bowling?.scoreBps ?? 0) * entry.weight, 0) / bowlingWeight
    : null;
  const features: ValuationFeature[] = [
    { key: "battingIndex", value: Math.round(battingScoreBps), unit: "bps", contributionBps: role === "BATTER" || role === "WICKET_KEEPER" ? 10_000 : role === "ALL_ROUNDER" || role === "UNCLASSIFIED" ? 5_000 : 0 },
    ...(bowlingScoreBps !== null ? [{ key: "bowlingIndex", value: Math.round(bowlingScoreBps), unit: "bps", contributionBps: role === "BOWLER" ? 10_000 : role === "ALL_ROUNDER" || role === "UNCLASSIFIED" ? 5_000 : 0 }] : []),
    { key: "weightedMatches", value: Math.round(weightedMatches * 10) / 10, unit: "matches", contributionBps: 0 },
    { key: "seasonsUsed", value: scored.length, unit: "seasons", contributionBps: 0 },
  ];
  const rawSimulatedValueLakhs = calibration.roleBaselineLakhs[role]
    * (5_000 + performanceIndexBps * calibration.maximumPerformancePremiumBps / 10_000) / 10_000;
  const simulatedValueLakhs = confidenceBps >= calibration.minimumConfidenceBpsForPrice
    ? Math.round(rawSimulatedValueLakhs)
    : null;
  if (simulatedValueLakhs !== null && !Number.isSafeInteger(simulatedValueLakhs)) {
    throw new Error("simulated valuation exceeds the safe integer range");
  }
  const explanation = [
    "Role-weighted performance index uses only seasons up to " + evaluationSeason + "; future-season records are excluded.",
    "Recency decay is " + calibration.recencyDecayBpsPerSeason + " bps per season.",
    "Used seasons: " + scored.map((entry) => entry.stats.season).join(", ") + "; recency-weighted matches: " + Math.round(weightedMatches * 10) / 10 + ".",
    role === "WICKET_KEEPER" ? "Wicketkeeping/fielding impact is not present in the source aggregates; confidence is reduced." : "",
    role === "ALL_ROUNDER" && scored.some((entry) => !entry.score!.batting || !entry.score!.bowling)
      ? "All-round evidence is incomplete in at least one component; confidence is reduced."
      : "",
    simulatedValueLakhs === null
      ? "Confidence is below the calibration threshold; no simulated rupee estimate is emitted."
      : "Simulated value uses the versioned role baseline and performance premium; it is not an official reserve price or expected real-world salary.",
  ].filter(Boolean);

  return {
    playerId, evaluationSeason, role, modelVersion: "role-weighted-performance-v1",
    calibrationVersion: calibration.version, performanceIndexBps, confidenceBps,
    simulatedValueLakhs, seasonsUsed: scored.map((entry) => entry.stats.season),
    weightedMatches: Math.round(weightedMatches * 10) / 10, features, explanation,
  };
}
