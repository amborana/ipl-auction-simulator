import type { PlayerRole } from "../auction";
import {
  applyAuctionCommand,
  getRequiredBidAmount,
  type AuctionCommand,
  type AuctionState,
} from "../engine/auction/kernel";
import type { PlayerValuationEstimate } from "../valuation";

export interface FranchiseBidderStrategy {
  readonly version: string;
  readonly franchiseId: string;
  readonly targetRoleCounts: Readonly<Partial<Record<PlayerRole, number>>>;
  readonly riskToleranceBps: number;
  readonly aggressionBps: number;
  readonly maximumNeedPremiumBps: number;
  readonly maximumRiskPremiumBps: number;
  readonly maximumAggressionPremiumBps: number;
  readonly purseReserveLakhs: number;
}

export interface RivalDemandEstimate {
  readonly franchiseId: string;
  readonly demandScoreBps: number;
  readonly roleScarcityBps: number;
  readonly purseCapacityBps: number;
  readonly rosterCapacityBps: number;
  readonly overseasCapacityBps: number;
  readonly evidence: "PUBLIC_STATE_HEURISTIC";
}

export type BidDecisionReason =
  | "BID_PROPOSED"
  | "AUCTION_NOT_OPEN"
  | "NO_ESTIMATE"
  | "UNKNOWN_FRANCHISE"
  | "ALREADY_HIGHEST_BIDDER"
  | "ROLE_TARGET_MET"
  | "PURSE_RESERVE"
  | "VALUE_CEILING"
  | "KERNEL_REJECTED";

export interface BidDecision {
  readonly action: "BID" | "PASS";
  readonly reason: BidDecisionReason;
  readonly command: Extract<AuctionCommand, { type: "BID" }> | null;
  readonly maximumWillingnessToPayLakhs: number;
  readonly budgetCeilingLakhs: number;
  readonly requiredBidLakhs: number | null;
  readonly rationale: readonly string[];
  readonly rivalDemand: readonly RivalDemandEstimate[];
}

export function validateFranchiseBidderStrategy(strategy: FranchiseBidderStrategy): void {
  if (!strategy.version.trim() || !strategy.franchiseId.trim()) throw new Error("strategy version and franchiseId are required");
  for (const [field, value] of [
    ["riskToleranceBps", strategy.riskToleranceBps],
    ["aggressionBps", strategy.aggressionBps],
    ["maximumNeedPremiumBps", strategy.maximumNeedPremiumBps],
    ["maximumRiskPremiumBps", strategy.maximumRiskPremiumBps],
    ["maximumAggressionPremiumBps", strategy.maximumAggressionPremiumBps],
  ] as const) {
    if (!Number.isSafeInteger(value) || value < 0 || value > 10_000) throw new Error(field + " must be between 0 and 10000");
  }
  if (!Number.isSafeInteger(strategy.purseReserveLakhs) || strategy.purseReserveLakhs < 0) {
    throw new Error("purseReserveLakhs must be a non-negative safe integer");
  }
  for (const [role, target] of Object.entries(strategy.targetRoleCounts)) {
    if (!Number.isSafeInteger(target) || target < 0) throw new Error("target role counts must be non-negative safe integers");
    if (!["BATTER", "BOWLER", "ALL_ROUNDER", "WICKET_KEEPER", "UNCLASSIFIED"].includes(role)) {
      throw new Error("target role count contains an unsupported role");
    }
  }
}

function countRole(state: AuctionState, playerIds: readonly string[], role: PlayerRole): number {
  return playerIds.reduce((count, id) => count + (state.players[id]?.role === role ? 1 : 0), 0);
}

export function estimateRivalDemand(state: AuctionState, playerId: string, excludeFranchiseId?: string): RivalDemandEstimate[] {
  const player = state.players[playerId];
  if (!player) return [];
  return Object.values(state.franchises)
    .filter((franchise) => franchise.id !== excludeFranchiseId)
    .map((franchise): RivalDemandEstimate => {
      const squadSize = franchise.squadPlayerIds.length;
      const overseasCount = franchise.squadPlayerIds.reduce((count, id) =>
        count + (state.players[id]?.nationality === "OVERSEAS" ? 1 : 0), 0);
      const roleCount = countRole(state, franchise.squadPlayerIds, player.role);
      const roleScarcityBps = Math.max(0, 10_000 - roleCount * 2_000);
      const purseCapacityBps = Math.round(franchise.remainingPurseLakhs / state.ruleset.pursePerFranchiseLakhs * 10_000);
      const rosterCapacityBps = Math.round((state.ruleset.maximumSquadSize - squadSize) / state.ruleset.maximumSquadSize * 10_000);
      const overseasCapacityBps = player.nationality !== "OVERSEAS"
        ? 10_000
        : overseasCount < state.ruleset.maximumOverseasSquadSize ? 10_000 : 0;
      const eligible = franchise.remainingPurseLakhs >= player.basePrice.amountLakhs &&
        squadSize < state.ruleset.maximumSquadSize && overseasCapacityBps > 0;
      const demandScoreBps = eligible
        ? Math.round(roleScarcityBps * 0.4 + purseCapacityBps * 0.3 + rosterCapacityBps * 0.2 + overseasCapacityBps * 0.1)
        : 0;
      return {
        franchiseId: franchise.id, demandScoreBps, roleScarcityBps, purseCapacityBps,
        rosterCapacityBps, overseasCapacityBps, evidence: "PUBLIC_STATE_HEURISTIC",
      };
    })
    .filter((item) => item.demandScoreBps > 0)
    .sort((a, b) => b.demandScoreBps - a.demandScoreBps || a.franchiseId.localeCompare(b.franchiseId));
}

function pass(
  reason: BidDecisionReason,
  rationale: readonly string[],
  maximumWillingnessToPayLakhs = 0,
  budgetCeilingLakhs = 0,
  requiredBidLakhs: number | null = null,
  rivalDemand: readonly RivalDemandEstimate[] = [],
): BidDecision {
  return { action: "PASS", reason, command: null, maximumWillingnessToPayLakhs, budgetCeilingLakhs, requiredBidLakhs, rationale, rivalDemand };
}

export function decideFranchiseBid(
  state: AuctionState,
  strategy: FranchiseBidderStrategy,
  estimate: PlayerValuationEstimate | undefined,
): BidDecision {
  validateFranchiseBidderStrategy(strategy);
  if (state.phase !== "LOT_OPEN" || !state.currentLot) {
    return pass("AUCTION_NOT_OPEN", ["No open lot is available to bid on."]);
  }
  const franchise = state.franchises[strategy.franchiseId];
  if (!franchise) return pass("UNKNOWN_FRANCHISE", ["The strategy references a franchise outside this auction."]);
  if (!estimate) return pass("NO_ESTIMATE", ["No valuation estimate was supplied for this nominated player."]);
  if (state.currentLot.playerId !== estimate.playerId) {
    return pass("NO_ESTIMATE", ["The valuation does not match the currently nominated player."]);
  }
  if (state.currentLot.currentBidderId === franchise.id) {
    return pass("ALREADY_HIGHEST_BIDDER", ["The franchise is already the high bidder and will not bid against itself."]);
  }
  if (!Number.isSafeInteger(estimate.confidenceBps) || estimate.confidenceBps < 0 || estimate.confidenceBps > 10_000) {
    return pass("NO_ESTIMATE", ["Valuation confidence is outside the supported 0–10,000 basis-point range."]);
  }
  if (estimate.simulatedValueLakhs === null || estimate.confidenceBps === 0) {
    return pass("NO_ESTIMATE", ["No sufficiently supported simulated value is available; the agent will not invent a price."]);
  }
  if (!Number.isSafeInteger(estimate.simulatedValueLakhs) || estimate.simulatedValueLakhs < 1) {
    return pass("NO_ESTIMATE", ["The supplied simulated value is not a positive safe integer lakh amount."]);
  }

  const player = state.players[state.currentLot.playerId]!;
  const targetCount = strategy.targetRoleCounts[player.role] ?? 0;
  const currentRoleCount = countRole(state, franchise.squadPlayerIds, player.role);
  const roleDeficit = Math.max(0, targetCount - currentRoleCount);
  const roleNeedBps = targetCount > 0 ? Math.round(roleDeficit / targetCount * 10_000) : 0;
  const needPremiumBps = Math.round(strategy.maximumNeedPremiumBps * roleNeedBps / 10_000);
  const riskPremiumBps = Math.round(strategy.maximumRiskPremiumBps * strategy.riskToleranceBps / 10_000);
  const aggressionPremiumBps = Math.round(strategy.maximumAggressionPremiumBps * strategy.aggressionBps / 10_000);
  const totalPremiumBps = needPremiumBps + riskPremiumBps + aggressionPremiumBps;
  const maximumWillingnessToPayLakhs = Math.round(estimate.simulatedValueLakhs * (10_000 + totalPremiumBps) / 10_000);
  if (!Number.isSafeInteger(maximumWillingnessToPayLakhs)) {
    return pass("NO_ESTIMATE", ["The strategy-adjusted valuation exceeds the safe integer lakh range."]);
  }
  const budgetCeilingLakhs = Math.max(0, franchise.remainingPurseLakhs - strategy.purseReserveLakhs);
  const requiredBidLakhs = state.currentLot.currentBidLakhs === null
    ? state.currentLot.openingPriceLakhs
    : state.currentLot.currentBidLakhs + state.ruleset.bidIncrementLakhs;
  const rivalDemand = estimateRivalDemand(state, player.id, franchise.id);
  const rationale = [
    "Global performance estimate: ₹" + estimate.simulatedValueLakhs + " lakh (simulation calibration " + estimate.calibrationVersion + ", confidence " + estimate.confidenceBps + " bps).",
    "Role need: " + currentRoleCount + " held against target " + targetCount + "; need premium " + needPremiumBps + " bps.",
    "Risk/aggression premiums: " + riskPremiumBps + "/" + aggressionPremiumBps + " bps.",
    "Purse reserve: ₹" + strategy.purseReserveLakhs + " lakh retained; spend ceiling ₹" + budgetCeilingLakhs + " lakh.",
    "Public rival-demand estimates are heuristics from visible squad, purse and eligibility state, not claims about private franchise intent.",
  ];

  if (roleDeficit === 0) rationale.push("Role target is already met; no role-need premium is applied.");
  if (budgetCeilingLakhs < requiredBidLakhs) {
    return pass("PURSE_RESERVE", [...rationale, "The next legal bid would breach the franchise's reserved purse."], maximumWillingnessToPayLakhs, budgetCeilingLakhs, requiredBidLakhs, rivalDemand);
  }
  if (maximumWillingnessToPayLakhs < requiredBidLakhs) {
    return pass("VALUE_CEILING", [...rationale, "The next legal bid exceeds this agent's willingness-to-pay ceiling."], maximumWillingnessToPayLakhs, budgetCeilingLakhs, requiredBidLakhs, rivalDemand);
  }

  const command: Extract<AuctionCommand, { type: "BID" }> = {
    type: "BID", franchiseId: franchise.id, amountLakhs: requiredBidLakhs, expectedVersion: state.version,
  };
  const validation = applyAuctionCommand(state, command);
  if (!validation.accepted) {
    return pass("KERNEL_REJECTED", [...rationale, "Kernel rejected the proposal: " + validation.code + " — " + validation.message],
      maximumWillingnessToPayLakhs, budgetCeilingLakhs, requiredBidLakhs, rivalDemand);
  }
  return {
    action: "BID", reason: "BID_PROPOSED", command,
    maximumWillingnessToPayLakhs, budgetCeilingLakhs, requiredBidLakhs,
    rationale: [...rationale, "Proposed the next legal increment; the auction kernel remains the sole authority for acceptance."],
    rivalDemand,
  };
}
