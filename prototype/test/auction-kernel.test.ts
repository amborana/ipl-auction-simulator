import { describe, expect, it } from "vitest";
import fc from "fast-check";
import {
  applyAuctionCommand,
  createAuctionState,
  replayAuction,
  type AuctionCommand,
  type CreateAuctionInput,
} from "../src/engine/auction/kernel";

type CommandInput = AuctionCommand extends infer Command
  ? Command extends AuctionCommand
    ? Omit<Command, "expectedVersion">
    : never
  : never;

const input: CreateAuctionInput = {
  auctionId: "ipl-2027-mini-test",
  seed: 2701,
  ruleset: {
    id: "ipl-2027-mini-simulation-v1",
    season: 2027,
    format: "MINI",
    pursePerFranchiseLakhs: 13_000,
    minimumSquadSize: 0,
    maximumSquadSize: 25,
    maximumOverseasSquadSize: 8,
    bidIncrementLakhs: 25,
    evidence: {
      status: "SIMULATION",
      effectiveSeason: 2027,
      note: "Test-only configuration; not an official BCCI auction ruleset.",
    },
    allowSimulationAssumptions: true,
  },
  players: [
    { id: "p-indian", displayName: "Indian Player", role: "BATTER", nationality: "INDIAN", registrationStatus: "REGISTERED", basePrice: { amountLakhs: 100, basis: "SIMULATED" } },
    { id: "p-indian-2", displayName: "Second Indian Player", role: "BATTER", nationality: "INDIAN", registrationStatus: "REGISTERED", basePrice: { amountLakhs: 100, basis: "SIMULATED" } },
    { id: "p-overseas", displayName: "Overseas Player", role: "BOWLER", nationality: "OVERSEAS", registrationStatus: "REGISTERED", basePrice: { amountLakhs: 200, basis: "SIMULATED" } },
    { id: "p-overseas-2", displayName: "Second Overseas Player", role: "BOWLER", nationality: "OVERSEAS", registrationStatus: "REGISTERED", basePrice: { amountLakhs: 200, basis: "SIMULATED" } },
    { id: "p-unknown", displayName: "Unknown Player", role: "ALL_ROUNDER", nationality: "UNKNOWN", registrationStatus: "REGISTERED", basePrice: { amountLakhs: 100, basis: "SIMULATED" } },
    { id: "p-unregistered", displayName: "Unregistered Player", role: "WICKET_KEEPER", nationality: "INDIAN", registrationStatus: "UNKNOWN", basePrice: { amountLakhs: 100, basis: "SIMULATED" } },
  ],
  franchises: [
    { id: "alpha", displayName: "Alpha", remainingPurseLakhs: 1_000, initialSquadPlayerIds: [] },
    { id: "beta", displayName: "Beta", remainingPurseLakhs: 1_000, initialSquadPlayerIds: [] },
  ],
};

function apply(state: ReturnType<typeof createAuctionState>, command: CommandInput) {
  return applyAuctionCommand(state, { ...command, expectedVersion: state.version } as AuctionCommand);
}

describe("headless auction kernel", () => {
  it("creates a clean, versioned auction snapshot", () => {
    const state = createAuctionState(input);
    expect(state.phase).toBe("READY");
    expect(state.version).toBe(0);
    expect(state.events).toHaveLength(0);
    expect(state.franchises.alpha?.remainingPurseLakhs).toBe(1_000);
  });

  it("requires explicit provenance for verified rules and official reserve prices", () => {
    expect(() => createAuctionState({
      ...input,
      ruleset: { ...input.ruleset, evidence: { status: "VERIFIED", effectiveSeason: 2027, note: "Missing source" }, allowSimulationAssumptions: false },
    })).toThrow(/HTTP\(S\) source URL/);
    expect(() => createAuctionState({
      ...input,
      players: [{ ...input.players[0]!, basePrice: { amountLakhs: 100, basis: "OFFICIAL" } }, ...input.players.slice(1)],
    })).toThrow(/HTTP\(S\) source URL/);
    expect(() => createAuctionState({
      ...input,
      ruleset: { ...input.ruleset, allowSimulationAssumptions: false, evidence: { status: "VERIFIED", effectiveSeason: 2027, sourceUrl: "https://example.test/rules", note: "Verified test rules" } },
    })).toThrow(/player base price simulated prices/);
  });

  it("rejects nominations with unknown nationality or unverified registration", () => {
    const state = createAuctionState(input);
    expect(apply(state, { type: "NOMINATE", playerId: "p-unknown" })).toMatchObject({ accepted: false, code: "UNKNOWN_NATIONALITY" });
    expect(apply(state, { type: "NOMINATE", playerId: "p-unregistered" })).toMatchObject({ accepted: false, code: "PLAYER_NOT_REGISTERED" });
    expect(state.version).toBe(0);
  });

  it("enforces the bidding sequence, increments and stale-version protection", () => {
    const state = createAuctionState(input);
    const nominated = apply(state, { type: "NOMINATE", playerId: "p-indian" });
    expect(nominated.accepted).toBe(true);
    if (!nominated.accepted) return;
    expect(apply(nominated.state, { type: "BID", franchiseId: "alpha", amountLakhs: 125 })).toMatchObject({ accepted: false, code: "BID_INCREMENT" });
    const firstBid = apply(nominated.state, { type: "BID", franchiseId: "alpha", amountLakhs: 100 });
    expect(firstBid.accepted).toBe(true);
    if (!firstBid.accepted) return;
    expect(apply(firstBid.state, { type: "BID", franchiseId: "alpha", amountLakhs: 125 })).toMatchObject({ accepted: false, code: "ALREADY_HIGHEST_BIDDER" });
    expect(apply(firstBid.state, { type: "BID", franchiseId: "beta", amountLakhs: 125 })).toMatchObject({ accepted: true });
    expect(applyAuctionCommand(firstBid.state, { type: "CLOSE_LOT", expectedVersion: 0 })).toMatchObject({ accepted: false, code: "STALE_VERSION" });
  });

  it("commits sale and purse debit once, then prevents a second sale", () => {
    let state = createAuctionState(input);
    const commands: CommandInput[] = [
      { type: "NOMINATE", playerId: "p-indian" },
      { type: "BID", franchiseId: "alpha", amountLakhs: 100 },
      { type: "BID", franchiseId: "beta", amountLakhs: 125 },
      { type: "CLOSE_LOT" },
    ];
    for (const command of commands) {
      const result = apply(state, command);
      expect(result.accepted).toBe(true);
      if (result.accepted) state = result.state;
    }
    expect(state.soldTo["p-indian"]).toBe("beta");
    expect(state.franchises.beta?.remainingPurseLakhs).toBe(875);
    expect(state.franchises.beta?.squadPlayerIds).toContain("p-indian");
    expect(apply(state, { type: "NOMINATE", playerId: "p-indian" })).toMatchObject({ accepted: false, code: "PLAYER_ALREADY_SOLD" });
  });

  it("enforces overseas and squad limits before accepting a bid", () => {
    const constrained: CreateAuctionInput = {
      ...input,
      ruleset: { ...input.ruleset, maximumSquadSize: 2, maximumOverseasSquadSize: 1 },
      franchises: [
        { id: "alpha", displayName: "Alpha", remainingPurseLakhs: 1_000, initialSquadPlayerIds: ["p-overseas"] },
        { id: "beta", displayName: "Beta", remainingPurseLakhs: 1_000, initialSquadPlayerIds: [] },
        { id: "gamma", displayName: "Gamma", remainingPurseLakhs: 1_000, initialSquadPlayerIds: ["p-indian", "p-indian-2"] },
      ],
    };
    const state = createAuctionState(constrained);
    const nominated = apply(state, { type: "NOMINATE", playerId: "p-overseas-2" });
    expect(nominated.accepted).toBe(true);
    if (!nominated.accepted) return;
    expect(apply(nominated.state, { type: "BID", franchiseId: "alpha", amountLakhs: 200 })).toMatchObject({ accepted: false, code: "OVERSEAS_LIMIT" });
    expect(apply(nominated.state, { type: "BID", franchiseId: "gamma", amountLakhs: 200 })).toMatchObject({ accepted: false, code: "SQUAD_LIMIT" });
    expect(apply(nominated.state, { type: "BID", franchiseId: "beta", amountLakhs: 200 })).toMatchObject({ accepted: true });
  });

  it("rejects nominations when no franchise can afford the reserve price", () => {
    const lowPurse = { ...input, franchises: [
      { id: "alpha", displayName: "Alpha", remainingPurseLakhs: 100, initialSquadPlayerIds: [] },
      { id: "beta", displayName: "Beta", remainingPurseLakhs: 100, initialSquadPlayerIds: [] },
    ] };
    const state = createAuctionState(lowPurse);
    expect(apply(state, { type: "NOMINATE", playerId: "p-overseas" })).toMatchObject({ accepted: false, code: "NO_ELIGIBLE_BUYER" });
    expect(state.version).toBe(0);
  });

  it("closes an unbid lot as unsold and enforces minimum squad at completion", () => {
    let state = createAuctionState({ ...input, ruleset: { ...input.ruleset, minimumSquadSize: 1 } });
    let result = apply(state, { type: "NOMINATE", playerId: "p-indian" });
    expect(result.accepted).toBe(true);
    if (!result.accepted) return;
    state = result.state;
    result = apply(state, { type: "CLOSE_LOT" });
    expect(result.accepted).toBe(true);
    if (!result.accepted) return;
    state = result.state;
    expect(state.lotResults[0]).toMatchObject({ status: "UNSOLD", soldPriceLakhs: null });
    expect(apply(state, { type: "NOMINATE", playerId: "p-indian" })).toMatchObject({ accepted: false, code: "PLAYER_ALREADY_NOMINATED" });
    expect(apply(state, { type: "COMPLETE_AUCTION" })).toMatchObject({ accepted: false, code: "MINIMUM_SQUAD_NOT_MET" });
  });

  it("replays the accepted command log into the exact same final state", () => {
    let state = createAuctionState(input);
    const commands: CommandInput[] = [
      { type: "NOMINATE", playerId: "p-indian" },
      { type: "BID", franchiseId: "alpha", amountLakhs: 100 },
      { type: "BID", franchiseId: "beta", amountLakhs: 125 },
      { type: "CLOSE_LOT" },
      { type: "COMPLETE_AUCTION" },
    ];
    for (const command of commands) {
      const result = apply(state, command);
      expect(result.accepted).toBe(true);
      if (result.accepted) state = result.state;
    }
    expect(replayAuction(input, state.commandLog)).toEqual(state);
  });

  it("treats prototype-shaped player and franchise IDs as ordinary own keys", () => {
    const unusual: CreateAuctionInput = {
      ...input,
      players: [{ ...input.players[0]!, id: "__proto__" }, ...input.players.slice(1)],
      franchises: [
        { id: "__proto__", displayName: "Prototype Key", remainingPurseLakhs: 1_000, initialSquadPlayerIds: [] },
        { id: "constructor", displayName: "Constructor Key", remainingPurseLakhs: 1_000, initialSquadPlayerIds: [] },
      ],
    };
    const state = createAuctionState(unusual);
    expect(Object.hasOwn(state.players, "__proto__")).toBe(true);
    expect(state.players["__proto__"]?.displayName).toBe("Indian Player");
    expect(Object.hasOwn(state.franchises, "__proto__")).toBe(true);
    expect(state.franchises["__proto__"]?.displayName).toBe("Prototype Key");
    expect(state.franchises["constructor"]?.displayName).toBe("Constructor Key");
  });

  it("rejects malformed initial franchise squads and invalid rule bounds", () => {
    expect(() => createAuctionState({
      ...input,
      franchises: [
        { id: "alpha", displayName: "Alpha", remainingPurseLakhs: 1_000, initialSquadPlayerIds: ["p-indian", "p-indian"] },
        { id: "beta", displayName: "Beta", remainingPurseLakhs: 1_000, initialSquadPlayerIds: [] },
      ],
    })).toThrow(/duplicate players/);
    expect(() => createAuctionState({
      ...input,
      ruleset: { ...input.ruleset, maximumOverseasSquadSize: 26 },
    })).toThrow(/maximumOverseasSquadSize/);
  });

  it("property: accepted purchases never make a franchise purse negative", () => {
    fc.assert(fc.property(
      fc.integer({ min: 1, max: 10_000 }),
      fc.integer({ min: 1, max: 10_000 }),
      (purseLakhs, reserveLakhs) => {
        const budget = Math.max(purseLakhs, reserveLakhs);
        const generated: CreateAuctionInput = {
          ...input,
          players: [{ id: "generated", displayName: "Generated", role: "BATTER", nationality: "INDIAN", registrationStatus: "REGISTERED", basePrice: { amountLakhs: reserveLakhs, basis: "SIMULATED" } }],
          franchises: [
            { id: "alpha", displayName: "Alpha", remainingPurseLakhs: budget, initialSquadPlayerIds: [] },
            { id: "beta", displayName: "Beta", remainingPurseLakhs: budget, initialSquadPlayerIds: [] },
          ],
        };
        let state = createAuctionState(generated);
        for (const command of [
          { type: "NOMINATE", playerId: "generated" },
          { type: "BID", franchiseId: "alpha", amountLakhs: reserveLakhs },
          { type: "CLOSE_LOT" },
        ] as const) {
          const result = apply(state, command);
          if (result.accepted) state = result.state;
        }
        return Object.values(state.franchises).every((franchise) => franchise.remainingPurseLakhs >= 0);
      },
    ), { numRuns: 250 });
  });
});
