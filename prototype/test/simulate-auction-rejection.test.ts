import { describe, expect, it, vi } from "vitest";
import type { FranchiseBidderStrategy } from "../src/agents/franchise-bidder";
import { createAuctionState } from "../src/engine/auction/kernel";
import type { AuctionPlayer, AuctionRuleset } from "../src/engine/auction/kernel";

vi.mock("../src/agents/franchise-bidder", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../src/agents/franchise-bidder")>();
  return { ...actual, decideFranchiseBid: vi.fn() };
});

import { decideFranchiseBid } from "../src/agents/franchise-bidder";
import { applyAuctionCommandOrThrow, runAgentAuction } from "../src/agents/simulate-auction";

describe("multi-agent kernel rejection handling", () => {
  it("returns the next state for accepted commands and throws for rejected commands", () => {
    const state = createAuctionState({
      auctionId: "or-throw", seed: 1,
      ruleset: { id: "or-throw-v1", season: 2027, format: "MINI", pursePerFranchiseLakhs: 1000, minimumSquadSize: 0, maximumSquadSize: 5, maximumOverseasSquadSize: 2, bidIncrementLakhs: 25, evidence: { status: "SIMULATION", effectiveSeason: 2027, note: "Test" }, allowSimulationAssumptions: true },
      players: [{ id: "p1", displayName: "P1", role: "BATTER", nationality: "INDIAN", registrationStatus: "REGISTERED", basePrice: { amountLakhs: 100, basis: "SIMULATED" } }],
      franchises: [{ id: "alpha", displayName: "Alpha", remainingPurseLakhs: 1000, initialSquadPlayerIds: [] }, { id: "beta", displayName: "Beta", remainingPurseLakhs: 1000, initialSquadPlayerIds: [] }],
    });
    const opened = applyAuctionCommandOrThrow(state, { type: "NOMINATE", playerId: "p1", expectedVersion: 0 });
    expect(opened.version).toBe(1);
    expect(() => applyAuctionCommandOrThrow(opened, { type: "BID", franchiseId: "alpha", amountLakhs: 125, expectedVersion: 1 })).toThrow(/BID_INCREMENT/);
  });
  it("records a rejected agent bid and continues to a deterministic unsold result", () => {
    const ruleset: AuctionRuleset = {
      id: "mock-rejection-v1", season: 2027, format: "MINI",
      pursePerFranchiseLakhs: 1000, minimumSquadSize: 0, maximumSquadSize: 5,
      maximumOverseasSquadSize: 2, bidIncrementLakhs: 25,
      evidence: { status: "SIMULATION", effectiveSeason: 2027, note: "Mock rejection fixture." },
      allowSimulationAssumptions: true,
    };
    const player: AuctionPlayer = {
      id: "p1", displayName: "Player One", role: "BATTER", nationality: "INDIAN",
      registrationStatus: "REGISTERED", basePrice: { amountLakhs: 100, basis: "SIMULATED" },
    };
    const initialState = createAuctionState({
      auctionId: "mock-rejection", seed: 1, ruleset, players: [player],
      franchises: [
        { id: "alpha", displayName: "Alpha", remainingPurseLakhs: 1000, initialSquadPlayerIds: [] },
        { id: "beta", displayName: "Beta", remainingPurseLakhs: 1000, initialSquadPlayerIds: [] },
      ],
    });
    const strategies: FranchiseBidderStrategy[] = ["alpha", "beta"].map((franchiseId) => ({
      version: "mock-agent-v1", franchiseId, targetRoleCounts: { BATTER: 1 },
      riskToleranceBps: 5000, aggressionBps: 5000,
      maximumNeedPremiumBps: 1000, maximumRiskPremiumBps: 500,
      maximumAggressionPremiumBps: 500, purseReserveLakhs: 0,
    }));
    vi.mocked(decideFranchiseBid).mockImplementation((state, strategy) => ({
      action: "BID", reason: "BID_PROPOSED", rationale: [],
      maximumWillingnessToPayLakhs: 500, budgetCeilingLakhs: 1000, requiredBidLakhs: 100,
      rivalDemand: [],
      command: { type: "BID", franchiseId: strategy.franchiseId, amountLakhs: 125, expectedVersion: state.version },
    }));
    const result = runAgentAuction({
      initialState, nominationOrder: ["p1"], strategies, estimatesByPlayerId: {},
      maximumTurnsPerLot: 4,
    });
    expect(result.completed).toBe(true);
    expect(result.state.lotResults[0]).toMatchObject({ playerId: "p1", status: "UNSOLD" });
    expect(result.decisions.filter((decision) => decision.reason.startsWith("KERNEL_REJECTED: BID_INCREMENT"))).toHaveLength(2);
    expect(decideFranchiseBid).toHaveBeenCalledTimes(2);
  });
});
