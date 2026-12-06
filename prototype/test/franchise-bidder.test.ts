import { describe, expect, it } from "vitest";
import { applyAuctionCommand, createAuctionState } from "../src/engine/auction/kernel";
import { decideFranchiseBid, estimateRivalDemand, type FranchiseBidderStrategy } from "../src/agents/franchise-bidder";
import { estimatePlayerValue } from "../src/valuation";
import type { PlayerSeasonStats } from "../src/pre-auction";

const stats: PlayerSeasonStats[] = [{
  season: 2026, matches: 14, source: "Cricsheet",
  batting: { innings: 13, runs: 520, balls: 350, fours: 50, sixes: 24, average: 43.3, strikeRate: 148.5, fifties: 4, hundreds: 0 },
  bowling: { innings: 4, balls: 48, overs: "8.0", runsConceded: 60, wickets: 3, economy: 7.5, average: 20, bestFigures: { wickets: 2, runs: 15 } },
}];

const input = {
  auctionId: "agent-test", seed: 42,
  ruleset: {
    id: "agent-test-simulation", season: 2026, format: "MINI" as const,
    pursePerFranchiseLakhs: 13_000, minimumSquadSize: 0, maximumSquadSize: 25,
    maximumOverseasSquadSize: 8, bidIncrementLakhs: 25,
    evidence: { status: "SIMULATION" as const, effectiveSeason: 2026, note: "Test-only simulated auction rules." },
    allowSimulationAssumptions: true,
  },
  players: [{
    id: "p1", displayName: "Test Player", role: "ALL_ROUNDER" as const,
    nationality: "INDIAN" as const, registrationStatus: "REGISTERED" as const,
    basePrice: { amountLakhs: 100, basis: "SIMULATED" as const },
  }],
  franchises: [
    { id: "alpha", displayName: "Alpha", remainingPurseLakhs: 1_000, initialSquadPlayerIds: [] },
    { id: "beta", displayName: "Beta", remainingPurseLakhs: 1_000, initialSquadPlayerIds: [] },
  ],
};

const strategy = (overrides: Partial<FranchiseBidderStrategy> = {}): FranchiseBidderStrategy => ({
  version: "baseline-v1", franchiseId: "alpha",
  targetRoleCounts: { ALL_ROUNDER: 2 }, riskToleranceBps: 5_000, aggressionBps: 5_000,
  maximumNeedPremiumBps: 3_000, maximumRiskPremiumBps: 1_000, maximumAggressionPremiumBps: 1_000,
  purseReserveLakhs: 100, ...overrides,
});

function openLot() {
  let state = createAuctionState(input);
  const result = applyAuctionCommand(state, { type: "NOMINATE", playerId: "p1", expectedVersion: state.version });
  if (!result.accepted) throw new Error("test fixture failed to nominate player");
  state = result.state;
  return state;
}

describe("independent franchise bidding policy", () => {
  const estimate = estimatePlayerValue("p1", "ALL_ROUNDER", stats, 2026);

  it("proposes the next legal bid but leaves state mutation to the kernel", () => {
    const state = openLot();
    const decision = decideFranchiseBid(state, strategy(), estimate);
    expect(decision.action).toBe("BID");
    expect(decision.command).toMatchObject({ type: "BID", franchiseId: "alpha", amountLakhs: 100, expectedVersion: state.version });
    expect(state.version).toBe(1);
    if (decision.command) expect(applyAuctionCommand(state, decision.command).accepted).toBe(true);
  });

  it("fails closed on malformed or overflowing valuation estimates", () => {
    const state = openLot();
    expect(decideFranchiseBid(state, strategy(), { ...estimate, confidenceBps: Number.NaN }))
      .toMatchObject({ action: "PASS", reason: "NO_ESTIMATE" });
    expect(decideFranchiseBid(state, strategy(), { ...estimate, simulatedValueLakhs: Number.MAX_SAFE_INTEGER }))
      .toMatchObject({ action: "PASS", reason: "NO_ESTIMATE" });
  });

  it("passes when the model has no usable value estimate", () => {
    const state = openLot();
    const noEstimate = estimatePlayerValue("p1", "ALL_ROUNDER", [], 2026);
    expect(decideFranchiseBid(state, strategy(), noEstimate)).toMatchObject({ action: "PASS", reason: "NO_ESTIMATE" });
  });

  it("keeps a purse reserve and passes when the next increment breaches it", () => {
    const state = openLot();
    const lowPurseState = {
      ...state,
      franchises: {
        ...state.franchises,
        alpha: { ...state.franchises.alpha!, remainingPurseLakhs: 150 },
      },
    };
    const decision = decideFranchiseBid(lowPurseState, strategy({ purseReserveLakhs: 100 }), estimate);
    expect(decision).toMatchObject({ action: "PASS", reason: "PURSE_RESERVE" });
  });

  it("makes risk, aggression and role need independently affect willingness to pay", () => {
    const state = openLot();
    const cautious = decideFranchiseBid(state, strategy({ riskToleranceBps: 0, aggressionBps: 0, maximumNeedPremiumBps: 0 }), estimate);
    const aggressive = decideFranchiseBid(state, strategy({ riskToleranceBps: 10_000, aggressionBps: 10_000 }), estimate);
    expect(aggressive.maximumWillingnessToPayLakhs).toBeGreaterThan(cautious.maximumWillingnessToPayLakhs);
  });

  it("estimates rival demand only from public squad, purse and eligibility state", () => {
    const state = openLot();
    const demand = estimateRivalDemand(state, "p1", "alpha");
    expect(demand.map((item) => item.franchiseId)).toEqual(["beta"]);
    expect(demand.every((item) => item.evidence === "PUBLIC_STATE_HEURISTIC")).toBe(true);
  });

  it("uses the kernel's progressive bid bands instead of a fixed increment", () => {
    const progressiveInput = {
      ...input,
      ruleset: {
        ...input.ruleset,
        bidIncrementBands: [
          { upToLakhs: 100, incrementLakhs: 25 },
          { upToLakhs: null, incrementLakhs: 50 },
        ],
      },
    };
    let state = createAuctionState(progressiveInput);
    const nomination = applyAuctionCommand(state, { type: "NOMINATE", playerId: "p1", expectedVersion: state.version });
    expect(nomination.accepted).toBe(true);
    if (!nomination.accepted) return;
    const openingBid = applyAuctionCommand(nomination.state, { type: "BID", franchiseId: "alpha", amountLakhs: 100, expectedVersion: nomination.state.version });
    expect(openingBid.accepted).toBe(true);
    if (!openingBid.accepted) return;
    const decision = decideFranchiseBid(openingBid.state, strategy({ franchiseId: "beta" }), { ...estimate, simulatedValueLakhs: 1_000 });
    expect(decision.action).toBe("BID");
    expect(decision.command?.amountLakhs).toBe(150);
  });

  it("passes instead of bidding against its own standing bid", () => {
    const state = openLot();
    const bid = applyAuctionCommand(state, { type: "BID", franchiseId: "alpha", amountLakhs: 100, expectedVersion: state.version });
    expect(bid.accepted).toBe(true);
    if (!bid.accepted) return;
    expect(decideFranchiseBid(bid.state, strategy(), estimate)).toMatchObject({ action: "PASS", reason: "ALREADY_HIGHEST_BIDDER" });
  });

  it("does not bid beyond the model's willingness-to-pay ceiling", () => {
    const state = openLot();
    const lowEstimate = { ...estimate, simulatedValueLakhs: 50 };
    expect(decideFranchiseBid(state, strategy(), lowEstimate)).toMatchObject({ action: "PASS", reason: "VALUE_CEILING" });
  });
});
