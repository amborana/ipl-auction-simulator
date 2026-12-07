import type { AuctionPlayerRole, AuctionState } from "../engine/auction/kernel";

export type OpponentConfidence = "LOW" | "MEDIUM" | "HIGH";
export type OpponentTendency = "INSUFFICIENT_EVIDENCE" | "EARLY_SIGNAL" | "FREQUENT_BIDDER" | "SELECTIVE_BIDDER";

export interface PublicRoleActivity {
  readonly bids: number;
  readonly passes: number;
  readonly observations: number;
}

export interface OpponentIntelligenceReport {
  readonly franchiseId: string;
  readonly displayName: string;
  readonly source: "PUBLIC_AUCTION_EVENTS";
  readonly observedBids: number;
  readonly observedPasses: number;
  readonly observationCount: number;
  /** Beta(1,1) posterior mean for the probability of bidding on an observed turn. */
  readonly bidParticipationBps: number;
  /** 95% Wilson interval around the observed bid/pass ratio. */
  readonly bidParticipationLowerBps: number;
  readonly bidParticipationUpperBps: number;
  readonly averageBidPremiumBps: number | null;
  readonly confidence: OpponentConfidence;
  readonly tendency: OpponentTendency;
  readonly roleActivity: Readonly<Record<AuctionPlayerRole, PublicRoleActivity>>;
}

const ROLES: readonly AuctionPlayerRole[] = [
  "BATTER", "BOWLER", "ALL_ROUNDER", "WICKET_KEEPER", "UNCLASSIFIED",
];

interface MutableRoleActivity {
  bids: number;
  passes: number;
}
interface MutableOpponent {
  readonly franchiseId: string;
  readonly displayName: string;
  bids: number;
  passes: number;
  premiumTotalBps: number;
  premiumCount: number;
  readonly roleActivity: Record<AuctionPlayerRole, MutableRoleActivity>;
}

function emptyRoleActivity(): Record<AuctionPlayerRole, MutableRoleActivity> {
  return {
    BATTER: { bids: 0, passes: 0 },
    BOWLER: { bids: 0, passes: 0 },
    ALL_ROUNDER: { bids: 0, passes: 0 },
    WICKET_KEEPER: { bids: 0, passes: 0 },
    UNCLASSIFIED: { bids: 0, passes: 0 },
  };
}

function confidenceFor(observations: number): OpponentConfidence {
  if (observations >= 8) return "HIGH";
  if (observations >= 3) return "MEDIUM";
  return "LOW";
}

function tendencyFor(bids: number, observations: number): OpponentTendency {
  if (observations === 0) return "INSUFFICIENT_EVIDENCE";
  if (observations < 3) return "EARLY_SIGNAL";
  return bids / observations >= 0.65 ? "FREQUENT_BIDDER" : "SELECTIVE_BIDDER";
}

function wilsonInterval(bids: number, observations: number): {
  readonly lowerBps: number;
  readonly upperBps: number;
} {
  if (observations === 0) return { lowerBps: 0, upperBps: 10_000 };
  const z = 1.96;
  const zSquared = z * z;
  const proportion = bids / observations;
  const denominator = 1 + zSquared / observations;
  const centre = (proportion + zSquared / (2 * observations)) / denominator;
  const margin = z * Math.sqrt(
    (proportion * (1 - proportion) + zSquared / (4 * observations)) / observations,
  ) / denominator;
  return {
    lowerBps: Math.max(0, Math.floor((centre - margin) * 10_000)),
    upperBps: Math.min(10_000, Math.ceil((centre + margin) * 10_000)),
  };
}

/**
 * Reconstructs opponent tendencies exclusively from accepted public auction
 * commands. The report is derived from AuctionState.commandLog, so it survives
 * save/restore without a second mutable memory store.
 */
export function getOpponentIntelligenceReports(
  state: AuctionState,
  perspectiveFranchiseId: string,
): readonly OpponentIntelligenceReport[] {
  if (typeof perspectiveFranchiseId !== "string" || !perspectiveFranchiseId.trim()) {
    throw new Error("perspectiveFranchiseId is required");
  }
  if (!state.franchises[perspectiveFranchiseId]) {
    throw new Error("perspective franchise is not part of this auction");
  }

  const opponents = new Map<string, MutableOpponent>();
  for (const franchise of Object.values(state.franchises)) {
    if (franchise.id === perspectiveFranchiseId) continue;
    opponents.set(franchise.id, {
      franchiseId: franchise.id,
      displayName: franchise.displayName,
      bids: 0,
      passes: 0,
      premiumTotalBps: 0,
      premiumCount: 0,
      roleActivity: emptyRoleActivity(),
    });
  }

  let activePlayerId: string | null = null;
  for (const command of state.commandLog) {
    switch (command.type) {
      case "NOMINATE":
        activePlayerId = command.playerId;
        break;
      case "BID":
      case "PASS": {
        if (!activePlayerId) break;
        const opponent = opponents.get(command.franchiseId);
        const player = state.players[activePlayerId];
        if (!opponent || !player) break;
        const activity = opponent.roleActivity[player.role];
        if (command.type === "BID") {
          opponent.bids += 1;
          activity.bids += 1;
          opponent.premiumTotalBps += Math.max(
            0,
            Math.round((command.amountLakhs - player.basePrice.amountLakhs) /
              player.basePrice.amountLakhs * 10_000),
          );
          opponent.premiumCount += 1;
        } else {
          opponent.passes += 1;
          activity.passes += 1;
        }
        break;
      }
      case "CLOSE_LOT":
      case "WITHDRAW_LOT":
        activePlayerId = null;
        break;
      case "EXERCISE_RTM":
      case "DECLINE_RTM":
      case "COMPLETE_AUCTION":
        break;
    }
  }

  return [...opponents.values()].map((opponent) => {
    const observationCount = opponent.bids + opponent.passes;
    const interval = wilsonInterval(opponent.bids, observationCount);
    const roleActivity = Object.fromEntries(ROLES.map((role) => {
      const activity = opponent.roleActivity[role];
      return [role, {
        bids: activity.bids,
        passes: activity.passes,
        observations: activity.bids + activity.passes,
      }];
    })) as Record<AuctionPlayerRole, PublicRoleActivity>;
    return {
      franchiseId: opponent.franchiseId,
      displayName: opponent.displayName,
      source: "PUBLIC_AUCTION_EVENTS" as const,
      observedBids: opponent.bids,
      observedPasses: opponent.passes,
      observationCount,
      bidParticipationBps: Math.round((opponent.bids + 1) / (observationCount + 2) * 10_000),
      bidParticipationLowerBps: interval.lowerBps,
      bidParticipationUpperBps: interval.upperBps,
      averageBidPremiumBps: opponent.premiumCount === 0
        ? null
        : Math.round(opponent.premiumTotalBps / opponent.premiumCount),
      confidence: confidenceFor(observationCount),
      tendency: tendencyFor(opponent.bids, observationCount),
      roleActivity,
    };
  }).sort((a, b) => a.displayName.localeCompare(b.displayName));
}
