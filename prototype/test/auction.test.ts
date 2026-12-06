import { describe, expect, it } from "vitest";
import { runAuction, type AuctionInput } from "../src/auction";

const fixture: AuctionInput = {
  seed: 20261205,
  bidIncrementLakhs: 25,
  userFranchiseId: "harbour",
  userMaxBidsLakhs: { "p-1": 900, "p-2": 150 },
  franchises: [
    { id: "harbour", displayName: "Harbour Hawks", purseLakhs: 1_000, valuationMultiplierBps: 10_000, riskToleranceBps: 3_000 },
    { id: "highlands", displayName: "Highlands XI", purseLakhs: 1_000, valuationMultiplierBps: 13_000, riskToleranceBps: 8_000 },
    { id: "coast", displayName: "Coastal Kings", purseLakhs: 1_000, valuationMultiplierBps: 9_000, riskToleranceBps: 2_000 },
  ],
  players: [
    { id: "p-1", displayName: "Aarav Sen", role: "BATTER", basePriceLakhs: 100 },
    { id: "p-2", displayName: "Mihir Rao", role: "BOWLER", basePriceLakhs: 200 },
    { id: "p-3", displayName: "Kabir Das", role: "ALL_ROUNDER", basePriceLakhs: 300 },
  ],
};

describe("runAuction", () => {
  it("repeats exactly for the same seed and input", () => {
    expect(runAuction(fixture)).toEqual(runAuction(fixture));
  });

  it("never spends beyond any franchise purse", () => {
    const result = runAuction(fixture);
    for (const franchise of fixture.franchises) {
      const spent = franchise.purseLakhs - (result.remainingPurseLakhs[franchise.id] ?? 0);
      expect(spent).toBeGreaterThanOrEqual(0);
      expect(spent).toBeLessThanOrEqual(franchise.purseLakhs);
    }
  });

  it("never sells below base price or above the winner's maximum", () => {
    const result = runAuction(fixture);
    for (const [index, lot] of result.lots.entries()) {
      if (lot.status === "UNSOLD") continue;
      const player = fixture.players[index];
      expect(player).toBeDefined();
      expect(lot.soldPriceLakhs).toBeGreaterThanOrEqual(player!.basePriceLakhs);
      const winnerBid = lot.bids.find((bid) => bid.franchiseId === lot.winnerFranchiseId);
      expect(lot.soldPriceLakhs).toBeLessThanOrEqual(winnerBid!.maximumBidLakhs);
    }
  });

  it("rejects invalid bid increments", () => {
    expect(() => runAuction({ ...fixture, bidIncrementLakhs: 0 })).toThrow(/bidIncrementLakhs/);
  });

  it("rejects a missing user franchise", () => {
    expect(() => runAuction({ ...fixture, userFranchiseId: "missing" })).toThrow(/userFranchiseId/);
  });

  it("rejects unknown user bid player ids and seeds outside the 32-bit range", () => {
    expect(() => runAuction({ ...fixture, userMaxBidsLakhs: { "unknown-player": 100 } })).toThrow(/unknown player/);
    expect(() => runAuction({ ...fixture, seed: 0x1_0000_0000 })).toThrow(/unsigned 32-bit/);
  });
});
