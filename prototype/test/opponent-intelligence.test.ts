import { describe, expect, it } from "vitest";
import {
  applyAuctionCommand,
  createAuctionState,
  type AuctionCommand,
  type AuctionPlayer,
  type AuctionState,
} from "../src/engine/auction/kernel";
import { getOpponentIntelligenceReports } from "../src/agents/opponent-intelligence";

function makeState(
  playerCount = 10,
  options: { readonly matchingRights?: boolean; readonly allowWithdrawals?: boolean } = {},
): AuctionState {
  const players: AuctionPlayer[] = Array.from({ length: playerCount }, (_, index) => ({
    id: "player-" + index,
    displayName: "Fictional Player " + index,
    role: index < 8 ? "BATTER" : "BOWLER",
    nationality: "INDIAN",
    registrationStatus: "REGISTERED",
    basePrice: { amountLakhs: 100, basis: "SIMULATED" },
  }));
  return createAuctionState({
    auctionId: "public-intelligence-test",
    seed: 2027,
    ruleset: {
      id: "public-intelligence-v1", season: 2027, format: "CUSTOM",
      pursePerFranchiseLakhs: 10_000, minimumSquadSize: 0,
      maximumSquadSize: 25, maximumOverseasSquadSize: 8,
      bidIncrementLakhs: 25,
      matchingRightsEnabled: options.matchingRights ?? false,
      allowLotWithdrawals: options.allowWithdrawals ?? false,
      evidence: { status: "SIMULATION", effectiveSeason: 2027, note: "Test fixture." },
      allowSimulationAssumptions: true,
    },
    players,
    franchises: [
      { id: "alpha", displayName: "Alpha", remainingPurseLakhs: 10_000, initialSquadPlayerIds: [] },
      { id: "beta", displayName: "Beta", remainingPurseLakhs: 10_000, initialSquadPlayerIds: [] },
      {
        id: "gamma", displayName: "Gamma", remainingPurseLakhs: 10_000,
        initialSquadPlayerIds: [],
        matchingRightsPlayerIds: options.matchingRights ? ["player-0", "player-1"] : [],
      },
    ],
  });
}

type WithoutExpectedVersion<Command> = Command extends { readonly expectedVersion: number }
  ? Omit<Command, "expectedVersion">
  : never;
type FixtureCommand = WithoutExpectedVersion<AuctionCommand>;

function apply(state: AuctionState, command: FixtureCommand): AuctionState {
  const result = applyAuctionCommand(state, { ...command, expectedVersion: state.version } as AuctionCommand);
  if (!result.accepted) throw new Error("Fixture command rejected: " + result.code + " " + result.message);
  return result.state;
}

function observeTenLots(): AuctionState {
  let state = makeState(10, { matchingRights: true });
  for (let index = 0; index < 10; index += 1) {
    state = apply(state, { type: "NOMINATE", playerId: "player-" + index });
    state = apply(state, { type: "PASS", franchiseId: "gamma" });
    state = apply(state, { type: "BID", franchiseId: "alpha", amountLakhs: 100 });
    state = apply(state, { type: "BID", franchiseId: "beta", amountLakhs: 125 });
    state = apply(state, { type: "PASS", franchiseId: "alpha" });
    state = apply(state, { type: "CLOSE_LOT" });
    if (index === 0) state = apply(state, { type: "EXERCISE_RTM", franchiseId: "gamma" });
    else if (index === 1) state = apply(state, { type: "DECLINE_RTM", franchiseId: "gamma" });
  }
  return apply(state, { type: "COMPLETE_AUCTION" });
}

describe("public-event-only opponent intelligence", () => {
  it("returns neutral, wide-uncertainty reports before any rival decisions", () => {
    const reports = getOpponentIntelligenceReports(makeState(), "alpha");
    expect(reports.map((report) => report.franchiseId)).toEqual(["beta", "gamma"]);
    for (const report of reports) {
      expect(report).toMatchObject({
        source: "PUBLIC_AUCTION_EVENTS",
        observedBids: 0,
        observedPasses: 0,
        observationCount: 0,
        bidParticipationBps: 5_000,
        bidParticipationLowerBps: 0,
        bidParticipationUpperBps: 10_000,
        averageBidPremiumBps: null,
        confidence: "LOW",
        tendency: "INSUFFICIENT_EVIDENCE",
      });
      expect(report.roleActivity.BATTER.observations).toBe(0);
      expect(report.roleActivity.BOWLER.observations).toBe(0);
    }
  });

  it("learns only public bid/pass behaviour, role activity and bid premiums", () => {
    const state = observeTenLots();
    const reports = getOpponentIntelligenceReports(state, "alpha");
    const beta = reports.find((report) => report.franchiseId === "beta")!;
    const gamma = reports.find((report) => report.franchiseId === "gamma")!;

    expect(beta).toMatchObject({
      observedBids: 10,
      observedPasses: 0,
      observationCount: 10,
      bidParticipationBps: 9_167,
      averageBidPremiumBps: 2_500,
      confidence: "HIGH",
      tendency: "FREQUENT_BIDDER",
      source: "PUBLIC_AUCTION_EVENTS",
    });
    expect(beta.bidParticipationLowerBps).toBeGreaterThan(0);
    expect(beta.bidParticipationUpperBps).toBe(10_000);
    expect(beta.roleActivity.BATTER).toEqual({ bids: 8, passes: 0, observations: 8 });
    expect(beta.roleActivity.BOWLER).toEqual({ bids: 2, passes: 0, observations: 2 });

    expect(gamma).toMatchObject({
      observedBids: 0,
      observedPasses: 10,
      observationCount: 10,
      bidParticipationBps: 833,
      averageBidPremiumBps: null,
      confidence: "HIGH",
      tendency: "SELECTIVE_BIDDER",
    });
    expect(gamma.roleActivity.BATTER).toEqual({ bids: 0, passes: 8, observations: 8 });
    expect(gamma.roleActivity.BOWLER).toEqual({ bids: 0, passes: 2, observations: 2 });
  });

  it("uses an early-signal label below three observations and medium confidence from three", () => {
    let state = makeState(3);
    for (let index = 0; index < 3; index += 1) {
      state = apply(state, { type: "NOMINATE", playerId: "player-" + index });
        state = apply(state, { type: "PASS", franchiseId: "gamma" });
      state = apply(state, { type: "BID", franchiseId: "alpha", amountLakhs: 100 });
      state = apply(state, { type: "BID", franchiseId: "beta", amountLakhs: 125 });
      state = apply(state, { type: "PASS", franchiseId: "alpha" });
      state = apply(state, { type: "CLOSE_LOT" });
    }
    const reports = getOpponentIntelligenceReports(state, "alpha");
    expect(reports.find((report) => report.franchiseId === "beta")).toMatchObject({
      observationCount: 3, confidence: "MEDIUM", tendency: "FREQUENT_BIDDER",
    });
    expect(reports.find((report) => report.franchiseId === "gamma")).toMatchObject({
      observationCount: 3, confidence: "MEDIUM", tendency: "SELECTIVE_BIDDER",
    });
  });

  it("resets the active lot on withdrawal and does not attribute later observations to the withdrawn player", () => {
    let state = makeState(2, { allowWithdrawals: true });
    state = apply(state, { type: "NOMINATE", playerId: "player-0" });
    state = apply(state, { type: "WITHDRAW_LOT" });
    state = apply(state, { type: "NOMINATE", playerId: "player-1" });
    state = apply(state, { type: "PASS", franchiseId: "gamma" });
    const gamma = getOpponentIntelligenceReports(state, "alpha").find((report) => report.franchiseId === "gamma")!;
    expect(gamma.observationCount).toBe(1);
    expect(gamma.roleActivity.BATTER.passes).toBe(1);
  });

  it("does not count the user's own commands as opponent observations", () => {
    let state = makeState(1);
    state = apply(state, { type: "NOMINATE", playerId: "player-0" });
    state = apply(state, { type: "PASS", franchiseId: "alpha" });
    const reports = getOpponentIntelligenceReports(state, "alpha");
    expect(reports.every((report) => report.observationCount === 0)).toBe(true);
  });

  it("ignores malformed historical commands that cannot be attributed to a public lot", () => {
    const valid = makeState(1);
    const malformed = {
      ...valid,
      commandLog: [
        { type: "PASS", franchiseId: "beta", expectedVersion: 1 },
        { type: "NOMINATE", playerId: "missing-player", expectedVersion: 1 },
        { type: "BID", franchiseId: "unknown-franchise", amountLakhs: 100, expectedVersion: 2 },
        { type: "PASS", franchiseId: "beta", expectedVersion: 3 },
      ],
    } as unknown as AuctionState;
    const reports = getOpponentIntelligenceReports(malformed, "alpha");
    expect(reports.every((report) => report.observationCount === 0)).toBe(true);
  });

  it("rejects a missing or unknown perspective franchise", () => {
    expect(() => getOpponentIntelligenceReports(makeState(), "")).toThrow(/perspectiveFranchiseId/);
    expect(() => getOpponentIntelligenceReports(makeState(), "unknown")).toThrow(/not part of this auction/);
  });
});
