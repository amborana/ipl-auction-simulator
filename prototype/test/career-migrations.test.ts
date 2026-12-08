import { describe, expect, it } from "vitest";
import { classifyCareerSave } from "../src/career-migrations";
import { createSeasonVenueContext } from "../src/venue-context";
import { createFranchiseCultureProfile } from "../src/franchise-culture";
import { generateLeadershipStructure } from "../src/leadership-authority";
import { createStaffMarket } from "../src/staff-management";
import { createTeamDynamicsState } from "../src/team-dynamics";
import { createPlayerDevelopmentState } from "../src/player-development";

function save(schemaVersion: number, overrides: Record<string, unknown> = {}) {
  return {
    id: "career-1",
    schemaVersion,
    engineVersion: "0.1.0",
    updatedAt: "2026-12-06T00:00:00.000Z",
    state: {
      market: {
        seed: 7,
        round: 0,
        phase: "OPEN",
        rules: {
          maxSigningsPerFranchise: 2,
          maxContractYears: 3,
          minimumOfferLakhs: 20,
          maximumOfferLakhs: 2000,
          offerLifetimeRounds: 2,
          maximumCounterRounds: 2,
          allowCustomPlayer: true,
          customPlayerAttributeBudget: 160,
          maximumPlayerAttribute: 100,
        },
        franchises: {
          "chennai-super-kings": {
            id: "chennai-super-kings",
            displayName: "Chennai Super Kings",
            purseLakhs: 12500,
            rosterLimit: 25,
            signedPlayerIds: [],
            prestigeBps: 9000,
            roleOpportunityBps: {},
          },
        },
        players: {
          "player-1": {
            id: "player-1",
            displayName: "Test Player",
            role: "BATTER",
            minimumSalaryLakhs: 20,
            expectedSalaryLakhs: 100,
            preferredContractYears: 2,
            salaryWeightBps: 4000,
            opportunityWeightBps: 3000,
            cultureWeightBps: 1500,
            prestigeWeightBps: 1500,
            acceptanceThresholdBps: 4500,
          },
        },
        offers: {},
        customPlayerCreated: false,
        events: [],
      },
      userFranchiseId: "chennai-super-kings",
      selectedPlayerId: "player-1",
      seasonYear: 2026,
      franchiseMode: "REAL",
      replacedFranchiseId: null,
    },
    ...overrides,
  };
}

describe("career save compatibility", () => {
  it("preserves legacy fictional demo saves without converting them", () => {
    expect(classifyCareerSave(save(1)).kind).toBe("LEGACY_DEMO");
  });

  it("migrates a valid season career from schema 3 to schema 4", () => {
    const result = classifyCareerSave(save(3));
    expect(result.kind).toBe("MIGRATED");
    if (result.kind === "MIGRATED") {
      expect(result.save.schemaVersion).toBe(4);
      expect(result.save.state.initialPurseLakhs).toBe(12500);
    }
  });

  it("accepts a valid current save", () => {
    const raw = save(4, {
      state: {
        ...save(4).state,
        initialPurseLakhs: 13000,
      },
    });
    const result = classifyCareerSave(raw);
    expect(result.kind).toBe("CURRENT");
    if (result.kind === "CURRENT") expect(result.save.state.initialPurseLakhs).toBe(13000);
  });

  it("persists a valid venue context and rejects a fabricated venue identity", () => {
    const base = save(4);
    const venueContext = createSeasonVenueContext(41, 2026, "new-chandigarh");
    const withVenue = {
      ...base,
      state: {
        ...base.state,
        market: { ...base.state.market, venueContext },
      },
    };
    expect(classifyCareerSave(withVenue).kind).toBe("CURRENT");

    const fabricated = {
      ...base,
      state: {
        ...base.state,
        market: {
          ...base.state.market,
          venueContext: { ...venueContext, venueId: "made-up-stadium" },
        },
      },
    };
    expect(classifyCareerSave(fabricated).kind).toBe("INVALID");
  });

  it("accepts a career whose franchise purse has been fully spent", () => {
    const raw = save(4);
    raw.state.market.franchises["chennai-super-kings"].purseLakhs = 0;
    expect(classifyCareerSave(raw).kind).toBe("CURRENT");
  });

  it("does not load future or unknown save versions", () => {
    expect(classifyCareerSave(save(5)).kind).toBe("UNSUPPORTED");
    expect(classifyCareerSave(save(2)).kind).toBe("UNSUPPORTED");
  });

  it("rejects negative simulation counters and invalid rule ranges", () => {
    const negativeSeed = save(4);
    negativeSeed.state.market.seed = -1;
    expect(classifyCareerSave(negativeSeed).kind).toBe("INVALID");

    const invalidRules = save(4);
    invalidRules.state.market.rules.minimumOfferLakhs = 500;
    invalidRules.state.market.rules.maximumOfferLakhs = 100;
    expect(classifyCareerSave(invalidRules).kind).toBe("INVALID");
  });

  it("rejects player references that do not exist in the saved market", () => {
    const raw = save(4);
    raw.state.market.offers = {
      "offer-1": {
        id: "offer-1",
        playerId: "missing-player",
        franchiseId: "chennai-super-kings",
        terms: { salaryLakhs: 100, contractYears: 1, promisedRole: "CORE" },
        status: "PENDING",
        createdRound: 0,
        expiresAtRound: 2,
        counterRounds: 0,
      },
    };
    expect(classifyCareerSave(raw).kind).toBe("INVALID");
  });

  it("rejects invalid envelope metadata without attempting a migration", () => {
    expect(classifyCareerSave(save(0))).toEqual({ kind: "INVALID" });
    expect(classifyCareerSave(save(-1))).toEqual({ kind: "INVALID" });
    expect(classifyCareerSave(save(3, { updatedAt: "not-a-date" })).kind).toBe("INVALID");
    expect(classifyCareerSave(save(3, { engineVersion: " " })).kind).toBe("INVALID");
  });

  it("preserves a future-version record without normalizing its payload", () => {
    const future = save(5, { state: { futureOnlyField: { value: "keep-me" } } });
    const before = structuredClone(future);
    expect(classifyCareerSave(future)).toEqual({ kind: "UNSUPPORTED" });
    expect(future).toEqual(before);
  });

  it("migrates schema 3 without mutating the source record", () => {
    const legacy = save(3);
    const before = structuredClone(legacy);
    expect(classifyCareerSave(legacy).kind).toBe("MIGRATED");
    expect(legacy).toEqual(before);
  });


  it("validates populated franchise metadata, offers, counters and ordered events", () => {
    const raw = save(4);
    const franchise = raw.state.market.franchises["chennai-super-kings"] as Record<string, any>;
    franchise.signedPlayerIds = ["player-1"];
    franchise.roleOpportunityBps = { BATTER: 7000 };
    franchise.cultureProfile = createFranchiseCultureProfile("BALANCED");
    franchise.leadershipStructure = generateLeadershipStructure(7, franchise.id);
    franchise.staffMarket = createStaffMarket(7, franchise.id, 500);
    franchise.teamDynamics = createTeamDynamicsState(7, franchise.id);
    franchise.development = createPlayerDevelopmentState(7, franchise.id);
    franchise.cultureFitBpsByPlayerId = { "player-1": 6500 };
    raw.state.market.offers = {
      "offer-countered": {
        id: "offer-countered", playerId: "player-1", franchiseId: franchise.id,
        terms: { salaryLakhs: 100, contractYears: 2, promisedRole: "CORE" },
        counterTerms: { salaryLakhs: 120, contractYears: 2, promisedRole: "ROTATION" },
        status: "COUNTERED", createdRound: 0, expiresAtRound: 2, counterRounds: 1,
      },
      "offer-accepted": {
        id: "offer-accepted", playerId: "player-1", franchiseId: franchise.id,
        terms: { salaryLakhs: 100, contractYears: 2, promisedRole: "CORE" },
        status: "ACCEPTED", createdRound: 0, expiresAtRound: 2, counterRounds: 0,
      },
    };
    raw.state.market.events = [
      { sequence: 1, round: 0, type: "WINDOW_OPENED", detail: "Signing window opened" },
      { sequence: 2, round: 0, type: "OFFER_SUBMITTED", detail: "Offer submitted" },
    ] as never;
    expect(classifyCareerSave(raw).kind).toBe("CURRENT");
  });

  it("rejects invalid optional franchise metadata and duplicate player assignments", () => {
    const mutations = [
      (team: Record<string, unknown>) => { team.cultureProfile = {}; },
      (team: Record<string, unknown>) => { team.leadershipStructure = {}; },
      (team: Record<string, unknown>) => { team.staffMarket = {}; },
      (team: Record<string, unknown>) => { team.teamDynamics = {}; },
      (team: Record<string, unknown>) => { team.development = {}; },
      (team: Record<string, unknown>) => { team.cultureFitBpsByPlayerId = { "player-1": 10001 }; },
      (team: Record<string, unknown>) => { team.roleOpportunityBps = { BATTER: -1 }; },
    ];
    for (const mutate of mutations) {
      const raw = save(4);
      mutate(raw.state.market.franchises["chennai-super-kings"]);
      expect(classifyCareerSave(raw).kind).toBe("INVALID");
    }
    const duplicate = save(4);
    const franchises = duplicate.state.market.franchises as Record<string, any>;
    franchises["chennai-super-kings"].signedPlayerIds = ["player-1"];
    franchises["another-team"] = {
      ...duplicate.state.market.franchises["chennai-super-kings"],
      id: "another-team",
      signedPlayerIds: ["player-1"],
    };
    expect(classifyCareerSave(duplicate).kind).toBe("INVALID");
  });

  it("rejects malformed offers, invalid terms, expired active offers and duplicate accepted offers", () => {
    const baseOffer = {
      id: "offer-1", playerId: "player-1", franchiseId: "chennai-super-kings",
      terms: { salaryLakhs: 100, contractYears: 2, promisedRole: "CORE" },
      status: "REJECTED", createdRound: 0, expiresAtRound: 2, counterRounds: 0,
    };
    const mutations: Array<(offer: Record<string, unknown>, raw: ReturnType<typeof save>) => void> = [
      (offer) => { offer.id = "mismatch"; },
      (offer) => { offer.playerId = ""; },
      (offer) => { offer.franchiseId = "missing"; },
      (offer) => { offer.status = "UNKNOWN"; },
      (offer) => { offer.createdRound = -1; },
      (offer) => { offer.expiresAtRound = -1; },
      (offer) => { offer.createdRound = 1; },
      (offer, raw) => { raw.state.market.round = 2; offer.createdRound = 2; offer.expiresAtRound = 1; },
      (offer) => { offer.counterRounds = 3; },
      (offer) => { offer.terms = {}; },
      (offer) => { offer.counterTerms = {}; },
      (offer) => { offer.terms = { salaryLakhs: 0, contractYears: 2, promisedRole: "CORE" }; },
      (offer) => { offer.terms = { salaryLakhs: 3000, contractYears: 2, promisedRole: "CORE" }; },
      (offer) => { offer.terms = { salaryLakhs: 100, contractYears: 0, promisedRole: "CORE" }; },
      (offer) => { offer.terms = { salaryLakhs: 100, contractYears: 4, promisedRole: "CORE" }; },
      (offer) => { offer.terms = { salaryLakhs: 100, contractYears: 2, promisedRole: "UNKNOWN" }; },
    ];
    for (const mutate of mutations) {
      const raw = save(4);
      const offer = structuredClone(baseOffer) as unknown as Record<string, unknown>;
      mutate(offer, raw);
      raw.state.market.offers = { "offer-1": offer as never };
      expect(classifyCareerSave(raw).kind).toBe("INVALID");
    }

    const expired = save(4);
    expired.state.market.round = 2;
    expired.state.market.offers = { "offer-1": { ...baseOffer, status: "PENDING", expiresAtRound: 2 } };
    expect(classifyCareerSave(expired).kind).toBe("INVALID");

    const counterMissing = save(4);
    counterMissing.state.market.offers = { "offer-1": { ...baseOffer, status: "COUNTERED" } };
    expect(classifyCareerSave(counterMissing).kind).toBe("INVALID");

    const duplicateAccepted = save(4);
    duplicateAccepted.state.market.offers = {
      first: { ...baseOffer, id: "first", status: "ACCEPTED" },
      second: { ...baseOffer, id: "second", status: "ACCEPTED" },
    };
    expect(classifyCareerSave(duplicateAccepted).kind).toBe("INVALID");
  });

  it("rejects malformed event sequence, round, type and detail", () => {
    const invalidEvents = [
      [{ sequence: 2, round: 0, type: "WINDOW_OPENED", detail: "opened" }],
      [{ sequence: 1, round: -1, type: "WINDOW_OPENED", detail: "opened" }],
      [{ sequence: 1, round: 1, type: "WINDOW_OPENED", detail: "opened" }],
      [{ sequence: 1, round: 0, type: "UNKNOWN", detail: "opened" }],
      [{ sequence: 1, round: 0, type: "WINDOW_OPENED", detail: " " }],
      [null],
    ];
    for (const events of invalidEvents) {
      const raw = save(4);
      raw.state.market.events = events as never;
      expect(classifyCareerSave(raw).kind).toBe("INVALID");
    }
  });


  it("rejects every invalid franchise and player identity or scoring boundary", () => {
    const franchiseMutations: Array<(team: Record<string, any>) => void> = [
      team => { team.id = "wrong-id"; },
      team => { team.displayName = " "; },
      team => { team.purseLakhs = -1; },
      team => { team.rosterLimit = 0; },
      team => { team.signedPlayerIds = "not-an-array"; },
      team => { team.signedPlayerIds = ["player-1", "player-1"]; },
      team => { team.prestigeBps = 10001; },
      team => { team.roleOpportunityBps = null; },
      team => { team.cultureFitBpsByPlayerId = []; },
    ];
    for (const mutate of franchiseMutations) {
      const raw = save(4);
      mutate(raw.state.market.franchises["chennai-super-kings"] as Record<string, any>);
      expect(classifyCareerSave(raw).kind).toBe("INVALID");
    }

    const playerMutations: Array<(player: Record<string, any>) => void> = [
      player => { player.id = "wrong-id"; },
      player => { player.displayName = ""; },
      player => { player.role = "UNKNOWN"; },
      player => { player.minimumSalaryLakhs = -1; },
      player => { player.expectedSalaryLakhs = 0; },
      player => { player.minimumSalaryLakhs = 2100; },
      player => { player.expectedSalaryLakhs = 2100; },
      player => { player.preferredContractYears = 0; },
      player => { player.preferredContractYears = 4; },
      player => { player.salaryWeightBps = -1; },
    ];
    for (const mutate of playerMutations) {
      const raw = save(4);
      mutate(raw.state.market.players["player-1"] as Record<string, any>);
      expect(classifyCareerSave(raw).kind).toBe("INVALID");
    }

    const missingAssignedPlayer = save(4);
    (missingAssignedPlayer.state.market.franchises["chennai-super-kings"] as Record<string, any>).signedPlayerIds = ["missing"];
    expect(classifyCareerSave(missingAssignedPlayer).kind).toBe("INVALID");
  });

  it("rejects invalid market rules, phase and simulation flags", () => {
    const mutations: Array<(market: Record<string, any>) => void> = [
      market => { market.round = -1; },
      market => { market.phase = "PAUSED"; },
      market => { market.customPlayerCreated = "yes"; },
      market => { market.rules.maxSigningsPerFranchise = -1; },
      market => { market.rules.maxContractYears = 0; },
      market => { market.rules.maximumOfferLakhs = 0; },
      market => { market.rules.offerLifetimeRounds = 0; },
      market => { market.rules.minimumOfferLakhs = 2001; },
      market => { market.rules.maximumPlayerAttribute = 0; },
      market => { market.rules.allowCustomPlayer = 1; },
      market => { market.venueContext = {}; },
    ];
    for (const mutate of mutations) {
      const raw = save(4);
      mutate(raw.state.market as Record<string, any>);
      expect(classifyCareerSave(raw).kind).toBe("INVALID");
    }
  });

  it("rejects invalid career snapshot references, modes, seasons and initial purse", () => {
    const mutations: Array<(state: Record<string, any>) => void> = [
      state => { state.userFranchiseId = "missing"; },
      state => { state.selectedPlayerId = "missing"; },
      state => { state.seasonYear = 2007; },
      state => { state.franchiseMode = "UNKNOWN"; },
      state => { state.replacedFranchiseId = 42; },
      state => { state.initialPurseLakhs = 0; },
    ];
    for (const mutate of mutations) {
      const raw = save(4);
      mutate(raw.state as Record<string, any>);
      expect(classifyCareerSave(raw).kind).toBe("INVALID");
    }
    const emptySelection = save(4);
    emptySelection.state.selectedPlayerId = "";
    expect(classifyCareerSave(emptySelection).kind).toBe("CURRENT");
  });

  it("rejects malformed snapshots without mutating them", () => {
    const raw = save(4, { state: { market: {}, userFranchiseId: "missing" } });
    expect(classifyCareerSave(raw).kind).toBe("INVALID");
    expect(raw.schemaVersion).toBe(4);
  });
});
