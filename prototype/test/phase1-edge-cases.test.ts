import { describe, expect, it } from "vitest";
import {
  applyAuctionCommand,
  createAuctionState,
  replayAuction,
  type AuctionCommand,
  type AuctionPlayer,
  type AuctionRuleset,
  type AuctionState,
  type CreateAuctionInput,
} from "../src/engine/auction/kernel";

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
  { id: "unknown", displayName: "Unknown", role: "UNCLASSIFIED", nationality: "UNKNOWN", registrationStatus: "REGISTERED", basePrice: { amountLakhs: 100, basis: "SIMULATED" } },
  { id: "unregistered", displayName: "Unregistered", role: "ALL_ROUNDER", nationality: "INDIAN", registrationStatus: "UNREGISTERED", basePrice: { amountLakhs: 100, basis: "SIMULATED" } },
  { id: "retained", displayName: "Retained", role: "WICKET_KEEPER", nationality: "INDIAN", registrationStatus: "RETAINED", basePrice: { amountLakhs: 100, basis: "SIMULATED" } },
];
const franchises = [
  { id: "alpha", displayName: "Alpha", remainingPurseLakhs: 1000, initialSquadPlayerIds: [] as string[] },
  { id: "beta", displayName: "Beta", remainingPurseLakhs: 1000, initialSquadPlayerIds: [] as string[] },
];
function makeInput(overrides: Partial<CreateAuctionInput> & { ruleset?: Partial<AuctionRuleset> } = {}): CreateAuctionInput {
  return {
    auctionId: "edge-auction", seed: 7, ruleset: { ...ruleset, ...overrides.ruleset },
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
function apply(state: AuctionState, input: Omit<AuctionCommand, "expectedVersion">) {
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
    ["unsupported price basis", { basePrice: { amountLakhs: 100, basis: "UNKNOWN" } }, /base-price basis/],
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
    }))).toThrow(/simulated player base prices/);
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
      ruleset: { ...ruleset, maximumSquadSize: 1 },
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
      franchises: [{ ...franchises[0]!, initialSquadPlayerIds: ["overseas", "overseas"] }, franchises[1]!],
    }))).toThrow(/duplicate players/);
    expect(() => createAuctionState(makeInput({
      ruleset: { ...ruleset, maximumOverseasSquadSize: 1 },
      franchises: [{ ...franchises[0]!, initialSquadPlayerIds: ["overseas", "overseas"] }, franchises[1]!],
    }))).toThrow(/duplicate players/);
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
      ruleset: { ...ruleset, maximumSquadSize: 1 },
      franchises: [
        franchises[0]!,
        { ...franchises[1]!, initialSquadPlayerIds: ["overseas"] },
      ],
    }));
    expect(apply(squadLimited, { type: "BID", franchiseId: "beta", amountLakhs: 100 }))
      .toMatchObject({ accepted: false, code: "SQUAD_LIMIT" });

    const overseasLimited = open(makeState({
      ruleset: { ...ruleset, maximumOverseasSquadSize: 0 },
    }), "overseas");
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
