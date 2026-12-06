import { createRandomSource, deriveSeed } from "./random";

export type PlayerRole = "BATTER" | "BOWLER" | "ALL_ROUNDER" | "WICKET_KEEPER" | "UNCLASSIFIED";

export interface AuctionPlayer {
  readonly id: string;
  readonly displayName: string;
  readonly role: PlayerRole;
  /** All money is integer lakh units. 100 lakh = 1 crore. */
  readonly basePriceLakhs: number;
}

export interface FranchiseBidder {
  readonly id: string;
  readonly displayName: string;
  readonly purseLakhs: number;
  /** 10_000 = 1.0x valuation. */
  readonly valuationMultiplierBps: number;
  /** 0..10_000; higher values modestly increase valuation variance. */
  readonly riskToleranceBps: number;
}

export interface AuctionInput {
  readonly seed: number;
  readonly bidIncrementLakhs: number;
  readonly players: readonly AuctionPlayer[];
  readonly franchises: readonly FranchiseBidder[];
  readonly userFranchiseId: string;
  /** The user's maximum willingness to pay for each player, in lakh units. */
  readonly userMaxBidsLakhs: Readonly<Record<string, number>>;
}

export interface AuctionResult {
  readonly seed: number;
  readonly lots: readonly AuctionLotResult[];
  readonly remainingPurseLakhs: Readonly<Record<string, number>>;
}

export interface AuctionLotResult {
  readonly playerId: string;
  readonly status: "SOLD" | "UNSOLD";
  readonly winnerFranchiseId: string | null;
  readonly soldPriceLakhs: number | null;
  readonly bids: readonly { readonly franchiseId: string; readonly maximumBidLakhs: number }[];
}

function assertNonNegativeInteger(value: number, field: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(`${field} must be a non-negative safe integer`);
  }
}

export function runAuction(input: AuctionInput): AuctionResult {
  assertNonNegativeInteger(input.seed, "seed");
  if (input.seed > 0xffff_ffff) throw new Error("seed must fit the unsigned 32-bit generator range");
  if (!input.userMaxBidsLakhs || typeof input.userMaxBidsLakhs !== "object" || Array.isArray(input.userMaxBidsLakhs)) {
    throw new Error("userMaxBidsLakhs must be a player-id map");
  }
  if (!Number.isSafeInteger(input.bidIncrementLakhs) || input.bidIncrementLakhs <= 0) {
    throw new Error("bidIncrementLakhs must be a positive safe integer");
  }

  const franchiseIds = new Set<string>();
  const playerIds = new Set<string>();
  const purse = new Map<string, number>();

  for (const franchise of input.franchises) {
    if (!franchise.id.trim() || franchiseIds.has(franchise.id)) throw new Error("Franchise ids must be unique and non-empty");
    if (!franchise.displayName.trim()) throw new Error("Franchise display name is required");
    franchiseIds.add(franchise.id);
    assertNonNegativeInteger(franchise.purseLakhs, "purseLakhs");
    if (!Number.isSafeInteger(franchise.valuationMultiplierBps) || franchise.valuationMultiplierBps <= 0 || franchise.valuationMultiplierBps > 1_000_000) {
      throw new Error("valuationMultiplierBps must be between 1 and 1000000");
    }
    if (!Number.isSafeInteger(franchise.riskToleranceBps) || franchise.riskToleranceBps < 0 || franchise.riskToleranceBps > 10_000) {
      throw new Error("riskToleranceBps must be between 0 and 10000");
    }
    purse.set(franchise.id, franchise.purseLakhs);
  }

  if (!franchiseIds.has(input.userFranchiseId)) throw new Error("userFranchiseId must identify a franchise");

  for (const player of input.players) {
    if (!player.id.trim() || playerIds.has(player.id)) throw new Error("Player ids must be unique and non-empty");
    if (!player.displayName.trim()) throw new Error("Player display name is required");
    if (!["BATTER", "BOWLER", "ALL_ROUNDER", "WICKET_KEEPER", "UNCLASSIFIED"].includes(player.role)) throw new Error("Player role is invalid");
    playerIds.add(player.id);
    if (!Number.isSafeInteger(player.basePriceLakhs) || player.basePriceLakhs <= 0) {
      throw new Error("Player base price must be a positive safe integer");
    }
  }
  for (const [playerId, maximumBid] of Object.entries(input.userMaxBidsLakhs)) {
    if (!playerIds.has(playerId)) throw new Error("User maximum bid references an unknown player");
    assertNonNegativeInteger(maximumBid, "user maximum bid");
  }

  const results: AuctionLotResult[] = [];
  for (const player of input.players) {

    const bids: { franchiseId: string; maximumBidLakhs: number; tieBreak: number }[] = [];
    for (const franchise of input.franchises) {
      const available = purse.get(franchise.id) ?? 0;
      if (available < player.basePriceLakhs) continue;

      let maximum: number;
      if (franchise.id === input.userFranchiseId) {
        const requested = Object.hasOwn(input.userMaxBidsLakhs, player.id) ? input.userMaxBidsLakhs[player.id]! : 0;
        assertNonNegativeInteger(requested, "user maximum bid");
        maximum = Math.min(requested, available);
      } else {
        const random = createRandomSource(deriveSeed(input.seed, player.id, franchise.id));
        const variance = (random.next() * 2 - 1) * (franchise.riskToleranceBps / 10_000) * 0.12;
        const valuationFactor = (franchise.valuationMultiplierBps / 10_000) * (1 + variance);
        // Clamp before multiplication so very large valid integer inputs cannot lose precision.
        maximum = player.basePriceLakhs >= available / valuationFactor
          ? available
          : Math.min(available, Math.max(0, Math.round(player.basePriceLakhs * valuationFactor)));
      }

      if (maximum >= player.basePriceLakhs) {
        const tieRandom = createRandomSource(deriveSeed(input.seed, "tie", player.id, franchise.id));
        bids.push({ franchiseId: franchise.id, maximumBidLakhs: maximum, tieBreak: tieRandom.next() });
      }
    }

    bids.sort((left, right) =>
      right.maximumBidLakhs - left.maximumBidLakhs || left.tieBreak - right.tieBreak || left.franchiseId.localeCompare(right.franchiseId),
    );

    const winner = bids[0];
    if (!winner) {
      results.push({ playerId: player.id, status: "UNSOLD", winnerFranchiseId: null, soldPriceLakhs: null, bids: [] });
      continue;
    }

    const runnerUp = bids[1];
    const priceNeededToWin = runnerUp
      ? runnerUp.maximumBidLakhs + input.bidIncrementLakhs
      : player.basePriceLakhs;
    const soldPrice = Math.min(winner.maximumBidLakhs, Math.max(player.basePriceLakhs, priceNeededToWin));
    purse.set(winner.franchiseId, (purse.get(winner.franchiseId) ?? 0) - soldPrice);

    results.push({
      playerId: player.id,
      status: "SOLD",
      winnerFranchiseId: winner.franchiseId,
      soldPriceLakhs: soldPrice,
      bids: bids.map(({ franchiseId, maximumBidLakhs }) => ({ franchiseId, maximumBidLakhs })),
    });
  }

  return {
    seed: input.seed,
    lots: results,
    remainingPurseLakhs: Object.fromEntries(purse.entries()),
  };
}
