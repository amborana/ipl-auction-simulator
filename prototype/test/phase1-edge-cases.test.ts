import { describe, expect, it } from "vitest";
import {
  applyAuctionCommand,
  createAuctionState,
  getRequiredBidAmount,
  replayAuction,
  type AuctionCommand,
  type AuctionPlayer,
  type AuctionPrice,
  type AuctionRuleset,
  type AuctionState,
  type CreateAuctionInput,
} from "../src/engine/auction/kernel";
import {
  decideFranchiseBid,
  estimateRivalDemand,
  validateFranchiseBidderStrategy,
  type FranchiseBidderStrategy,
} from "../src/agents/franchise-bidder";
import { runAgentAuction, shouldExerciseMatchingRight } from "../src/agents/simulate-auction";
import type { PlayerValuationEstimate } from "../src/valuation";

const ruleset: AuctionRuleset = {
  id: "edge-simulation-v1", season: 2027, format: "MINI",
  pursePerFranchiseLakhs: 1000, minimumSquadSize: 0, maximumSquadSize: 5,
  maximumOverseasSquadSize: 2, bidIncrementLakhs: 25,
  evidence: { status: "SIMULATION", effectiveSeason: 2027, note: "Edge-case simulation fixture." },
  allowSimulationAssumptions: true,
};
const players: AuctionPlayer[] = [
  { id: "indian", displayName: "Indian", role: "BATTER", nationality: "INDIAN", registrationStatus: "REGISTERED", basePrice: { amountLakhs: 100, basis: "SIMULATED" } },
  { id: "overseas", displayName: "Overseas", role: "BOWLER", nationality: "OVERSEAS", registrationStatus: "REGISTERED", basePrice: { amountLakhs: 100, basis: "SIMULATED" } },
  { id: "overseas-2", displayName: "Overseas Two", role: "BOWLER", nationality: "OVERSEAS", registrationStatus: "REGISTERED", basePrice: { amountLakhs: 100, basis: "SIMULATED" } },
  { id: "unknown", displayName: "Unknown", role: "UNCLASSIFIED", nationality: "UNKNOWN", registrationStatus: "REGISTERED", basePrice: { amountLakhs: 100, basis: "SIMULATED" } },
  { id: "unregistered", displayName: "Unregistered", role: "ALL_ROUNDER", nationality: "INDIAN", registrationStatus: "UNREGISTERED", basePrice: { amountLakhs: 100, basis: "SIMULATED" } },
  { id: "retained", displayName: "Retained", role: "WICKET_KEEPER", nationality: "INDIAN", registrationStatus: "RETAINED", basePrice: { amountLakhs: 100, basis: "SIMULATED" } },
];
const franchises = [
  { id: "alpha", displayName: "Alpha", remainingPurseLakhs: 1000, initialSquadPlayerIds: [] as string[] },
  { id: "beta", displayName: "Beta", remainingPurseLakhs: 1000, initialSquadPlayerIds: [] as string[] },
];
function makeInput(overrides: Omit<Partial<CreateAuctionInput>, "ruleset"> & { ruleset?: Partial<AuctionRuleset> } = {}): CreateAuctionInput {
  return {
    auctionId: overrides.auctionId ?? "edge-auction", seed: overrides.seed ?? 7, ruleset: { ...ruleset, ...overrides.ruleset },
    players: overrides.players ?? players,
    franchises: overrides.franchises ?? franchises,
  };
}
function makeState(overrides: Partial<CreateAuctionInput> & { ruleset?: Partial<AuctionRuleset> } = {}): AuctionState {
  return createAuctionState(makeInput(overrides));
}
type CommandInput = AuctionCommand extends infer Command ? Command extends AuctionCommand ? Omit<Command, "expectedVersion"> : never : never;
function command(state: AuctionState, input: CommandInput): AuctionCommand {
  return { ...input, expectedVersion: state.version } as AuctionCommand;
}
function apply(state: AuctionState, input: CommandInput) {
  return applyAuctionCommand(state, command(state, input));
}
function open(state = makeState(), playerId = "indian") {
  const result = apply(state, { type: "NOMINATE", playerId });
  if (!result.accepted) throw new Error("Fixture nomination failed: " + result.code);
  return result.state;
}
function sell(state = open()) {
  let next = state;
  for (const cmd of [
    { type: "BID", franchiseId: "alpha", amountLakhs: 100 },
    { type: "CLOSE_LOT" },
  ] as const) {
    const result = apply(next, cmd);
    if (!result.accepted) throw new Error("Fixture command failed: " + result.code);
    next = result.state;
  }
  return next;
}

describe("auction kernel validation branch coverage", () => {
  it.each([
    ["empty ruleset id", { id: "" }, /ruleset id/],
    ["unsupported format", { format: "TEST" }, /format is unsupported/],
    ["unsupported evidence status", { evidence: { ...ruleset.evidence, status: "UNKNOWN" } }, /evidence status is invalid/],
    ["season below supported range", { season: 2007 }, /season must/],
    ["non-positive purse", { pursePerFranchiseLakhs: 0 }, /pursePerFranchiseLakhs/],
    ["negative minimum squad", { minimumSquadSize: -1 }, /squad size bounds/],
    ["zero maximum squad", { maximumSquadSize: 0 }, /squad size bounds/],
    ["minimum greater than maximum", { minimumSquadSize: 6 }, /squad size bounds/],
    ["negative overseas maximum", { maximumOverseasSquadSize: -1 }, /maximumOverseasSquadSize/],
    ["overseas maximum exceeds squad maximum", { maximumOverseasSquadSize: 6 }, /maximumOverseasSquadSize/],
    ["zero bid increment", { bidIncrementLakhs: 0 }, /bidIncrementLakhs/],
    ["effective season too early", { evidence: { ...ruleset.evidence, effectiveSeason: 2007 } }, /effective season/],
    ["effective season after ruleset season", { evidence: { ...ruleset.evidence, effectiveSeason: 2028 } }, /effective season/],
    ["empty evidence note", { evidence: { ...ruleset.evidence, note: " " } }, /effective season/],
    ["verified rules without source", { evidence: { status: "VERIFIED", effectiveSeason: 2027, note: "Verified" } }, /HTTP\(S\) source URL/],
    ["non-boolean simulation opt-in", { allowSimulationAssumptions: "yes" }, /must be explicit/],
    ["simulation rules without opt-in", { allowSimulationAssumptions: false }, /allowSimulationAssumptions=true/],
  ] as Array<[string, Record<string, unknown>, RegExp]>)("rejects %s", (_name, patch, message) => {
    expect(() => createAuctionState(makeInput({ ruleset: patch as Partial<AuctionRuleset> }))).toThrow(message);
  });

  it("validates verified HTTP and HTTPS rule sources", () => {
    for (const sourceUrl of ["https://example.test/rules", "http://example.test/rules"]) {
      expect(() => createAuctionState(makeInput({
        ruleset: {
          ...ruleset,
          evidence: { status: "VERIFIED", effectiveSeason: 2027, sourceUrl, note: "Source-backed test rules." },
          allowSimulationAssumptions: false,
        },
        players: [{ ...players[0]!, basePrice: { amountLakhs: 100, basis: "OFFICIAL", sourceUrl } }],
      }))).not.toThrow();
    }
    expect(() => createAuctionState(makeInput({
      ruleset: { ...ruleset, evidence: { status: "VERIFIED", effectiveSeason: 2027, sourceUrl: " ftp://bad", note: "Bad URL" }, allowSimulationAssumptions: false },
      players: [{ ...players[0]!, basePrice: { amountLakhs: 100, basis: "OFFICIAL", sourceUrl: " ftp://bad" } }],
    }))).toThrow(/HTTP\(S\) source URL/);
  });

  it.each([
    ["empty player id", { id: "" }, /player id and displayName/],
    ["empty player name", { displayName: " " }, /player id and displayName/],
    ["unsupported role", { role: "COACH" }, /player role/],
    ["unsupported nationality", { nationality: "MARS" }, /player nationality/],
    ["unsupported registration", { registrationStatus: "PENDING" }, /registration status/],
    ["unsupported price basis", { basePrice: { amountLakhs: 100, basis: "UNKNOWN" } }, /base price basis/],
    ["zero reserve", { basePrice: { amountLakhs: 0, basis: "SIMULATED" } }, /positive safe integer/],
    ["fractional reserve", { basePrice: { amountLakhs: 1.5, basis: "SIMULATED" } }, /positive safe integer/],
    ["official price without source", { basePrice: { amountLakhs: 100, basis: "OFFICIAL" } }, /HTTP\(S\) source URL/],
  ] as Array<[string, Record<string, unknown>, RegExp]>)("rejects %s", (_name, patch, message) => {
    expect(() => createAuctionState(makeInput({
      players: [{ ...players[0]!, ...patch } as unknown as AuctionPlayer, ...players.slice(1)],
    }))).toThrow(message);
  });

  it("rejects simulated reserve prices when simulation assumptions are disabled", () => {
    expect(() => createAuctionState(makeInput({
      ruleset: {
        ...ruleset,
        evidence: { status: "VERIFIED", effectiveSeason: 2027, sourceUrl: "https://example.test/rules", note: "Verified rules." },
        allowSimulationAssumptions: false,
      },
    }))).toThrow(/player base price simulated prices/);
  });

  it("rejects malformed auction ids, seeds, empty player pools and duplicate player ids", () => {
    expect(() => createAuctionState(makeInput({ auctionId: " " }))).toThrow(/auctionId/);
    expect(() => createAuctionState(makeInput({ seed: -1 }))).toThrow(/seed/);
    expect(() => createAuctionState(makeInput({ players: [] }))).toThrow(/player pool/);
    expect(() => createAuctionState(makeInput({ players: [players[0]!, players[0]!] }))).toThrow(/player ids must be unique/);
  });

  it.each([
    ["empty franchise id", [{ ...franchises[0]!, id: " " }, franchises[1]!], /franchise ids/],
    ["empty franchise name", [{ ...franchises[0]!, displayName: " " }, franchises[1]!], /franchise ids/],
    ["duplicate franchise id", [franchises[0]!, { ...franchises[1]!, id: "alpha" }], /franchise ids/],
    ["negative purse", [{ ...franchises[0]!, remainingPurseLakhs: -1 }, franchises[1]!], /remaining purse/],
    ["purse above ruleset", [{ ...franchises[0]!, remainingPurseLakhs: 1001 }, franchises[1]!], /remaining purse/],
    ["duplicate squad member", [{ ...franchises[0]!, initialSquadPlayerIds: ["indian", "indian"] }, franchises[1]!], /duplicate players/],
    ["unknown squad player", [{ ...franchises[0]!, initialSquadPlayerIds: ["missing"] }, franchises[1]!], /unknown player/],
    ["unknown nationality in initial squad", [{ ...franchises[0]!, initialSquadPlayerIds: ["unknown"] }, franchises[1]!], /nationality must be known/],
    ["overseas squad cap", [{ ...franchises[0]!, initialSquadPlayerIds: ["overseas", "overseas"] }, franchises[1]!], /duplicate players/],
  ] as Array<[string, CreateAuctionInput["franchises"], RegExp]>)("rejects franchise setup: %s", (_name, setup, message) => {
    expect(() => createAuctionState(makeInput({ franchises: setup }))).toThrow(message);
  });

  it("rejects initial squads above roster size, duplicated ownership, overseas overflow and fewer than two franchises", () => {
    expect(() => createAuctionState(makeInput({
      ruleset: { ...ruleset, maximumSquadSize: 1, maximumOverseasSquadSize: 1 },
      franchises: [{ ...franchises[0]!, initialSquadPlayerIds: ["indian", "overseas"] }, franchises[1]!],
    }))).toThrow(/maximumSquadSize/);
    expect(() => createAuctionState(makeInput({
      franchises: [
        { ...franchises[0]!, initialSquadPlayerIds: ["indian"] },
        { ...franchises[1]!, initialSquadPlayerIds: ["indian"] },
      ],
    }))).toThrow(/multiple initial squads/);
    expect(() => createAuctionState(makeInput({
      ruleset: { ...ruleset, maximumOverseasSquadSize: 1 },
      franchises: [{ ...franchises[0]!, initialSquadPlayerIds: ["overseas", "overseas-2"] }, franchises[1]!],
    }))).toThrow(/maximumOverseasSquadSize/);
    expect(() => createAuctionState(makeInput({ franchises: [franchises[0]!] }))).toThrow(/at least two franchises/);
  });
});

describe("auction command rejection and completion paths", () => {
  it("rejects negative, non-finite and stale command versions without changing state", () => {
    const state = makeState();
    for (const expectedVersion of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(applyAuctionCommand(state, { type: "NOMINATE", playerId: "indian", expectedVersion }))
        .toMatchObject({ accepted: false, code: "INVALID_COMMAND" });
    }
    expect(applyAuctionCommand(state, { type: "NOMINATE", playerId: "indian", expectedVersion: 1 }))
      .toMatchObject({ accepted: false, code: "STALE_VERSION" });
    expect(state.version).toBe(0);
    expect(state.events).toHaveLength(0);
  });

  it("rejects commands after completion and invalid phase commands", () => {
    const ready = makeState();
    const completed = apply(ready, { type: "COMPLETE_AUCTION" });
    expect(completed.accepted).toBe(true);
    if (!completed.accepted) return;
    expect(apply(completed.state, { type: "NOMINATE", playerId: "indian" }))
      .toMatchObject({ accepted: false, code: "INVALID_PHASE" });
    expect(apply(ready, { type: "BID", franchiseId: "alpha", amountLakhs: 100 }))
      .toMatchObject({ accepted: false, code: "INVALID_PHASE" });
    expect(apply(ready, { type: "CLOSE_LOT" })).toMatchObject({ accepted: false, code: "INVALID_PHASE" });
    expect(apply(open(ready), { type: "NOMINATE", playerId: "overseas" }))
      .toMatchObject({ accepted: false, code: "INVALID_PHASE" });
    expect(apply(open(ready), { type: "COMPLETE_AUCTION" }))
      .toMatchObject({ accepted: false, code: "INVALID_PHASE" });
  });

  it("rejects unknown, unregistered, retained and already-owned nominations", () => {
    const state = makeState();
    expect(apply(state, { type: "NOMINATE", playerId: "missing" })).toMatchObject({ accepted: false, code: "UNKNOWN_PLAYER" });
    expect(apply(state, { type: "NOMINATE", playerId: "unregistered" })).toMatchObject({ accepted: false, code: "PLAYER_NOT_REGISTERED" });
    expect(apply(state, { type: "NOMINATE", playerId: "retained" })).toMatchObject({ accepted: false, code: "PLAYER_NOT_REGISTERED" });
    const owned = makeState({ franchises: [
      { ...franchises[0]!, initialSquadPlayerIds: ["indian"] }, franchises[1]!,
    ] });
    expect(apply(owned, { type: "NOMINATE", playerId: "indian" })).toMatchObject({ accepted: false, code: "PLAYER_ALREADY_OWNED" });
  });

  it("rejects an already sold or previously nominated player", () => {
    const sold = sell();
    expect(apply(sold, { type: "NOMINATE", playerId: "indian" })).toMatchObject({ accepted: false, code: "PLAYER_ALREADY_SOLD" });
    const unsoldStart = open();
    const unsold = apply(unsoldStart, { type: "CLOSE_LOT" });
    expect(unsold.accepted).toBe(true);
    if (!unsold.accepted) return;
    expect(apply(unsold.state, { type: "NOMINATE", playerId: "indian" })).toMatchObject({ accepted: false, code: "PLAYER_ALREADY_NOMINATED" });
  });

  it("rejects a simulated price if an inconsistent restored state disables simulation assumptions", () => {
    const valid = makeState();
    const inconsistent = {
      ...valid,
      ruleset: { ...valid.ruleset, allowSimulationAssumptions: false },
    } as AuctionState;
    expect(apply(inconsistent, { type: "NOMINATE", playerId: "indian" }))
      .toMatchObject({ accepted: false, code: "INVALID_COMMAND" });
  });

  it("rejects unknown franchises, invalid bid values, self-bids and wrong increments", () => {
    const nominated = open();
    expect(apply(nominated, { type: "BID", franchiseId: "missing", amountLakhs: 100 }))
      .toMatchObject({ accepted: false, code: "UNKNOWN_FRANCHISE" });
    for (const amountLakhs of [0, -1, 1.5, Number.NaN]) {
      expect(apply(nominated, { type: "BID", franchiseId: "alpha", amountLakhs }))
        .toMatchObject({ accepted: false, code: "INVALID_BID_AMOUNT" });
    }
    const firstBid = apply(nominated, { type: "BID", franchiseId: "alpha", amountLakhs: 100 });
    expect(firstBid.accepted).toBe(true);
    if (!firstBid.accepted) return;
    expect(apply(firstBid.state, { type: "BID", franchiseId: "alpha", amountLakhs: 125 }))
      .toMatchObject({ accepted: false, code: "ALREADY_HIGHEST_BIDDER" });
    expect(apply(firstBid.state, { type: "BID", franchiseId: "beta", amountLakhs: 150 }))
      .toMatchObject({ accepted: false, code: "BID_INCREMENT" });
  });

  it("enforces purse, squad and overseas constraints on bids", () => {
    const nominated = open(makeState({ franchises: [
      franchises[0]!, { ...franchises[1]!, remainingPurseLakhs: 100 },
    ] }));
    const firstBid = apply(nominated, { type: "BID", franchiseId: "alpha", amountLakhs: 100 });
    expect(firstBid.accepted).toBe(true);
    if (!firstBid.accepted) return;
    expect(apply(firstBid.state, { type: "BID", franchiseId: "beta", amountLakhs: 125 }))
      .toMatchObject({ accepted: false, code: "INSUFFICIENT_PURSE" });

    const squadLimited = open(makeState({
      ruleset: { ...ruleset, maximumSquadSize: 1, maximumOverseasSquadSize: 1 },
      franchises: [
        franchises[0]!,
        { ...franchises[1]!, initialSquadPlayerIds: ["overseas"] },
      ],
    }));
    expect(apply(squadLimited, { type: "BID", franchiseId: "beta", amountLakhs: 100 }))
      .toMatchObject({ accepted: false, code: "SQUAD_LIMIT" });

    const overseasLimited = open(makeState({
      ruleset: { ...ruleset, maximumOverseasSquadSize: 1 },
      franchises: [
        { ...franchises[0]!, initialSquadPlayerIds: ["overseas"] },
        franchises[1]!,
      ],
    }), "overseas-2");
    expect(apply(overseasLimited, { type: "BID", franchiseId: "alpha", amountLakhs: 100 }))
      .toMatchObject({ accepted: false, code: "OVERSEAS_LIMIT" });
  });

  it("rejects a close if a restored winning franchise no longer satisfies purse constraints", () => {
    let state = open();
    const bid = apply(state, { type: "BID", franchiseId: "alpha", amountLakhs: 100 });
    expect(bid.accepted).toBe(true);
    if (!bid.accepted) return;
    state = {
      ...bid.state,
      franchises: {
        ...bid.state.franchises,
        alpha: { ...bid.state.franchises.alpha!, remainingPurseLakhs: 0 },
      },
    };
    expect(apply(state, { type: "CLOSE_LOT" })).toMatchObject({ accepted: false, code: "INSUFFICIENT_PURSE" });
  });

  it("completes a valid auction and rejects a short squad", () => {
    const tooSmall = makeState({ ruleset: { ...ruleset, minimumSquadSize: 1 } });
    expect(apply(tooSmall, { type: "COMPLETE_AUCTION" })).toMatchObject({ accepted: false, code: "MINIMUM_SQUAD_NOT_MET" });
    const complete = apply(makeState(), { type: "COMPLETE_AUCTION" });
    expect(complete).toMatchObject({ accepted: true, state: { phase: "COMPLETED" } });
  });

  it("rejects invalid replay commands with the offending command and code", () => {
    expect(() => replayAuction(makeInput(), [
      { type: "NOMINATE", playerId: "indian", expectedVersion: 0 },
      { type: "BID", franchiseId: "alpha", amountLakhs: 125, expectedVersion: 1 },
    ])).toThrow(/replay rejected command BID: BID_INCREMENT/);
  });
});


const valuation: PlayerValuationEstimate = {
  playerId: "indian", evaluationSeason: 2027, role: "BATTER",
  modelVersion: "role-weighted-performance-v1", calibrationVersion: "edge-test-v1",
  performanceIndexBps: 6000, confidenceBps: 9000, simulatedValueLakhs: 250,
  seasonsUsed: [2026], weightedMatches: 10, features: [], explanation: ["Test estimate."],
};
const baseStrategy: FranchiseBidderStrategy = {
  version: "edge-agent-v1", franchiseId: "alpha",
  targetRoleCounts: { BATTER: 2 }, riskToleranceBps: 5000, aggressionBps: 5000,
  maximumNeedPremiumBps: 2000, maximumRiskPremiumBps: 1000,
  maximumAggressionPremiumBps: 1000, purseReserveLakhs: 100,
};
const strategiesFor = (ids = ["alpha", "beta"]): FranchiseBidderStrategy[] => ids.map((franchiseId) => ({
  ...baseStrategy, franchiseId,
}));
const estimatesFor = (playerId = "indian"): Record<string, PlayerValuationEstimate> => ({
  [playerId]: { ...valuation, playerId },
});

describe("franchise bidder validation and decision branches", () => {
  it("rejects empty identity, malformed basis points, invalid reserves and invalid role targets", () => {
    expect(() => validateFranchiseBidderStrategy({ ...baseStrategy, version: " " })).toThrow(/version and franchiseId/);
    expect(() => validateFranchiseBidderStrategy({ ...baseStrategy, franchiseId: " " })).toThrow(/version and franchiseId/);
    for (const field of ["riskToleranceBps", "aggressionBps", "maximumNeedPremiumBps", "maximumRiskPremiumBps", "maximumAggressionPremiumBps"] as const) {
      expect(() => validateFranchiseBidderStrategy({ ...baseStrategy, [field]: -1 })).toThrow(/between 0 and 10000/);
      expect(() => validateFranchiseBidderStrategy({ ...baseStrategy, [field]: 10001 })).toThrow(/between 0 and 10000/);
    }
    expect(() => validateFranchiseBidderStrategy({ ...baseStrategy, purseReserveLakhs: -1 })).toThrow(/non-negative safe integer/);
    expect(() => validateFranchiseBidderStrategy({ ...baseStrategy, targetRoleCounts: { BATTER: -1 } })).toThrow(/target role counts/);
    expect(() => validateFranchiseBidderStrategy({ ...baseStrategy, targetRoleCounts: { BATTER: undefined } as unknown as FranchiseBidderStrategy["targetRoleCounts"] })).toThrow(/target role counts/);
    expect(() => validateFranchiseBidderStrategy({ ...baseStrategy, targetRoleCounts: { COACH: 1 } as unknown as FranchiseBidderStrategy["targetRoleCounts"] })).toThrow(/unsupported role/);
  });

  it("returns no public rival demand for unknown players and filters excluded or ineligible franchises", () => {
    const state = open();
    expect(estimateRivalDemand(state, "missing")).toEqual([]);
    expect(estimateRivalDemand(state, "indian", "alpha").map((item) => item.franchiseId)).toEqual(["beta"]);
    const noPurse = makeState({ franchises: [
      { ...franchises[0]!, remainingPurseLakhs: 0 }, franchises[1]!,
    ] });
    expect(estimateRivalDemand(noPurse, "indian", "beta")).toEqual([]);
    const full = makeState({
      ruleset: { ...ruleset, maximumSquadSize: 1, maximumOverseasSquadSize: 1 },
      franchises: [
        { ...franchises[0]!, initialSquadPlayerIds: ["indian"] },
        franchises[1]!,
      ],
    });
    expect(estimateRivalDemand(full, "overseas", "beta")).toEqual([]);
    const overseasFull = makeState({
      ruleset: { ...ruleset, maximumOverseasSquadSize: 1 },
      franchises: [
        { ...franchises[0]!, initialSquadPlayerIds: ["overseas"] },
        franchises[1]!,
      ],
    });
    const demand = estimateRivalDemand(overseasFull, "overseas", "beta");
    expect(demand).toEqual([]);
    expect(estimateRivalDemand(overseasFull, "overseas").map((item) => item.franchiseId)).toEqual(["beta"]);
    const heldIndian = { id: "held-indian", displayName: "Held Indian", role: "BATTER" as const, nationality: "INDIAN" as const, registrationStatus: "RETAINED" as const, basePrice: { amountLakhs: 50, basis: "SIMULATED" as const } };
    const mixedSquad = makeState({
      players: [...players, heldIndian],
      franchises: [{ ...franchises[0]!, initialSquadPlayerIds: ["held-indian"] }, franchises[1]!],
    });
    expect(estimateRivalDemand(open(mixedSquad, "overseas"), "overseas", "beta").map((item) => item.franchiseId)).toEqual(["alpha"]);
  });

  it("passes safely for every missing, mismatched or unsupported decision input", () => {
    const ready = makeState();
    expect(decideFranchiseBid(ready, baseStrategy, valuation)).toMatchObject({ action: "PASS", reason: "AUCTION_NOT_OPEN" });
    const state = open();
    expect(decideFranchiseBid(state, { ...baseStrategy, franchiseId: "missing" }, valuation))
      .toMatchObject({ action: "PASS", reason: "UNKNOWN_FRANCHISE" });
    expect(decideFranchiseBid(state, baseStrategy, undefined)).toMatchObject({ action: "PASS", reason: "NO_ESTIMATE" });
    expect(decideFranchiseBid(state, baseStrategy, { ...valuation, playerId: "other" }))
      .toMatchObject({ action: "PASS", reason: "NO_ESTIMATE" });
    for (const confidenceBps of [-1, 10001, 1.5]) {
      expect(decideFranchiseBid(state, baseStrategy, { ...valuation, confidenceBps }))
        .toMatchObject({ action: "PASS", reason: "NO_ESTIMATE" });
    }
    expect(decideFranchiseBid(state, baseStrategy, { ...valuation, simulatedValueLakhs: null }))
      .toMatchObject({ action: "PASS", reason: "NO_ESTIMATE" });
    expect(decideFranchiseBid(state, baseStrategy, { ...valuation, confidenceBps: 0 }))
      .toMatchObject({ action: "PASS", reason: "NO_ESTIMATE" });
    for (const simulatedValueLakhs of [0, -1, 1.5]) {
      expect(decideFranchiseBid(state, baseStrategy, { ...valuation, simulatedValueLakhs }))
        .toMatchObject({ action: "PASS", reason: "NO_ESTIMATE" });
    }
    const highBid = apply(state, { type: "BID", franchiseId: "alpha", amountLakhs: 100 });
    expect(highBid.accepted).toBe(true);
    if (highBid.accepted) {
      expect(decideFranchiseBid(highBid.state, baseStrategy, valuation))
        .toMatchObject({ action: "PASS", reason: "ALREADY_HIGHEST_BIDDER" });
    }
  });

  it("handles missing role targets, fulfilled role targets, budget reserves and value ceilings", () => {
    const state = open();
    expect(decideFranchiseBid(state, { ...baseStrategy, targetRoleCounts: {} }, valuation).action).toBe("BID");
    const withExistingBatter = makeState({
      players: [...players, { id: "held-batter", displayName: "Held Batter", role: "BATTER", nationality: "INDIAN", registrationStatus: "RETAINED", basePrice: { amountLakhs: 50, basis: "SIMULATED" } }],
      franchises: [
        { ...franchises[0]!, initialSquadPlayerIds: ["held-batter"] },
        franchises[1]!,
      ],
    });
    const openWithNeedMet = open(withExistingBatter);
    const fulfilled = decideFranchiseBid(openWithNeedMet, { ...baseStrategy, targetRoleCounts: { BATTER: 1 } }, valuation);
    expect(fulfilled.action).toBe("BID");
    expect(fulfilled.rationale.some((line) => line.includes("Role target is already met"))).toBe(true);
    const reserveState = {
      ...state,
      franchises: { ...state.franchises, alpha: { ...state.franchises.alpha!, remainingPurseLakhs: 100 } },
    };
    expect(decideFranchiseBid(reserveState, baseStrategy, valuation)).toMatchObject({ action: "PASS", reason: "PURSE_RESERVE" });
    expect(decideFranchiseBid(state, baseStrategy, { ...valuation, simulatedValueLakhs: 20 }))
      .toMatchObject({ action: "PASS", reason: "VALUE_CEILING" });
  });

  it("fails closed when a valid proposal is rejected by the authoritative kernel", () => {
    const held = { id: "held-batter", displayName: "Held Batter", role: "BATTER" as const, nationality: "INDIAN" as const, registrationStatus: "RETAINED" as const, basePrice: { amountLakhs: 50, basis: "SIMULATED" as const } };
    const state = open(makeState({
      ruleset: { ...ruleset, maximumSquadSize: 1, maximumOverseasSquadSize: 1 },
      players: [...players, held],
      franchises: [
        { ...franchises[0]!, initialSquadPlayerIds: ["held-batter"] },
        franchises[1]!,
      ],
    }));
    const decision = decideFranchiseBid(state, baseStrategy, valuation);
    expect(decision).toMatchObject({ action: "PASS", reason: "KERNEL_REJECTED" });
    expect(decision.rationale.some((line) => line.includes("SQUAD_LIMIT"))).toBe(true);
  });
});

describe("multi-agent auction input and loop branches", () => {
  it("rejects invalid start phase, turn limits, strategy references and nomination orders", () => {
    const state = makeState();
    expect(() => runAgentAuction({ initialState: open(state), nominationOrder: [], strategies: strategiesFor(), estimatesByPlayerId: {} }))
      .toThrow(/READY/);
    expect(() => runAgentAuction({ initialState: state, nominationOrder: [], strategies: strategiesFor(), estimatesByPlayerId: {}, maximumTurnsPerLot: 0 }))
      .toThrow(/maximumTurnsPerLot/);
    expect(() => runAgentAuction({ initialState: state, nominationOrder: [], strategies: strategiesFor().slice(1), estimatesByPlayerId: {} }))
      .toThrow(/exactly one strategy/);
    expect(() => runAgentAuction({ initialState: state, nominationOrder: [], strategies: strategiesFor(["missing", "beta"]), estimatesByPlayerId: {} }))
      .toThrow(/unknown franchise/);
    expect(() => runAgentAuction({ initialState: state, nominationOrder: [], strategies: strategiesFor(["alpha", "alpha"]), estimatesByPlayerId: {} }))
      .toThrow(/duplicate strategy/);
    expect(() => runAgentAuction({ initialState: state, nominationOrder: ["indian", "indian"], strategies: strategiesFor(), estimatesByPlayerId: {} }))
      .toThrow(/duplicate players/);
    expect(() => runAgentAuction({ initialState: state, nominationOrder: ["missing"], strategies: strategiesFor(), estimatesByPlayerId: {} }))
      .toThrow(/unknown player/);
  });

  it("records skipped nominations, passes without estimates and an incomplete minimum-squad result", () => {
    const skipped = runAgentAuction({
      initialState: makeState(), nominationOrder: ["unregistered"],
      strategies: strategiesFor(), estimatesByPlayerId: {},
    });
    expect(skipped.completed).toBe(true);
    expect(skipped.decisions[0]).toMatchObject({ action: "NOMINATION_SKIPPED", accepted: false });
    const noEstimate = runAgentAuction({
      initialState: makeState(), nominationOrder: ["indian"],
      strategies: strategiesFor(), estimatesByPlayerId: {},
    });
    expect(noEstimate.state.lotResults[0]).toMatchObject({ status: "UNSOLD" });
    const short = runAgentAuction({
      initialState: makeState({ ruleset: { ...ruleset, minimumSquadSize: 1 } }),
      nominationOrder: [], strategies: strategiesFor(), estimatesByPlayerId: {},
    });
    expect(short.completed).toBe(false);
    expect(short.completionError).toContain("MINIMUM_SQUAD_NOT_MET");
  });

  it("enforces maximum turns per lot and runs a seeded bidding loop to completion", () => {
    expect(() => runAgentAuction({
      initialState: makeState(), nominationOrder: ["indian"],
      strategies: strategiesFor(), estimatesByPlayerId: estimatesFor(), maximumTurnsPerLot: 1,
    })).toThrow(/maximumTurnsPerLot exceeded/);
    const result = runAgentAuction({
      initialState: makeState(), nominationOrder: ["indian"],
      strategies: strategiesFor(), estimatesByPlayerId: estimatesFor(),
    });
    expect(result.completed).toBe(true);
    expect(result.state.phase).toBe("COMPLETED");
    expect(result.state.lotResults).toHaveLength(1);
  });
});


describe("auctioneer controls, accelerated lots and progressive increments", () => {
  const progressiveBands = [
    { upToLakhs: 200, incrementLakhs: 25 },
    { upToLakhs: null, incrementLakhs: 50 },
  ] as const;

  it.each([
    ["non-array bands", null, /bidIncrementBands/],
    ["empty bands", [], /bidIncrementBands/],
    ["zero increment", [{ upToLakhs: null, incrementLakhs: 0 }], /bid increment band/],
    ["non-positive upper bound", [{ upToLakhs: 0, incrementLakhs: 25 }, { upToLakhs: null, incrementLakhs: 50 }], /bid increment band/],
    ["non-increasing upper bounds", [{ upToLakhs: 200, incrementLakhs: 25 }, { upToLakhs: 150, incrementLakhs: 50 }, { upToLakhs: null, incrementLakhs: 75 }], /bid increment band/],
    ["unbounded band before the end", [{ upToLakhs: null, incrementLakhs: 25 }, { upToLakhs: null, incrementLakhs: 50 }], /bid increment band/],
    ["bounded final band", [{ upToLakhs: 200, incrementLakhs: 25 }], /final bid increment band/],
  ] as Array<[string, unknown, RegExp]>)("rejects %s", (_name, bands, message) => {
    expect(() => createAuctionState(makeInput({
      ruleset: { ...ruleset, bidIncrementBands: bands as NonNullable<AuctionRuleset["bidIncrementBands"]> },
    }))).toThrow(message);
  });

  it("validates optional auction control flags and exposes no next bid without an open lot", () => {
    expect(() => createAuctionState(makeInput({ ruleset: { ...ruleset, allowAcceleratedLots: "yes" as unknown as boolean } })))
      .toThrow(/allowAcceleratedLots/);
    expect(() => createAuctionState(makeInput({ ruleset: { ...ruleset, allowLotWithdrawals: "yes" as unknown as boolean } })))
      .toThrow(/allowLotWithdrawals/);
    expect(getRequiredBidAmount(makeState())).toBeNull();
  });

  it("uses progressive bid increments at each configured threshold", () => {
    let state = open(makeState({ ruleset: { ...ruleset, bidIncrementBands: progressiveBands } }));
    expect(getRequiredBidAmount(state)).toBe(100);
    for (const [franchiseId, amount, expectedNext] of [
      ["alpha", 100, 125],
      ["beta", 125, 150],
      ["alpha", 150, 175],
      ["beta", 175, 200],
      ["alpha", 200, 250],
      ["beta", 250, 300],
    ] as const) {
      const result = apply(state, { type: "BID", franchiseId, amountLakhs: amount });
      expect(result.accepted).toBe(true);
      if (!result.accepted) return;
      state = result.state;
      expect(getRequiredBidAmount(state)).toBe(expectedNext);
    }
  });

  it("withdraws a lot without charging a franchise and permits only configured accelerated re-entry", () => {
    const disabled = open();
    expect(apply(disabled, { type: "WITHDRAW_LOT" }))
      .toMatchObject({ accepted: false, code: "LOT_WITHDRAWAL_DISABLED" });
    expect(apply(makeState(), { type: "WITHDRAW_LOT" }))
      .toMatchObject({ accepted: false, code: "INVALID_PHASE" });

    let state = open(makeState({ ruleset: {
      ...ruleset, allowAcceleratedLots: true, allowLotWithdrawals: true,
    } }));
    const withdrawn = apply(state, { type: "WITHDRAW_LOT" });
    expect(withdrawn).toMatchObject({ accepted: true, state: { phase: "READY", lotResults: [{ status: "WITHDRAWN", attemptNumber: 1 }] } });
    if (!withdrawn.accepted) return;
    state = withdrawn.state;
    expect(state.franchises.alpha!.remainingPurseLakhs).toBe(1000);
    expect(apply(state, { type: "NOMINATE", playerId: "indian" }))
      .toMatchObject({ accepted: false, code: "PLAYER_ALREADY_NOMINATED" });
    const accelerated = applyAuctionCommand(state, {
      type: "NOMINATE", playerId: "indian", accelerated: true, expectedVersion: state.version,
    });
    expect(accelerated).toMatchObject({ accepted: true, state: { currentLot: { attemptNumber: 2 } } });
  });

  it("allows accelerated re-entry only after unsold lots when explicitly enabled", () => {
    let state = open(makeState({ ruleset: { ...ruleset, allowAcceleratedLots: true } }));
    const unsold = apply(state, { type: "CLOSE_LOT" });
    expect(unsold.accepted).toBe(true);
    if (!unsold.accepted) return;
    state = unsold.state;
    const accelerated = applyAuctionCommand(state, {
      type: "NOMINATE", playerId: "indian", accelerated: true, expectedVersion: state.version,
    });
    expect(accelerated).toMatchObject({ accepted: true, state: { currentLot: { attemptNumber: 2 } } });
    const notEnabled = open();
    const firstUnsold = apply(notEnabled, { type: "CLOSE_LOT" });
    expect(firstUnsold.accepted).toBe(true);
    if (firstUnsold.accepted) {
      expect(applyAuctionCommand(firstUnsold.state, {
        type: "NOMINATE", playerId: "indian", accelerated: true, expectedVersion: firstUnsold.state.version,
      })).toMatchObject({ accepted: false, code: "PLAYER_ALREADY_NOMINATED" });
    }
  });
});


describe("ruleset-configured matching rights", () => {
  const matchingInput = (betaPurse = 1000) => makeInput({
    ruleset: { ...ruleset, matchingRightsEnabled: true },
    franchises: [
      franchises[0]!,
      { ...franchises[1]!, remainingPurseLakhs: betaPurse, matchingRightsPlayerIds: ["indian"] },
    ],
  });
  const pendingRtm = () => {
    let state = open(makeState(matchingInput()));
    const bid = apply(state, { type: "BID", franchiseId: "alpha", amountLakhs: 100 });
    if (!bid.accepted) throw new Error("Fixture bid failed");
    const close = apply(bid.state, { type: "CLOSE_LOT" });
    if (!close.accepted) throw new Error("Fixture close failed");
    state = close.state;
    return state;
  };

  it("validates matching-right configuration, unique ownership and player eligibility", () => {
    expect(() => createAuctionState(makeInput({
      franchises: [franchises[0]!, { ...franchises[1]!, matchingRightsPlayerIds: ["indian"] }],
    }))).toThrow(/matchingRightsEnabled=true/);
    expect(() => createAuctionState(makeInput({
      ruleset: { ...ruleset, matchingRightsEnabled: "yes" as unknown as boolean },
    }))).toThrow(/matchingRightsEnabled/);
    expect(() => createAuctionState(makeInput({
      ruleset: { ...ruleset, matchingRightsEnabled: true },
      franchises: [franchises[0]!, { ...franchises[1]!, matchingRightsPlayerIds: ["missing"] }],
    }))).toThrow(/unknown player/);
    expect(() => createAuctionState(makeInput({
      ruleset: { ...ruleset, matchingRightsEnabled: true },
      franchises: [franchises[0]!, { ...franchises[1]!, matchingRightsPlayerIds: ["unknown"] }],
    }))).toThrow(/registered with known nationality/);
    expect(() => createAuctionState(makeInput({
      ruleset: { ...ruleset, matchingRightsEnabled: true },
      franchises: [
        { ...franchises[0]!, matchingRightsPlayerIds: ["indian"] },
        { ...franchises[1]!, matchingRightsPlayerIds: ["indian"] },
      ],
    }))).toThrow(/only one matching-right owner/);
    expect(() => createAuctionState(makeInput({
      ruleset: { ...ruleset, matchingRightsEnabled: true },
      franchises: [
        { ...franchises[0]!, initialSquadPlayerIds: ["indian"] },
        { ...franchises[1]!, matchingRightsPlayerIds: ["indian"] },
      ],
    }))).toThrow(/retained and have a matching right/);
    expect(() => createAuctionState(makeInput({
      ruleset: { ...ruleset, matchingRightsEnabled: true },
      franchises: [
        { ...franchises[0]!, matchingRightsPlayerIds: ["indian"] },
        { ...franchises[1]!, initialSquadPlayerIds: ["indian"] },
      ],
    }))).toThrow(/retained and have a matching right/);
    expect(() => createAuctionState(makeInput({
      ruleset: { ...ruleset, matchingRightsEnabled: true },
      franchises: [{ ...franchises[0]!, matchingRightsPlayerIds: ["indian", "indian"] }, franchises[1]!],
    }))).toThrow(/duplicate players/);
  });

  it("offers a matching right only after a valid standing bid and commits exercise atomically", () => {
    const state = pendingRtm();
    expect(state.phase).toBe("RTM_PENDING");
    expect(state.currentLot?.pendingMatchingRightFranchiseId).toBe("beta");
    expect(state.soldTo.indian).toBeUndefined();
    expect(state.franchises.alpha!.remainingPurseLakhs).toBe(1000);
    expect(state.franchises.beta!.remainingPurseLakhs).toBe(1000);
    expect(apply(state, { type: "EXERCISE_RTM", franchiseId: "alpha" }))
      .toMatchObject({ accepted: false, code: "MATCHING_RIGHT_NOT_AVAILABLE" });
    const exercised = apply(state, { type: "EXERCISE_RTM", franchiseId: "beta" });
    expect(exercised).toMatchObject({
      accepted: true,
      state: {
        phase: "READY",
        soldTo: { indian: "beta" },
        lotResults: [{ status: "SOLD", winnerFranchiseId: "beta", soldPriceLakhs: 100 }],
      },
    });
    if (exercised.accepted) {
      expect(exercised.state.franchises.beta!.remainingPurseLakhs).toBe(900);
      expect(exercised.state.franchises.beta!.squadPlayerIds).toContain("indian");
      expect(exercised.state.franchises.beta!.matchingRightsPlayerIds).toEqual([]);
    }
  });

  it("commits the standing bidder when the matching right is declined", () => {
    const state = pendingRtm();
    const declined = apply(state, { type: "DECLINE_RTM", franchiseId: "beta" });
    expect(declined).toMatchObject({
      accepted: true,
      state: {
        phase: "READY",
        soldTo: { indian: "alpha" },
        lotResults: [{ status: "SOLD", winnerFranchiseId: "alpha", soldPriceLakhs: 100 }],
      },
    });
    if (declined.accepted) {
      expect(declined.state.franchises.alpha!.remainingPurseLakhs).toBe(900);
      expect(declined.state.franchises.beta!.remainingPurseLakhs).toBe(1000);
      expect(declined.state.franchises.beta!.matchingRightsPlayerIds).toEqual([]);
    }
  });

  it("does not offer a right to an ineligible holder and rejects an exercise after purse changes", () => {
    const ineligible = open(makeState(matchingInput(50)));
    const bid = apply(ineligible, { type: "BID", franchiseId: "alpha", amountLakhs: 100 });
    expect(bid.accepted).toBe(true);
    if (!bid.accepted) return;
    const closed = apply(bid.state, { type: "CLOSE_LOT" });
    expect(closed).toMatchObject({ accepted: true, state: { phase: "READY", soldTo: { indian: "alpha" } } });

    const pending = pendingRtm();
    const changed = {
      ...pending,
      franchises: {
        ...pending.franchises,
        beta: { ...pending.franchises.beta!, remainingPurseLakhs: 0 },
      },
    } as AuctionState;
    expect(apply(changed, { type: "EXERCISE_RTM", franchiseId: "beta" }))
      .toMatchObject({ accepted: false, code: "INSUFFICIENT_PURSE" });
  });

  it("rejects exercise when the holder is missing or its matching right has expired", () => {
    const pending = pendingRtm();
    const noRight = {
      ...pending,
      franchises: {
        ...pending.franchises,
        beta: { ...pending.franchises.beta!, matchingRightsPlayerIds: [] },
      },
    } as AuctionState;
    expect(apply(noRight, { type: "EXERCISE_RTM", franchiseId: "beta" }))
      .toMatchObject({ accepted: false, code: "MATCHING_RIGHT_NOT_AVAILABLE" });
    const franchisesWithoutHolder = { ...pending.franchises };
    delete franchisesWithoutHolder.beta;
    const noHolder = { ...pending, franchises: franchisesWithoutHolder } as AuctionState;
    expect(apply(noHolder, { type: "EXERCISE_RTM", franchiseId: "beta" }))
      .toMatchObject({ accepted: false, code: "MATCHING_RIGHT_NOT_AVAILABLE" });
    expect(apply(pending, { type: "DECLINE_RTM", franchiseId: "alpha" }))
      .toMatchObject({ accepted: false, code: "MATCHING_RIGHT_NOT_AVAILABLE" });
  });

  it("rejects RTM commands outside the pending phase and malformed pending decline state", () => {
    const ready = makeState();
    expect(apply(ready, { type: "EXERCISE_RTM", franchiseId: "beta" }))
      .toMatchObject({ accepted: false, code: "INVALID_PHASE" });
    expect(apply(ready, { type: "DECLINE_RTM", franchiseId: "beta" }))
      .toMatchObject({ accepted: false, code: "INVALID_PHASE" });
    const pending = pendingRtm();
    const malformed = {
      ...pending,
      currentLot: { ...pending.currentLot!, currentBidderId: null, currentBidLakhs: null },
    } as AuctionState;
    expect(apply(malformed, { type: "DECLINE_RTM", franchiseId: "beta" }))
      .toMatchObject({ accepted: false, code: "INVALID_COMMAND" });
  });
});


describe("agent auction RTM decisions", () => {
  const rtmState = () => createAuctionState({
    auctionId: "agent-rtm", seed: 11,
    ruleset: { ...ruleset, matchingRightsEnabled: true },
    players,
    franchises: [
      franchises[0]!,
      { ...franchises[1]!, matchingRightsPlayerIds: ["indian"] },
    ],
  });


  it("fails closed for missing, mismatched, low-confidence, invalid-value and reserve-constrained RTM estimates", () => {
    const state = createAuctionState({
      auctionId: "decision-rtm", seed: 4,
      ruleset: { ...ruleset, matchingRightsEnabled: true },
      players,
      franchises: [
        franchises[0]!,
        { ...franchises[1]!, matchingRightsPlayerIds: ["indian"] },
      ],
    });
    const nominated = apply(state, { type: "NOMINATE", playerId: "indian" });
    if (!nominated.accepted) throw new Error("fixture nomination failed");
    const bid = apply(nominated.state, { type: "BID", franchiseId: "alpha", amountLakhs: 100 });
    if (!bid.accepted) throw new Error("fixture bid failed");
    const closed = apply(bid.state, { type: "CLOSE_LOT" });
    if (!closed.accepted) throw new Error("fixture close failed");
    const pending = closed.state;
    const holderStrategy = { ...baseStrategy, franchiseId: "beta", purseReserveLakhs: 0 };
    expect(shouldExerciseMatchingRight(state, "beta", holderStrategy, valuation)).toBe(false);
    expect(shouldExerciseMatchingRight(pending, "beta", holderStrategy, undefined)).toBe(false);
    expect(shouldExerciseMatchingRight(pending, "beta", holderStrategy, { ...valuation, playerId: "other" })).toBe(false);
    expect(shouldExerciseMatchingRight(pending, "beta", holderStrategy, { ...valuation, confidenceBps: Number.NaN })).toBe(false);
    expect(shouldExerciseMatchingRight(pending, "beta", holderStrategy, { ...valuation, confidenceBps: 4000 })).toBe(false);
    expect(shouldExerciseMatchingRight(pending, "beta", holderStrategy, { ...valuation, simulatedValueLakhs: null })).toBe(false);
    expect(shouldExerciseMatchingRight(pending, "beta", holderStrategy, { ...valuation, simulatedValueLakhs: 1.5 })).toBe(false);
    expect(shouldExerciseMatchingRight(pending, "beta", holderStrategy, { ...valuation, simulatedValueLakhs: 50 })).toBe(false);
    expect(shouldExerciseMatchingRight(pending, "beta", { ...holderStrategy, purseReserveLakhs: 1000 }, valuation)).toBe(false);
    expect(shouldExerciseMatchingRight(pending, "beta", holderStrategy, valuation)).toBe(true);
    const noPendingLot = { ...pending, currentLot: null } as AuctionState;
    expect(shouldExerciseMatchingRight(noPendingLot, "beta", holderStrategy, valuation)).toBe(false);
    const franchisesWithoutHolder = { ...pending.franchises };
    delete franchisesWithoutHolder.beta;
    const noHolder = { ...pending, franchises: franchisesWithoutHolder } as AuctionState;
    expect(shouldExerciseMatchingRight(noHolder, "beta", holderStrategy, valuation)).toBe(false);
    const noStandingPrice = { ...pending, currentLot: { ...pending.currentLot!, currentBidLakhs: null } } as AuctionState;
    expect(shouldExerciseMatchingRight(noStandingPrice, "beta", holderStrategy, valuation)).toBe(false);
    const wrongPendingHolder = { ...pending, currentLot: { ...pending.currentLot!, pendingMatchingRightFranchiseId: "alpha" } } as AuctionState;
    expect(shouldExerciseMatchingRight(wrongPendingHolder, "beta", holderStrategy, valuation)).toBe(false);
  });

  it("exercises a matching right when valuation, confidence and reserved purse support the standing bid", () => {
    const strategies = strategiesFor();
    strategies[1] = { ...strategies[1]!, purseReserveLakhs: 900 };
    const result = runAgentAuction({
      initialState: rtmState(), nominationOrder: ["indian"], strategies,
      estimatesByPlayerId: estimatesFor(),
    });
    expect(result.completed).toBe(true);
    expect(result.state.soldTo.indian).toBe("beta");
    expect(result.decisions.some((decision) => decision.action === "RTM_EXERCISED" && decision.franchiseId === "beta")).toBe(true);
  });


  it("declines RTM when an estimate disappears from the own-property registry at decision time", () => {
    const strategies = strategiesFor();
    strategies[1] = { ...strategies[1]!, purseReserveLakhs: 900 };
    const target = estimatesFor();
    let descriptorReads = 0;
    const estimates = new Proxy(target, {
      getOwnPropertyDescriptor(object, property) {
        if (property === "indian") {
          descriptorReads += 1;
          if (descriptorReads > 2) return undefined;
        }
        return Reflect.getOwnPropertyDescriptor(object, property);
      },
    });
    const result = runAgentAuction({
      initialState: createAuctionState({
        auctionId: "agent-rtm-proxy", seed: 12,
        ruleset: { ...ruleset, matchingRightsEnabled: true },
        players,
        franchises: [
          franchises[0]!,
          { ...franchises[1]!, matchingRightsPlayerIds: ["indian"] },
        ],
      }),
      nominationOrder: ["indian"], strategies, estimatesByPlayerId: estimates,
    });
    expect(result.state.soldTo.indian).toBe("alpha");
    expect(result.decisions.some((decision) => decision.action === "RTM_DECLINED")).toBe(true);
    expect(descriptorReads).toBeGreaterThan(2);
  });

  it("declines a matching right when exercising would breach the franchise purse reserve", () => {
    const strategies = strategiesFor();
    strategies[1] = { ...strategies[1]!, purseReserveLakhs: 1000 };
    const result = runAgentAuction({
      initialState: rtmState(), nominationOrder: ["indian"], strategies,
      estimatesByPlayerId: estimatesFor(),
    });
    expect(result.completed).toBe(true);
    expect(result.state.soldTo.indian).toBe("alpha");
    expect(result.decisions.some((decision) => decision.action === "RTM_DECLINED" && decision.franchiseId === "beta")).toBe(true);
  });
});


describe("season-configured retentions and purse reconciliation", () => {
  const retentionPlan = (overrides: Omit<Partial<CreateAuctionInput>, "ruleset"> & { ruleset?: Partial<AuctionRuleset> } = {}) => makeInput({
    ...overrides,
    ruleset: { maximumRetentionsPerFranchise: 1, ...overrides.ruleset },
    franchises: overrides.franchises ?? [
      {
        ...franchises[0]!,
        remainingPurseLakhs: 700,
        initialSquadPlayerIds: ["retained"],
        retainedPlayerIds: ["retained"],
        retentionPricesByPlayerId: { retained: { amountLakhs: 200, basis: "SIMULATED" } },
        preAuctionCommitmentsLakhs: 100,
      },
      franchises[1]!,
    ],
  });

  it("records retention spend and reconciles retained players, other commitments and remaining purse", () => {
    const state = createAuctionState(retentionPlan());
    expect(state.franchises.alpha).toMatchObject({
      remainingPurseLakhs: 700,
      squadPlayerIds: ["retained"],
      retainedPlayerIds: ["retained"],
      retentionSpendLakhs: 200,
      preAuctionCommitmentsLakhs: 100,
    });
  });

  it("rejects invalid retention caps, duplicate or unconfigured retention plans", () => {
    expect(() => createAuctionState(makeInput({ ruleset: { ...ruleset, maximumRetentionsPerFranchise: -1 } })))
      .toThrow(/maximumRetentionsPerFranchise/);
    expect(() => createAuctionState(makeInput({
      franchises: [{ ...franchises[0]!, retainedPlayerIds: ["retained"] }, franchises[1]!],
    }))).toThrow(/maximumRetentionsPerFranchise must be configured/);
    expect(() => createAuctionState(retentionPlan({
      ruleset: { maximumRetentionsPerFranchise: 0 },
    }))).toThrow(/exceeds maximumRetentionsPerFranchise/);
    expect(() => createAuctionState(makeInput({
      ruleset: { ...ruleset, maximumRetentionsPerFranchise: 2 },
      franchises: [
        { ...franchises[0]!, retainedPlayerIds: ["retained", "retained"] },
        franchises[1]!,
      ],
    }))).toThrow(/retained player list contains duplicates/);
  });

  it("requires retained players to be in the initial squad and have retained registration status", () => {
    expect(() => createAuctionState(makeInput({
      ruleset: { ...ruleset, maximumRetentionsPerFranchise: 1 },
      franchises: [
        { ...franchises[0]!, retainedPlayerIds: ["retained"], retentionPricesByPlayerId: { retained: { amountLakhs: 100, basis: "SIMULATED" } } },
        franchises[1]!,
      ],
    }))).toThrow(/retained player must be included in the initial squad/);
    expect(() => createAuctionState(makeInput({
      ruleset: { ...ruleset, maximumRetentionsPerFranchise: 1 },
      franchises: [
        { ...franchises[0]!, initialSquadPlayerIds: ["indian"], retainedPlayerIds: ["indian"], retentionPricesByPlayerId: { indian: { amountLakhs: 100, basis: "SIMULATED" } } },
        franchises[1]!,
      ],
    }))).toThrow(/RETAINED registration status/);
  });

  it("requires exactly one valid retention price for every retained player", () => {
    expect(() => createAuctionState(makeInput({
      ruleset: { ...ruleset, maximumRetentionsPerFranchise: 1 },
      franchises: [
        { ...franchises[0]!, initialSquadPlayerIds: ["retained"], retainedPlayerIds: ["retained"] },
        franchises[1]!,
      ],
    }))).toThrow(/exactly one retention price/);
    expect(() => createAuctionState(makeInput({
      ruleset: { ...ruleset, maximumRetentionsPerFranchise: 1 },
      franchises: [
        { ...franchises[0]!, initialSquadPlayerIds: ["retained"], retainedPlayerIds: ["retained"], retentionPricesByPlayerId: { retained: { amountLakhs: 100, basis: "SIMULATED" }, indian: { amountLakhs: 100, basis: "SIMULATED" } } },
        franchises[1]!,
      ],
    }))).toThrow(/exactly one retention price/);
    expect(() => createAuctionState(makeInput({
      ruleset: { ...ruleset, maximumRetentionsPerFranchise: 1 },
      franchises: [
        { ...franchises[0]!, initialSquadPlayerIds: ["retained"], retainedPlayerIds: ["retained"], retentionPricesByPlayerId: { retained: { amountLakhs: 0, basis: "SIMULATED" } } },
        franchises[1]!,
      ],
    }))).toThrow(/retention price amount/);
    expect(() => createAuctionState(makeInput({
      ruleset: { ...ruleset, maximumRetentionsPerFranchise: 1 },
      franchises: [
        { ...franchises[0]!, initialSquadPlayerIds: ["retained"], retainedPlayerIds: ["retained"], retentionPricesByPlayerId: { retained: { amountLakhs: 100, basis: "OFFICIAL" } } },
        franchises[1]!,
      ],
    }))).toThrow(/HTTP\(S\) source URL/);
    expect(() => createAuctionState(makeInput({
      ruleset: { ...ruleset, maximumRetentionsPerFranchise: 1 },
      franchises: [
        { ...franchises[0]!, initialSquadPlayerIds: ["retained"], retainedPlayerIds: ["retained"], retentionPricesByPlayerId: { retained: { amountLakhs: 100, basis: "FAKE" } as unknown as AuctionPrice } },
        franchises[1]!,
      ],
    }))).toThrow(/retention price basis/);
  });

  it("rejects retention totals that exceed the safe integer range", () => {
    const secondRetained = {
      id: "retained-2", displayName: "Retained Two", role: "BOWLER" as const,
      nationality: "INDIAN" as const, registrationStatus: "RETAINED" as const,
      basePrice: { amountLakhs: 100, basis: "SIMULATED" as const },
    };
    expect(() => createAuctionState(makeInput({
      ruleset: { ...ruleset, maximumRetentionsPerFranchise: 2 },
      players: [...players, secondRetained],
      franchises: [
        {
          ...franchises[0]!, remainingPurseLakhs: 0,
          initialSquadPlayerIds: ["retained", "retained-2"],
          retainedPlayerIds: ["retained", "retained-2"],
          retentionPricesByPlayerId: {
            retained: { amountLakhs: Number.MAX_SAFE_INTEGER, basis: "SIMULATED" },
            "retained-2": { amountLakhs: Number.MAX_SAFE_INTEGER, basis: "SIMULATED" },
          },
          preAuctionCommitmentsLakhs: 0,
        },
        franchises[1]!,
      ],
    }))).toThrow(/retention spend exceeds safe integer range/);
  });

  it("rejects invalid pre-auction commitments and purse reconciliation", () => {
    expect(() => createAuctionState(makeInput({
      franchises: [{ ...franchises[0]!, preAuctionCommitmentsLakhs: -1 }, franchises[1]!],
    }))).toThrow(/preAuctionCommitmentsLakhs/);
    expect(() => createAuctionState(retentionPlan({
      franchises: [
        {
          ...franchises[0]!, remainingPurseLakhs: 699,
          initialSquadPlayerIds: ["retained"], retainedPlayerIds: ["retained"],
          retentionPricesByPlayerId: { retained: { amountLakhs: 200, basis: "SIMULATED" } },
          preAuctionCommitmentsLakhs: 100,
        },
        franchises[1]!,
      ],
    }))).toThrow(/must reconcile/);
  });

  it("rejects simulated retention prices when simulation assumptions are disabled", () => {
    const verifiedPlayers = players.map((player) => ({
      ...player,
      basePrice: { amountLakhs: player.basePrice.amountLakhs, basis: "OFFICIAL" as const, sourceUrl: "https://example.test/player" },
    }));
    expect(() => createAuctionState(makeInput({
      ruleset: {
        id: "verified-retention", season: 2027, format: "MINI",
        pursePerFranchiseLakhs: 1000, minimumSquadSize: 0, maximumSquadSize: 5,
        maximumOverseasSquadSize: 2, bidIncrementLakhs: 25,
        maximumRetentionsPerFranchise: 1,
        evidence: { status: "VERIFIED", effectiveSeason: 2027, sourceUrl: "https://example.test/rules", note: "Verified retention rules." },
        allowSimulationAssumptions: false,
      },
      players: verifiedPlayers,
      franchises: [
        {
          ...franchises[0]!, remainingPurseLakhs: 700,
          initialSquadPlayerIds: ["retained"], retainedPlayerIds: ["retained"],
          retentionPricesByPlayerId: { retained: { amountLakhs: 200, basis: "SIMULATED" } },
          preAuctionCommitmentsLakhs: 100,
        },
        franchises[1]!,
      ],
    }))).toThrow(/retention price simulated prices require/);
  });
});


describe("versioned replay across the extended auction lifecycle", () => {
  it("replays retention, RTM exercise, withdrawal and accelerated re-entry exactly", () => {
    const input: CreateAuctionInput = {
      auctionId: "full-lifecycle-replay", seed: 42,
      ruleset: {
        ...ruleset, matchingRightsEnabled: true, allowLotWithdrawals: true,
        allowAcceleratedLots: true, maximumRetentionsPerFranchise: 1,
      },
      players,
      franchises: [
        {
          ...franchises[0]!, remainingPurseLakhs: 700,
          initialSquadPlayerIds: ["retained"], retainedPlayerIds: ["retained"],
          retentionPricesByPlayerId: { retained: { amountLakhs: 100, basis: "SIMULATED" } },
          preAuctionCommitmentsLakhs: 200,
        },
        { ...franchises[1]!, matchingRightsPlayerIds: ["indian"] },
      ],
    };
    let state = createAuctionState(input);
    const commands: AuctionCommand[] = [];
    const applyAndRecord = (command: CommandInput) => {
      const versioned = { ...command, expectedVersion: state.version } as AuctionCommand;
      const result = applyAuctionCommand(state, versioned);
      expect(result.accepted).toBe(true);
      if (!result.accepted) throw new Error("fixture command rejected: " + result.code);
      commands.push(versioned);
      state = result.state;
    };
    applyAndRecord({ type: "NOMINATE", playerId: "indian" });
    applyAndRecord({ type: "BID", franchiseId: "alpha", amountLakhs: 100 });
    applyAndRecord({ type: "CLOSE_LOT" });
    applyAndRecord({ type: "EXERCISE_RTM", franchiseId: "beta" });
    applyAndRecord({ type: "NOMINATE", playerId: "overseas" });
    applyAndRecord({ type: "WITHDRAW_LOT" });
    applyAndRecord({ type: "NOMINATE", playerId: "overseas", accelerated: true });
    applyAndRecord({ type: "CLOSE_LOT" });
    applyAndRecord({ type: "COMPLETE_AUCTION" });
    expect(replayAuction(input, commands)).toEqual(state);
    expect(state.soldTo.indian).toBe("beta");
    expect(state.lotResults.map((result) => result.status)).toEqual(["SOLD", "WITHDRAWN", "UNSOLD"]);
    expect(state.lotResults[2]?.attemptNumber).toBe(2);
  });
});


describe("explicit franchise pass command", () => {
  it("records a pass as a replayable event without closing or mutating the open lot", () => {
    const opened = open();
    const passed = apply(opened, { type: "PASS", franchiseId: "alpha" });
    expect(passed.accepted).toBe(true);
    if (passed.accepted) {
      expect(passed.state.phase).toBe("LOT_OPEN");
      expect(passed.state.version).toBe(opened.version + 1);
      expect(passed.state.currentLot).toEqual(opened.currentLot);
      expect(passed.state.events.at(-1)).toMatchObject({ type: "PASS", detail: expect.stringContaining("passed") });
      expect(passed.state.commandLog.at(-1)).toMatchObject({ type: "PASS", franchiseId: "alpha" });
      expect(passed.state.franchises).toEqual(opened.franchises);
      expect(passed.state.lotResults).toEqual(opened.lotResults);
    }
  });
  it("rejects passes outside an open lot, from unknown franchises and at stale versions", () => {
    expect(apply(makeState(), { type: "PASS", franchiseId: "alpha" })).toMatchObject({ accepted: false, code: "INVALID_PHASE" });
    expect(apply(open(), { type: "PASS", franchiseId: "missing" })).toMatchObject({ accepted: false, code: "UNKNOWN_FRANCHISE" });
    const opened = open();
    expect(applyAuctionCommand(opened, { type: "PASS", franchiseId: "alpha", expectedVersion: opened.version - 1 })).toMatchObject({ accepted: false, code: "STALE_VERSION" });
  });
  it("replays a pass followed by rival bids and settlement exactly", () => {
    const input = makeInput(); const commands: AuctionCommand[] = []; let state = createAuctionState(input);
    const applyAndRecord = (command: { type: "NOMINATE"; playerId: string } | { type: "PASS"; franchiseId: string } | { type: "BID"; franchiseId: string; amountLakhs: number } | { type: "CLOSE_LOT" }) => {
      const result = applyAuctionCommand(state, { ...command, expectedVersion: state.version } as AuctionCommand);
      if (!result.accepted) throw new Error(result.message);
      state = result.state; commands.push(result.event.command);
    };
    applyAndRecord({ type: "NOMINATE", playerId: "indian" });
    applyAndRecord({ type: "PASS", franchiseId: "alpha" });
    applyAndRecord({ type: "BID", franchiseId: "beta", amountLakhs: 100 });
    applyAndRecord({ type: "CLOSE_LOT" });
    expect(replayAuction(input, commands)).toEqual(state);
  });
});
