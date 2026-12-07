import { describe, expect, it } from "vitest";
import {
  FRANCHISE_CULTURE_ARCHETYPES,
  applyCultureToBidderStrategy,
  createFranchiseCultureProfile,
  generateFranchiseCultureProfile,
  isValidFranchiseCultureProfile,
  scoreFranchiseCultureFit,
  validateFranchiseCultureProfile,
  type FranchiseCultureProfile,
} from "../src/franchise-culture";
import { createPreAuctionState, resolvePlayerMarket, submitOffer, type PreAuctionRules } from "../src/pre-auction";
import type { FranchiseBidderStrategy } from "../src/agents/franchise-bidder";

const baseStrategy: FranchiseBidderStrategy = {
  version: "test-v1", franchiseId: "harbour",
  targetRoleCounts: { BATTER: 2 }, riskToleranceBps: 5000, aggressionBps: 5000,
  maximumNeedPremiumBps: 2000, maximumRiskPremiumBps: 1000,
  maximumAggressionPremiumBps: 1000, purseReserveLakhs: 100,
};

const rules: PreAuctionRules = {
  maxSigningsPerFranchise: 2, maxContractYears: 3, minimumOfferLakhs: 10,
  maximumOfferLakhs: 1000, offerLifetimeRounds: 2, maximumCounterRounds: 1,
  allowCustomPlayer: true, customPlayerAttributeBudget: 160, maximumPlayerAttribute: 100,
};

describe("franchise culture archetypes", () => {
  it("creates every supported archetype as a detached, valid simulation profile", () => {
    for (const archetype of FRANCHISE_CULTURE_ARCHETYPES) {
      const profile = createFranchiseCultureProfile(archetype);
      expect(isValidFranchiseCultureProfile(profile)).toBe(true);
      expect(profile.source).toBe("SIMULATION_ARCHETYPE");
      const detached = createFranchiseCultureProfile(archetype, "USER_SELECTED");
      expect(detached.source).toBe("USER_SELECTED");
      expect(detached.roleFitBps).not.toBe(profile.roleFitBps);
      expect(detached.targetRoleCounts).not.toBe(profile.targetRoleCounts);
    }
    expect(() => createFranchiseCultureProfile("UNKNOWN" as never)).toThrow(/Unknown franchise culture archetype/);
    expect(() => createFranchiseCultureProfile("BALANCED", "UNKNOWN" as never)).toThrow(/Unknown franchise culture source/);
  });

  it("generates deterministic franchise profiles from a bounded seed and franchise identity", () => {
    expect(generateFranchiseCultureProfile(42, "team-a")).toEqual(generateFranchiseCultureProfile(42, "team-a"));
    expect(generateFranchiseCultureProfile(42, "team-a").archetype).toBe(generateFranchiseCultureProfile(42, "team-a").archetype);
    expect(() => generateFranchiseCultureProfile(-1, "team-a")).toThrow(/unsigned 32-bit/);
    expect(() => generateFranchiseCultureProfile(1, "")).toThrow(/franchiseId/);
  });

  it("validates profile structure, bounds, roles and positive preference weights", () => {
    const valid = createFranchiseCultureProfile("BALANCED");
    expect(isValidFranchiseCultureProfile(null)).toBe(false);
    expect(isValidFranchiseCultureProfile([])).toBe(false);
    expect(isValidFranchiseCultureProfile({ ...valid, id: " " })).toBe(false);
    expect(isValidFranchiseCultureProfile({ ...valid, archetype: "UNKNOWN" })).toBe(false);
    expect(isValidFranchiseCultureProfile({ ...valid, displayName: "" })).toBe(false);
    expect(isValidFranchiseCultureProfile({ ...valid, description: "" })).toBe(false);
    expect(isValidFranchiseCultureProfile({ ...valid, source: "UNKNOWN" })).toBe(false);
    for (const field of ["youthPreferenceBps", "provenPlayerPreferenceBps", "riskToleranceBps", "aggressionBps", "purseReserveBps", "roleFlexibilityBps"] as const) {
      expect(isValidFranchiseCultureProfile({ ...valid, [field]: -1 })).toBe(false);
      expect(isValidFranchiseCultureProfile({ ...valid, [field]: 10_001 })).toBe(false);
    }
    expect(isValidFranchiseCultureProfile({ ...valid, youthPreferenceBps: 0, provenPlayerPreferenceBps: 0 })).toBe(false);
    expect(isValidFranchiseCultureProfile({ ...valid, roleFitBps: null })).toBe(false);
    expect(isValidFranchiseCultureProfile({ ...valid, targetRoleCounts: null })).toBe(false);
    expect(isValidFranchiseCultureProfile({ ...valid, roleFitBps: { INVALID: 5000 } })).toBe(false);
    expect(isValidFranchiseCultureProfile({ ...valid, roleFitBps: { BATTER: -1 } })).toBe(false);
    expect(isValidFranchiseCultureProfile({ ...valid, targetRoleCounts: { INVALID: 1 } })).toBe(false);
    expect(isValidFranchiseCultureProfile({ ...valid, targetRoleCounts: { BATTER: -1 } })).toBe(false);
    expect(() => validateFranchiseCultureProfile({ ...valid, aggressionBps: 20_000 })).toThrow(/invalid/);
  });

  it("scores role, youth, experience and flexibility with neutral fallbacks for missing evidence", () => {
    const youth = createFranchiseCultureProfile("YOUTH_DEVELOPMENT");
    const young = scoreFranchiseCultureFit(youth, { role: "ALL_ROUNDER", age: 20, seasonMatches: 3 });
    const veteran = scoreFranchiseCultureFit(youth, { role: "ALL_ROUNDER", age: 34, seasonMatches: 40 });
    const unknown = scoreFranchiseCultureFit(youth, { role: "UNCLASSIFIED" });
    expect(young.scoreBps).toBeGreaterThan(veteran.scoreBps);
    expect(young.explanation.some((item) => item.includes("flexibility bonus"))).toBe(true);
    expect(unknown.explanation).toContain("Age unavailable; neutral age fit used.");
    expect(unknown.explanation).toContain("Experience unavailable; neutral experience fit used.");
    expect(scoreFranchiseCultureFit(createFranchiseCultureProfile("WIN_NOW"), { role: "BATTER", age: 25, seasonMatches: 20 }).ageFitBps).toBe(8_000);
    expect(scoreFranchiseCultureFit(createFranchiseCultureProfile("BALANCED"), { role: "BOWLER", age: 30, seasonMatches: 8 }).experienceFitBps).toBe(6_000);
    expect(scoreFranchiseCultureFit(createFranchiseCultureProfile("BALANCED"), { role: "BOWLER", age: 40, seasonMatches: 2 }).ageFitBps).toBe(4_000);
    expect(scoreFranchiseCultureFit(createFranchiseCultureProfile("BALANCED"), { role: "BOWLER", age: 20, seasonMatches: 40 }).experienceFitBps).toBe(10_000);
    expect(scoreFranchiseCultureFit(createFranchiseCultureProfile("BALANCED"), { role: "BOWLER", age: 26, seasonMatches: 16 }).experienceFitBps).toBe(8_000);
    expect(scoreFranchiseCultureFit(createFranchiseCultureProfile("BALANCED"), { role: "BOWLER", age: 32, seasonMatches: 4 }).experienceFitBps).toBe(4_000);
    expect(scoreFranchiseCultureFit(createFranchiseCultureProfile("BALANCED"), { role: "BOWLER" }).roleFitBps).toBe(6_000);
    expect(() => scoreFranchiseCultureFit(youth, { role: "INVALID" as never })).toThrow(/role/);
    expect(() => scoreFranchiseCultureFit(youth, { role: "BATTER", age: 14 })).toThrow(/age/);
    expect(() => scoreFranchiseCultureFit(youth, { role: "BATTER", seasonMatches: -1 })).toThrow(/seasonMatches/);
    expect(() => scoreFranchiseCultureFit({ ...youth, youthPreferenceBps: 0, provenPlayerPreferenceBps: 0 }, { role: "BATTER" })).toThrow(/invalid/);
  });

  it("maps culture preferences into bidder risk, role targets, aggression and purse reserve", () => {
    const profile = createFranchiseCultureProfile("YOUTH_DEVELOPMENT");
    const strategy = applyCultureToBidderStrategy(baseStrategy, 13_000, profile);
    expect(strategy.version).toContain(profile.id);
    expect(strategy.targetRoleCounts).toEqual(profile.targetRoleCounts);
    expect(strategy.riskToleranceBps).toBe(profile.riskToleranceBps);
    expect(strategy.aggressionBps).toBe(profile.aggressionBps);
    expect(strategy.maximumRiskPremiumBps).toBe(Math.round(profile.riskToleranceBps / 2));
    expect(strategy.maximumAggressionPremiumBps).toBe(Math.round(profile.aggressionBps / 2));
    expect(strategy.purseReserveLakhs).toBe(Math.floor(13_000 * profile.purseReserveBps / 10_000));
    expect(() => applyCultureToBidderStrategy(baseStrategy, -1, profile)).toThrow(/franchisePurseLakhs/);
    expect(() => applyCultureToBidderStrategy(baseStrategy, 1000, { ...profile, id: "" })).toThrow(/invalid/);
  });

  it("uses the selected franchise culture in player market decisions while retaining explicit per-player overrides", () => {
    const profile = createFranchiseCultureProfile("YOUTH_DEVELOPMENT", "USER_SELECTED");
    const player = {
      id: "young", displayName: "Young prospect", role: "ALL_ROUNDER" as const,
      age: 20, seasonMatches: 2, minimumSalaryLakhs: 50, expectedSalaryLakhs: 100,
      preferredContractYears: 1, salaryWeightBps: 0, opportunityWeightBps: 0,
      cultureWeightBps: 10_000, prestigeWeightBps: 0, acceptanceThresholdBps: 5_000,
    };
    let state = createPreAuctionState({
      seed: 1, rules,
      franchises: [{
        id: "youth", displayName: "Youth club", purseLakhs: 500, rosterLimit: 5,
        signedPlayerIds: [], prestigeBps: 5000, roleOpportunityBps: {}, cultureProfile: profile,
      }],
      players: [player],
    });
    state = submitOffer(state, {
      id: "offer-y", playerId: "young", franchiseId: "youth",
      terms: { salaryLakhs: 100, contractYears: 1, promisedRole: "DEVELOPMENT" },
    });
    expect(resolvePlayerMarket(state, "young").decision.outcome).toBe("ACCEPTED");
    expect(() => createPreAuctionState({
      seed: 1, rules,
      franchises: [{
        id: "bad", displayName: "Bad", purseLakhs: 500, rosterLimit: 5,
        signedPlayerIds: [], prestigeBps: 5000, roleOpportunityBps: {},
        cultureProfile: { ...profile, riskToleranceBps: 50_000 },
      }],
      players: [player],
    })).toThrow(/invalid/);
  });
});
