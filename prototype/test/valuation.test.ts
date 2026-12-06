import { describe, expect, it } from "vitest";
import { estimatePlayerValue, DEFAULT_VALUATION_CALIBRATION } from "../src/valuation";
import type { PlayerSeasonStats } from "../src/pre-auction";

function seasonStats(
  season: number,
  matches: number,
  batting: Partial<PlayerSeasonStats["batting"]> = {},
  bowling: Partial<PlayerSeasonStats["bowling"]> = {},
): PlayerSeasonStats {
  return {
    season, matches, source: "Cricsheet",
    batting: {
      innings: batting.innings ?? matches, runs: batting.runs ?? 400, balls: batting.balls ?? 280,
      fours: batting.fours ?? 40, sixes: batting.sixes ?? 15, average: batting.average ?? 30,
      strikeRate: batting.strikeRate ?? 142.8, fifties: batting.fifties ?? 3, hundreds: batting.hundreds ?? 0,
      ...(batting.highestScore !== undefined ? { highestScore: batting.highestScore } : {}),
    },
    bowling: {
      balls: bowling.balls ?? 180, overs: bowling.overs ?? "30.0", runsConceded: bowling.runsConceded ?? 210,
      wickets: bowling.wickets ?? 8, economy: bowling.economy ?? 7, average: bowling.average ?? 26.25,
      bestFigures: bowling.bestFigures ?? { wickets: 3, runs: 20 },
      ...(bowling.innings !== undefined ? { innings: bowling.innings } : {}),
    },
  };
}

describe("role-weighted player valuation", () => {
  it("produces separate role-aware performance estimates", () => {
    const stats = [seasonStats(2025, 14)];
    const batter = estimatePlayerValue("p1", "BATTER", stats, 2025);
    const bowler = estimatePlayerValue("p1", "BOWLER", stats, 2025);
    const allRounder = estimatePlayerValue("p1", "ALL_ROUNDER", stats, 2025);
    expect(batter.performanceIndexBps).not.toBeNull();
    expect(bowler.performanceIndexBps).not.toBeNull();
    expect(allRounder.performanceIndexBps).not.toBeNull();
    expect(batter.role).toBe("BATTER");
    expect(bowler.role).toBe("BOWLER");
  });

  it("excludes future seasons from historical evaluation", () => {
    const past = [seasonStats(2025, 12)];
    const future = seasonStats(2027, 20, { runs: 2_000, strikeRate: 250, average: 200 });
    expect(estimatePlayerValue("p1", "BATTER", [...past, future], 2026))
      .toEqual(estimatePlayerValue("p1", "BATTER", past, 2026));
  });

  it("weights recent seasons more heavily than older seasons", () => {
    const old = seasonStats(2023, 14, { runs: 900, average: 70, strikeRate: 190 });
    const recent = seasonStats(2026, 14, { runs: 100, average: 10, strikeRate: 80 });
    const combined = estimatePlayerValue("p1", "BATTER", [old, recent], 2026);
    const oldOnly = estimatePlayerValue("p1", "BATTER", [old], 2026);
    expect(combined.performanceIndexBps).toBeLessThan(oldOnly.performanceIndexBps!);
    expect(combined.seasonsUsed).toEqual([2023, 2026]);
  });

  it("returns no fabricated rupee value when there is no usable data", () => {
    const estimate = estimatePlayerValue("p1", "BATTER", [], 2026);
    expect(estimate.performanceIndexBps).toBeNull();
    expect(estimate.simulatedValueLakhs).toBeNull();
    expect(estimate.confidenceBps).toBe(0);
  });

  it("reduces confidence when all-rounder evidence is missing a discipline", () => {
    const battingOnly = seasonStats(2026, 12, {}, { balls: 0, wickets: 0, economy: null, average: null });
    const complete = seasonStats(2026, 12);
    const partialEstimate = estimatePlayerValue("p1", "ALL_ROUNDER", [battingOnly], 2026);
    const completeEstimate = estimatePlayerValue("p1", "ALL_ROUNDER", [complete], 2026);
    expect(partialEstimate.confidenceBps).toBeLessThan(completeEstimate.confidenceBps);
  });

  it("handles zero denominators without NaN or Infinity", () => {
    const zero = seasonStats(2026, 0, { innings: 0, runs: 0, balls: 0, fours: 0, sixes: 0, average: null, strikeRate: null },
      { balls: 0, wickets: 0, economy: null, average: null });
    const estimate = estimatePlayerValue("p1", "UNCLASSIFIED", [zero], 2026);
    expect(estimate.performanceIndexBps).toBeNull();
    expect(estimate.features).toEqual([]);
  });

  it("uses explicit versioned simulation calibration, not reserve price", () => {
    const stats = [seasonStats(2026, 16)];
    const defaultEstimate = estimatePlayerValue("p1", "BATTER", stats, 2026);
    const higherBaseline = estimatePlayerValue("p1", "BATTER", stats, 2026, {
      ...DEFAULT_VALUATION_CALIBRATION,
      version: "test-high-baseline",
      roleBaselineLakhs: { ...DEFAULT_VALUATION_CALIBRATION.roleBaselineLakhs, BATTER: 300 },
    });
    expect(higherBaseline.simulatedValueLakhs).toBeGreaterThan(defaultEstimate.simulatedValueLakhs!);
    expect(higherBaseline.calibrationVersion).toBe("test-high-baseline");
  });

  it("rejects calibration values that overflow integer-lakh valuation", () => {
    expect(() => estimatePlayerValue("p1", "BATTER", [seasonStats(2026, 16)], 2026, {
      ...DEFAULT_VALUATION_CALIBRATION,
      roleBaselineLakhs: { ...DEFAULT_VALUATION_CALIBRATION.roleBaselineLakhs, BATTER: Number.MAX_SAFE_INTEGER },
      maximumPerformancePremiumBps: 30_000,
    })).toThrow(/safe integer range/);
  });

  it("rejects malformed role and non-finite or negative performance inputs", () => {
    const stats = seasonStats(2026, 12);
    expect(() => estimatePlayerValue("p1", "UNKNOWN" as never, [stats], 2026)).toThrow(/role is invalid/);
    expect(() => estimatePlayerValue("p1", "BATTER", [{ ...stats, batting: { ...stats.batting, average: -1 } }], 2026)).toThrow(/batting.average/);
    expect(() => estimatePlayerValue("p1", "BATTER", [{ ...stats, bowling: { ...stats.bowling, economy: Number.NaN } }], 2026)).toThrow(/bowling.economy/);
  });

  it("rejects duplicate season aggregates rather than double-counting them", () => {
    const stats = seasonStats(2026, 12);
    expect(() => estimatePlayerValue("p1", "BATTER", [stats, stats], 2026)).toThrow(/duplicate/);
  });
});
