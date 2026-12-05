import { describe, expect, it } from "vitest";
import {
  acceptPlayerCounter,
  advanceNegotiationRound,
  closePreAuctionWindow,
  createCustomPlayer,
  createPreAuctionState,
  getFranchiseSigningSummary,
  resolvePlayerMarket,
  submitOffer,
  withdrawOffer,
  type CustomPlayerDraft,
  type PreAuctionRules,
} from "../src/pre-auction";

const rules: PreAuctionRules = {
  maxSigningsPerFranchise: 2,
  maxContractYears: 3,
  minimumOfferLakhs: 10,
  maximumOfferLakhs: 1_000,
  offerLifetimeRounds: 2,
  maximumCounterRounds: 2,
  allowCustomPlayer: true,
  customPlayerAttributeBudget: 160,
  maximumPlayerAttribute: 100,
};

const player = {
  id: "p-1",
  displayName: "Aarav Sen",
  role: "BATTER" as const,
  minimumSalaryLakhs: 80,
  expectedSalaryLakhs: 120,
  preferredContractYears: 2,
  salaryWeightBps: 4_000,
  opportunityWeightBps: 3_000,
  cultureWeightBps: 1_000,
  prestigeWeightBps: 2_000,
  acceptanceThresholdBps: 4_500,
};

function stateWith(cap = rules.maxSigningsPerFranchise) {
  return createPreAuctionState({
    seed: 20261205,
    rules: { ...rules, maxSigningsPerFranchise: cap },
    franchises: [
      {
        id: "harbour",
        displayName: "Harbour Hawks",
        purseLakhs: 500,
        rosterLimit: 5,
        signedPlayerIds: [],
        prestigeBps: 7_000,
        roleOpportunityBps: { BATTER: 9_000 },
        cultureFitBpsByPlayerId: { "p-1": 8_000 },
      },
      {
        id: "highlands",
        displayName: "Highlands XI",
        purseLakhs: 500,
        rosterLimit: 5,
        signedPlayerIds: [],
        prestigeBps: 8_000,
        roleOpportunityBps: { BATTER: 5_000 },
        cultureFitBpsByPlayerId: { "p-1": 5_000 },
      },
    ],
    players: [
      player,
      { ...player, id: "p-2", displayName: "Mihir Rao", role: "BOWLER" as const },
    ],
  });
}

function offer(state = stateWith(), id = "o-1", franchiseId = "harbour", salaryLakhs = 150) {
  return submitOffer(state, {
    id,
    playerId: "p-1",
    franchiseId,
    terms: { salaryLakhs, contractYears: 2, promisedRole: "CORE" },
  });
}

describe("pre-auction signing window", () => {
  it("uses the career's configured signing cap instead of a hardcoded number", () => {
    const state = stateWith(1);
    expect(getFranchiseSigningSummary(state, "harbour").signingLimit).toBe(1);
    expect(() => {
      const withFirst = offer(state);
      submitOffer(withFirst, {
        id: "o-2",
        playerId: "p-1",
        franchiseId: "harbour",
        terms: { salaryLakhs: 150, contractYears: 2, promisedRole: "CORE" },
      });
    }).toThrow(/active offer/);
  });

  it("supports one custom player and enforces the attribute budget", () => {
    const draft: CustomPlayerDraft = {
      id: "custom-1",
      displayName: "Your Created Player",
      age: 20,
      role: "ALL_ROUNDER",
      attributes: { batting: 75, bowling: 70 },
      minimumSalaryLakhs: 30,
      expectedSalaryLakhs: 60,
      preferredContractYears: 2,
      salaryWeightBps: 2_500,
      opportunityWeightBps: 3_500,
      cultureWeightBps: 2_000,
      prestigeWeightBps: 2_000,
      acceptanceThresholdBps: 4_000,
    };
    const created = createCustomPlayer(stateWith(), draft);
    expect(created.players["custom-1"]?.customCreated).toBe(true);
    expect(() => createCustomPlayer(created, { ...draft, id: "custom-2" })).toThrow(/Only one/);
    expect(() => createCustomPlayer(stateWith(), { ...draft, attributes: { batting: 100, bowling: 100 } })).toThrow(/attribute budget/);
  });

  it("lets a player choose the best of competing offers and signs them to only one team", () => {
    let state = offer();
    state = submitOffer(state, {
      id: "o-2",
      playerId: "p-1",
      franchiseId: "highlands",
      terms: { salaryLakhs: 180, contractYears: 2, promisedRole: "ROTATION" },
    });
    const resolved = resolvePlayerMarket(state, "p-1");
    expect(resolved.decision.outcome).toBe("ACCEPTED");
    const winner = resolved.state.offers[resolved.decision.selectedOfferId!];
    expect(winner?.status).toBe("ACCEPTED");
    const winnerTeam = winner?.franchiseId;
    const otherTeam = winnerTeam === "harbour" ? "highlands" : "harbour";
    expect(resolved.state.offers[winnerTeam === "harbour" ? "o-2" : "o-1"]?.status).toBe("SIGNED_ELSEWHERE");
    expect(resolved.state.franchises[winnerTeam!]?.signedPlayerIds).toContain("p-1");
    expect(resolved.state.franchises[otherTeam]?.signedPlayerIds).not.toContain("p-1");
  });


  it("enforces the configured signing cap after a contract is accepted", () => {
    const state = stateWith(1);
    const pending = offer(state, "o-1", "harbour", 150);
    const resolved = resolvePlayerMarket(pending, "p-1");
    expect(resolved.decision.outcome).toBe("ACCEPTED");
    expect(() => submitOffer(resolved.state, {
      id: "o-2",
      playerId: "p-2",
      franchiseId: "harbour",
      terms: { salaryLakhs: 100, contractYears: 1, promisedRole: "ROTATION" },
    })).toThrow(/signing cap/);
  });

  it("supports player counteroffers and franchise acceptance", () => {
    const lowOffer = offer(stateWith(), "o-low", "harbour", 20);
    const result = resolvePlayerMarket(lowOffer, "p-1");
    expect(result.decision.outcome).toBe("COUNTERED");
    const accepted = acceptPlayerCounter(result.state, "o-low");
    expect(accepted.offers["o-low"]?.status).toBe("ACCEPTED");
    expect(accepted.offers["o-low"]?.terms.salaryLakhs).toBe(120);
  });

  it("releases reservations when an offer is withdrawn", () => {
    const pending = offer();
    expect(getFranchiseSigningSummary(pending, "harbour").reservedPurseLakhs).toBe(150);
    const withdrawn = withdrawOffer(pending, "o-1");
    expect(getFranchiseSigningSummary(withdrawn, "harbour").reservedPurseLakhs).toBe(0);
  });

  it("expires offers deterministically and allows closing the window", () => {
    let pending = offer();
    pending = advanceNegotiationRound(pending);
    pending = advanceNegotiationRound(pending);
    expect(pending.offers["o-1"]?.status).toBe("EXPIRED");
    expect(closePreAuctionWindow(pending).phase).toBe("CLOSED");
  });

  it("rejects offers that exceed available purse including pending reservations", () => {
    const pending = offer(stateWith(), "o-1", "harbour", 300);
    expect(() => submitOffer(pending, {
      id: "o-2",
      playerId: "p-1",
      franchiseId: "highlands",
      terms: { salaryLakhs: 300, contractYears: 2, promisedRole: "CORE" },
    })).not.toThrow();
    expect(() => submitOffer(pending, {
      id: "o-3",
      playerId: "p-2",
      franchiseId: "harbour",
      terms: { salaryLakhs: 250, contractYears: 2, promisedRole: "CORE" },
    })).toThrow(/available purse/);
  });

  it("reproduces the same player decision for the same seed and offers", () => {
    const state = offer();
    expect(resolvePlayerMarket(state, "p-1")).toEqual(resolvePlayerMarket(state, "p-1"));
  });
});
