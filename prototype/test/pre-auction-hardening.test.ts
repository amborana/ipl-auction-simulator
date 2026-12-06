import { describe, expect, it } from "vitest";
import {
  acceptPlayerCounter, createCustomPlayer, createPreAuctionState,
  getFranchiseSigningSummary, resolvePlayerMarket, submitOffer, type PreAuctionRules,
} from "../src/pre-auction";

const rules: PreAuctionRules = {
  maxSigningsPerFranchise: 1, maxContractYears: 3, minimumOfferLakhs: 10,
  maximumOfferLakhs: 500, offerLifetimeRounds: 2, maximumCounterRounds: 2,
  allowCustomPlayer: true, customPlayerAttributeBudget: 160, maximumPlayerAttribute: 100,
};
const players = ["p-1", "p-2", "p-3"].map(id => ({
  id, displayName: id, role: "BATTER" as const, minimumSalaryLakhs: 50,
  expectedSalaryLakhs: 100, preferredContractYears: 2,
  salaryWeightBps: 4_000, opportunityWeightBps: 3_000,
  cultureWeightBps: 1_000, prestigeWeightBps: 2_000, acceptanceThresholdBps: 0,
}));
function makeState() {
  return createPreAuctionState({
    seed: 7, rules,
    franchises: [
      { id: "home", displayName: "Home", purseLakhs: 1_000, rosterLimit: 5,
        signedPlayerIds: ["p-3"], prestigeBps: 7_000, roleOpportunityBps: { BATTER: 8_000 } },
      { id: "away", displayName: "Away", purseLakhs: 1_000, rosterLimit: 5,
        signedPlayerIds: [], prestigeBps: 6_000, roleOpportunityBps: { BATTER: 7_000 } },
    ],
    players,
  });
}
describe("pre-auction domain hardening", () => {
  it("counts new signings, not retained/initial roster members, against the configured cap", () => {
    const state = submitOffer(makeState(), {
      id: "offer-1", playerId: "p-1", franchiseId: "home",
      terms: { salaryLakhs: 100, contractYears: 2, promisedRole: "CORE" },
    });
    const resolved = resolvePlayerMarket(state, "p-1");
    expect(resolved.decision.outcome).toBe("ACCEPTED");
    expect(getFranchiseSigningSummary(resolved.state, "home")).toMatchObject({
      signedCount: 1, rosterCount: 2, signingLimit: 1,
    });
    expect(() => submitOffer(resolved.state, {
      id: "offer-2", playerId: "p-2", franchiseId: "home",
      terms: { salaryLakhs: 100, contractYears: 2, promisedRole: "CORE" },
    })).toThrow(/signing cap/);
  });
  it("does not allow a player already on any initial roster to be signed elsewhere", () => {
    expect(() => submitOffer(makeState(), {
      id: "offer-signed", playerId: "p-3", franchiseId: "away",
      terms: { salaryLakhs: 100, contractYears: 2, promisedRole: "CORE" },
    })).toThrow(/already signed/);
  });
  it("copies submitted offer terms so caller mutation cannot mutate state", () => {
    const terms = { salaryLakhs: 100, contractYears: 2, promisedRole: "CORE" as const };
    const next = submitOffer(makeState(), { id: "copy", playerId: "p-1", franchiseId: "home", terms });
    terms.salaryLakhs = 450;
    expect(next.offers.copy?.terms.salaryLakhs).toBe(100);
  });
  it("rejects player profiles with invalid contract or salary expectations", () => {
    expect(() => createPreAuctionState({
      seed: 1, rules, franchises: [], players: [{ ...players[0]!, preferredContractYears: 4 }],
    })).toThrow(/preferred contract/);
    expect(() => createPreAuctionState({
      seed: 1, rules, franchises: [], players: [{ ...players[0]!, minimumSalaryLakhs: 200 }],
    })).toThrow(/minimum salary/);
  });
  it("rejects custom players with inverted salary expectations", () => {
    expect(() => createCustomPlayer(makeState(), {
      id: "custom", displayName: "Custom", age: 22, role: "BATTER",
      attributes: { batting: 80 }, minimumSalaryLakhs: 200, expectedSalaryLakhs: 100,
      preferredContractYears: 2, salaryWeightBps: 2_500, opportunityWeightBps: 2_500,
      cultureWeightBps: 2_500, prestigeWeightBps: 2_500, acceptanceThresholdBps: 0,
    })).toThrow(/minimum salary/);
    const created = createCustomPlayer(makeState(), {
      id: "custom-with-attributes", displayName: "Custom With Attributes", age: 22, role: "BATTER",
      attributes: { batting: 80, running: 70 }, minimumSalaryLakhs: 50, expectedSalaryLakhs: 100,
      preferredContractYears: 2, salaryWeightBps: 2_500, opportunityWeightBps: 2_500,
      cultureWeightBps: 2_500, prestigeWeightBps: 2_500, acceptanceThresholdBps: 0,
    });
    expect(created.players["custom-with-attributes"]?.attributes).toEqual({ batting: 80, running: 70 });
  });

  it("safely handles prototype-shaped player, franchise and offer identifiers", () => {
    const state = createPreAuctionState({
      seed: 9,
      rules: { ...rules, maxSigningsPerFranchise: 1 },
      franchises: [{
        id: "toString", displayName: "Special-key team", purseLakhs: 1_000,
        rosterLimit: 4, signedPlayerIds: [], prestigeBps: 5_000, roleOpportunityBps: { BATTER: 5_000 },
      }],
      players: [{ ...players[0]!, id: "constructor" }],
    });
    const pending = submitOffer(state, {
      id: "__proto__", playerId: "constructor", franchiseId: "toString",
      terms: { salaryLakhs: 100, contractYears: 2, promisedRole: "CORE" },
    });
    const accepted = resolvePlayerMarket(pending, "constructor");
    expect(accepted.decision.outcome).toBe("ACCEPTED");
    expect(getFranchiseSigningSummary(accepted.state, "toString").signedCount).toBe(1);
  });

  it("rejects seeds outside the unsigned 32-bit deterministic generator range", () => {
    expect(() => createPreAuctionState({
      seed: 0x1_0000_0000, rules, franchises: [], players: [],
    })).toThrow(/unsigned 32-bit/);
  });

  it("does not allow counteroffers to be accepted after their deadline", () => {
    const pending = submitOffer(makeState(), {
      id: "counter", playerId: "p-1", franchiseId: "home",
      terms: { salaryLakhs: 10, contractYears: 1, promisedRole: "DEVELOPMENT" },
    });
    const countered = resolvePlayerMarket(pending, "p-1");
    expect(countered.decision.outcome).toBe("COUNTERED");
    const expired = { ...countered.state, round: countered.state.offers.counter!.expiresAtRound };
    expect(() => acceptPlayerCounter(expired, "counter")).toThrow(/expired/);
  });
});
