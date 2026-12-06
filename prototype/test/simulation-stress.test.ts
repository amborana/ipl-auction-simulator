import { describe, expect, it } from "vitest";
import { runAuction, type AuctionInput } from "../src/auction";
import { createPreAuctionState, resolvePlayerMarket, submitOffer, acceptPlayerCounter, type PreAuctionRules } from "../src/pre-auction";
import { createRandomSource } from "../src/random";

const rules: PreAuctionRules = {
  maxSigningsPerFranchise: 10, maxContractYears: 4, minimumOfferLakhs: 10,
  maximumOfferLakhs: 1_000, offerLifetimeRounds: 3, maximumCounterRounds: 2,
  allowCustomPlayer: true, customPlayerAttributeBudget: 300, maximumPlayerAttribute: 100,
};

describe("seeded simulation stress", () => {
  it("preserves auction purse and sale invariants across 100 seeds", () => {
    for (let seed = 1; seed <= 100; seed += 1) {
      const random = createRandomSource(seed);
      const franchises = Array.from({ length: 10 }, (_, i) => ({
        id: "team-" + i, displayName: "Team " + i,
        purseLakhs: 8_000 + Math.floor(random.next() * 4_000),
        valuationMultiplierBps: 7_500 + Math.floor(random.next() * 8_000),
        riskToleranceBps: Math.floor(random.next() * 10_001),
      }));
      const players = Array.from({ length: 60 }, (_, i) => ({
        id: "player-" + i, displayName: "Player " + i,
        role: (["BATTER", "BOWLER", "ALL_ROUNDER", "WICKET_KEEPER"] as const)[i % 4]!,
        basePriceLakhs: 20 + Math.floor(random.next() * 480),
      }));
      const input: AuctionInput = {
        seed, bidIncrementLakhs: 5 + Math.floor(random.next() * 50), franchises, players,
        userFranchiseId: "team-0",
        userMaxBidsLakhs: Object.fromEntries(players.map(p => [p.id, 20 + Math.floor(random.next() * 2_000)])),
      };
      const result = runAuction(input);
      const sold = result.lots.filter(lot => lot.status === "SOLD");
      expect(new Set(sold.map(lot => lot.playerId)).size).toBe(sold.length);
      for (const franchise of franchises) {
        const remaining = result.remainingPurseLakhs[franchise.id]!;
        expect(Number.isSafeInteger(remaining)).toBe(true);
        expect(remaining).toBeGreaterThanOrEqual(0);
        expect(remaining).toBeLessThanOrEqual(franchise.purseLakhs);
      }
      for (const lot of sold) {
        const player = players.find(p => p.id === lot.playerId)!;
        const bid = lot.bids.find(b => b.franchiseId === lot.winnerFranchiseId)!;
        expect(lot.soldPriceLakhs).toBeGreaterThanOrEqual(player.basePriceLakhs);
        expect(lot.soldPriceLakhs).toBeLessThanOrEqual(bid.maximumBidLakhs);
      }
    }
  });

  it("preserves squad, cap, event and purse invariants across 30 franchise-market simulations", () => {
    for (let seed = 1; seed <= 30; seed += 1) {
      const random = createRandomSource(seed * 101);
      const franchises = Array.from({ length: 6 }, (_, i) => ({
        id: "team-" + i, displayName: "Team " + i, purseLakhs: 8_000,
        rosterLimit: 25, signedPlayerIds: [], prestigeBps: 4_000 + Math.floor(random.next() * 6_001),
        roleOpportunityBps: {
          BATTER: Math.floor(random.next() * 10_001), BOWLER: Math.floor(random.next() * 10_001),
          ALL_ROUNDER: Math.floor(random.next() * 10_001), WICKET_KEEPER: Math.floor(random.next() * 10_001),
        },
      }));
      const players = Array.from({ length: 36 }, (_, i) => ({
        id: "player-" + i, displayName: "Player " + i,
        role: (["BATTER", "BOWLER", "ALL_ROUNDER", "WICKET_KEEPER"] as const)[i % 4]!,
        minimumSalaryLakhs: 40, expectedSalaryLakhs: 180 + Math.floor(random.next() * 220),
        preferredContractYears: 1 + Math.floor(random.next() * 4),
        salaryWeightBps: 2_500, opportunityWeightBps: 2_500,
        cultureWeightBps: 2_500, prestigeWeightBps: 2_500,
        acceptanceThresholdBps: Math.floor(random.next() * 7_001),
      }));
      let state = createPreAuctionState({ seed, rules, franchises, players });
      for (const player of players) {
        for (const franchise of franchises) {
          try {
            state = submitOffer(state, {
              id: "o-" + seed + "-" + player.id + "-" + franchise.id,
              playerId: player.id, franchiseId: franchise.id,
              terms: { salaryLakhs: Math.min(500, Math.max(40, player.expectedSalaryLakhs)),
                contractYears: Math.min(3, player.preferredContractYears), promisedRole: "ROTATION" },
            });
          } catch (error) {
            expect(error instanceof Error ? error.message : String(error)).toMatch(/signing cap|available purse/);
          }
        }
        const result = resolvePlayerMarket(state, player.id);
        state = result.state;
        if (result.decision.outcome === "COUNTERED" && result.decision.selectedOfferId) {
          state = acceptPlayerCounter(state, result.decision.selectedOfferId);
        }
      }
      const assigned = Object.values(state.franchises).flatMap(f => f.signedPlayerIds);
      expect(new Set(assigned).size).toBe(assigned.length);
      for (const franchise of Object.values(state.franchises)) {
        expect(franchise.signedPlayerIds.length).toBeLessThanOrEqual(franchise.rosterLimit);
        const accepted = Object.values(state.offers).filter(o => o.franchiseId === franchise.id && o.status === "ACCEPTED");
        expect(accepted.length).toBeLessThanOrEqual(rules.maxSigningsPerFranchise);
        expect(accepted.reduce((sum, offer) => sum + offer.terms.salaryLakhs, 0)).toBeLessThanOrEqual(franchise.purseLakhs);
      }
      state.events.forEach((event, index) => expect(event.sequence).toBe(index + 1));
    }
  });
});
