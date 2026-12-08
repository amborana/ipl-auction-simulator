import { describe, expect, it } from "vitest";
import { classifyCareerSave } from "../src/career-migrations";
import { createSeasonVenueContext } from "../src/venue-context";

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

  it("rejects malformed snapshots without mutating them", () => {
    const raw = save(4, { state: { market: {}, userFranchiseId: "missing" } });
    expect(classifyCareerSave(raw).kind).toBe("INVALID");
    expect(raw.schemaVersion).toBe(4);
  });
});
