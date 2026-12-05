import { describe, expect, it } from "vitest";
import { createDemoMarket } from "../src/demo-market";
import {
  createCustomPlayer,
  getFranchiseSigningSummary,
  resolvePlayerMarket,
  submitOffer,
  type CustomPlayerDraft,
  type PreAuctionRules,
} from "../src/pre-auction";

const rules: PreAuctionRules = {
  maxSigningsPerFranchise: 2,
  maxContractYears: 3,
  minimumOfferLakhs: 20,
  maximumOfferLakhs: 2000,
  offerLifetimeRounds: 2,
  maximumCounterRounds: 2,
  allowCustomPlayer: true,
  customPlayerAttributeBudget: 160,
  maximumPlayerAttribute: 100,
};

describe("career-to-market integration", () => {
  it("keeps competing offers, player agency, squad slots and purse in sync", () => {
    let state = createDemoMarket(44, rules);
    state = submitOffer(state, {
      id: "user-offer",
      playerId: "p-arya",
      franchiseId: "coastal-comets",
      terms: { salaryLakhs: 220, contractYears: 2, promisedRole: "CORE" },
    });
    state = submitOffer(state, {
      id: "rival-offer",
      playerId: "p-arya",
      franchiseId: "highland-forge",
      terms: { salaryLakhs: 180, contractYears: 2, promisedRole: "ROTATION" },
    });

    const decision = resolvePlayerMarket(state, "p-arya");
    state = decision.state;
    const signed = Object.values(state.franchises).filter((team) => team.signedPlayerIds.includes("p-arya"));
    expect(signed).toHaveLength(decision.decision.outcome === "ACCEPTED" ? 1 : 0);
    expect(Object.values(state.offers).filter((offer) => offer.playerId === "p-arya" && offer.status === "ACCEPTED")).toHaveLength(signed.length);
    for (const team of Object.values(state.franchises)) {
      const summary = getFranchiseSigningSummary(state, team.id);
      expect(summary.availablePurseLakhs).toBeGreaterThanOrEqual(0);
      expect(summary.signedCount).toBeLessThanOrEqual(summary.signingLimit);
    }
  });

  it("supports the custom player through creation, offer and career squad registration", () => {
    let state = createDemoMarket(45, rules);
    const draft: CustomPlayerDraft = {
      id: "career-created-player",
      displayName: "Career Prospect",
      age: 19,
      role: "ALL_ROUNDER",
      attributes: { batting: 78, bowling: 72 },
      minimumSalaryLakhs: 42,
      expectedSalaryLakhs: 60,
      preferredContractYears: 2,
      salaryWeightBps: 3000,
      opportunityWeightBps: 4000,
      cultureWeightBps: 2000,
      prestigeWeightBps: 1000,
      acceptanceThresholdBps: 4200,
    };
    state = createCustomPlayer(state, draft);
    state = submitOffer(state, {
      id: "custom-player-offer",
      playerId: draft.id,
      franchiseId: "coastal-comets",
      terms: { salaryLakhs: 60, contractYears: 2, promisedRole: "DEVELOPMENT" },
    });
    const decision = resolvePlayerMarket(state, draft.id);
    state = decision.state;
    expect(state.players[draft.id]?.customCreated).toBe(true);
    expect(state.players[draft.id]?.age).toBe(19);
    expect(state.players[draft.id]?.attributes).toEqual({ batting: 78, bowling: 72 });
    if (decision.decision.outcome === "ACCEPTED") {
      expect(state.franchises["coastal-comets"]?.signedPlayerIds).toContain(draft.id);
    } else {
      expect(state.franchises["coastal-comets"]?.signedPlayerIds).not.toContain(draft.id);
    }
  });
});
