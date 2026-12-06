import { describe, expect, it } from "vitest";
import { createAuctionState } from "../src/engine/auction/kernel";
import { runAgentAuction } from "../src/agents/simulate-auction";
import { estimatePlayerValue } from "../src/valuation";
import type { PlayerSeasonStats } from "../src/pre-auction";
import type { FranchiseBidderStrategy } from "../src/agents/franchise-bidder";

const stats: PlayerSeasonStats[] = [{
  season: 2026, matches: 16, source: "Cricsheet",
  batting: { innings: 15, runs: 650, balls: 420, fours: 60, sixes: 30, average: 43.3, strikeRate: 154.7, fifties: 5, hundreds: 0 },
  bowling: { innings: 8, balls: 180, overs: "30.0", runsConceded: 210, wickets: 10, economy: 7, average: 21, bestFigures: { wickets: 3, runs: 20 } },
}];

const franchises = Array.from({ length: 10 }, (_, index) => ({
  id: "team-" + String(index + 1).padStart(2, "0"),
  displayName: "Team " + (index + 1),
  remainingPurseLakhs: 1_000,
  initialSquadPlayerIds: [] as string[],
}));

const players = [
  { id: "p1", displayName: "Player One", role: "ALL_ROUNDER" as const, nationality: "INDIAN" as const, registrationStatus: "REGISTERED" as const, basePrice: { amountLakhs: 100, basis: "SIMULATED" as const } },
  { id: "p2", displayName: "Player Two", role: "BATTER" as const, nationality: "INDIAN" as const, registrationStatus: "REGISTERED" as const, basePrice: { amountLakhs: 100, basis: "SIMULATED" as const } },
];

const strategies: FranchiseBidderStrategy[] = franchises.map((franchise, index) => ({
  version: "team-policy-v1", franchiseId: franchise.id,
  targetRoleCounts: { ALL_ROUNDER: index % 2 === 0 ? 2 : 0, BATTER: index % 2 === 1 ? 2 : 0 },
  riskToleranceBps: index * 1_000,
  aggressionBps: (9 - index) * 1_000,
  maximumNeedPremiumBps: 3_000,
  maximumRiskPremiumBps: 1_000,
  maximumAggressionPremiumBps: 1_000,
  purseReserveLakhs: 100,
}));

function createState(seed = 7) {
  return createAuctionState({
    auctionId: "ten-agent-test-" + seed, seed,
    ruleset: {
      id: "ten-agent-simulation", season: 2026, format: "MINI",
      pursePerFranchiseLakhs: 13_000, minimumSquadSize: 0, maximumSquadSize: 25,
      maximumOverseasSquadSize: 8, bidIncrementLakhs: 25,
      evidence: { status: "SIMULATION", effectiveSeason: 2026, note: "Test-only simulated rules." },
      allowSimulationAssumptions: true,
    },
    players, franchises,
  });
}

describe("deterministic multi-agent auction orchestration", () => {
  it("runs ten independent strategies through the kernel to completion", () => {
    const estimate1 = estimatePlayerValue("p1", "ALL_ROUNDER", stats, 2026);
    const estimate2 = estimatePlayerValue("p2", "BATTER", stats, 2026);
    const result = runAgentAuction({
      initialState: createState(),
      nominationOrder: ["p1", "p2"],
      strategies,
      estimatesByPlayerId: { p1: estimate1, p2: estimate2 },
    });
    expect(result.completed).toBe(true);
    expect(result.state.phase).toBe("COMPLETED");
    expect(result.state.events.some((event) => event.type === "BID")).toBe(true);
    expect(result.state.lotResults).toHaveLength(2);
    expect(result.decisions.filter((decision) => decision.action === "BID").length).toBeGreaterThan(0);
  });

  it("is deterministic for the same seed, state, strategies and estimates", () => {
    const input = {
      initialState: createState(),
      nominationOrder: ["p1", "p2"],
      strategies,
      estimatesByPlayerId: {
        p1: estimatePlayerValue("p1", "ALL_ROUNDER", stats, 2026),
        p2: estimatePlayerValue("p2", "BATTER", stats, 2026),
      },
    };
    expect(runAgentAuction(input)).toEqual(runAgentAuction(input));
  });

  it("does not consume inherited valuation entries from a caller-supplied map", () => {
    const inherited = Object.create({ p1: estimatePlayerValue("p1", "ALL_ROUNDER", stats, 2026) }) as Record<string, ReturnType<typeof estimatePlayerValue>>;
    const result = runAgentAuction({
      initialState: createState(), nominationOrder: ["p1"], strategies, estimatesByPlayerId: inherited,
    });
    expect(result.state.lotResults[0]).toMatchObject({ status: "UNSOLD" });
  });

  it("records unsold lots when no valuation is available", () => {
    const result = runAgentAuction({
      initialState: createState(), nominationOrder: ["p1"], strategies, estimatesByPlayerId: {},
    });
    expect(result.completed).toBe(true);
    expect(result.state.lotResults[0]).toMatchObject({ status: "UNSOLD", winnerFranchiseId: null });
  });

  it("requires exactly one strategy per franchise and rejects duplicate nominations", () => {
    expect(() => runAgentAuction({
      initialState: createState(), nominationOrder: ["p1"], strategies: strategies.slice(1), estimatesByPlayerId: {},
    })).toThrow(/exactly one strategy/);
    expect(() => runAgentAuction({
      initialState: createState(), nominationOrder: ["p1", "p1"], strategies, estimatesByPlayerId: {},
    })).toThrow(/duplicate players/);
  });

  it("returns an incomplete result rather than violating minimum squad requirements", () => {
    const state = createAuctionState({
      auctionId: "min-squad-test", seed: 1,
      ruleset: {
        id: "min-squad-simulation", season: 2026, format: "MINI",
        pursePerFranchiseLakhs: 13_000, minimumSquadSize: 1, maximumSquadSize: 25,
        maximumOverseasSquadSize: 8, bidIncrementLakhs: 25,
        evidence: { status: "SIMULATION", effectiveSeason: 2026, note: "Test-only simulated rules." },
        allowSimulationAssumptions: true,
      },
      players: [players[0]!],
      franchises: franchises.slice(0, 2),
    });
    const result = runAgentAuction({
      initialState: state, nominationOrder: ["p1"],
      strategies: strategies.slice(0, 2), estimatesByPlayerId: {},
    });
    expect(result.completed).toBe(false);
    expect(result.completionError).toContain("MINIMUM_SQUAD_NOT_MET");
    expect(result.state.phase).toBe("READY");
  });
});

describe("nine-rival strategy diversity matrix", () => {
  it("keeps ten franchise strategies distinct and deterministic across fixed seeds", () => {
    const profiles = new Set(strategies.map((strategy) => JSON.stringify(strategy)));
    expect(strategies).toHaveLength(10);
    expect(profiles.size).toBe(10);
    for (const seed of [2027, 2028, 2029]) {
      const input = {
        initialState: createState(seed), nominationOrder: ["p1", "p2"], strategies,
        estimatesByPlayerId: {
          p1: estimatePlayerValue("p1", "ALL_ROUNDER", stats, 2026),
          p2: estimatePlayerValue("p2", "BATTER", stats, 2026),
        },
      };
      const first = runAgentAuction(input);
      const second = runAgentAuction(input);
      expect(first).toEqual(second);
      for (const franchise of Object.values(first.state.franchises)) {
        expect(franchise.remainingPurseLakhs).toBeGreaterThanOrEqual(0);
        expect(franchise.squadPlayerIds.length).toBeLessThanOrEqual(first.state.ruleset.maximumSquadSize);
        expect(new Set(franchise.squadPlayerIds).size).toBe(franchise.squadPlayerIds.length);
      }
    }
  });
});
