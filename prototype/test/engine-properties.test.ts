import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { runAuction } from "../src/auction";

describe("simulation invariants under generated inputs", () => {
  it("never makes a franchise purse negative or sells one player twice", () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 1, max: 100 }), { minLength: 1, maxLength: 12 }),
        fc.integer({ min: 100, max: 1000 }),
        (basePrices, startingPurse) => {
          const players = basePrices.map((basePriceLakhs, index) => ({
            id: `player-${index}`,
            displayName: `Player ${index}`,
            role: "BATTER" as const,
            basePriceLakhs,
          }));
          const result = runAuction({
            seed: 20261205,
            bidIncrementLakhs: 5,
            players,
            franchises: [
              { id: "user", displayName: "User", purseLakhs: startingPurse, valuationMultiplierBps: 15_000, riskToleranceBps: 0 },
              { id: "rival", displayName: "Rival", purseLakhs: startingPurse, valuationMultiplierBps: 18_000, riskToleranceBps: 0 },
            ],
            userFranchiseId: "user",
            userMaxBidsLakhs: Object.fromEntries(players.map((player) => [player.id, startingPurse])),
          });
          expect(Object.values(result.remainingPurseLakhs).every((purse) => purse >= 0 && purse <= startingPurse)).toBe(true);
          const soldIds = result.lots.filter((lot) => lot.status === "SOLD").map((lot) => lot.playerId);
          expect(new Set(soldIds).size).toBe(soldIds.length);
          for (const lot of result.lots) {
            if (lot.status === "SOLD") {
              expect(lot.soldPriceLakhs).toBeGreaterThanOrEqual(players.find((player) => player.id === lot.playerId)!.basePriceLakhs);
              expect(lot.soldPriceLakhs).toBeLessThanOrEqual(lot.bids.find((bid) => bid.franchiseId === lot.winnerFranchiseId)!.maximumBidLakhs);
            }
          }
        },
      ),
      { numRuns: 150 },
    );
  });
});
