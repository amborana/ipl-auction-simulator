import type { AuctionCommand, AuctionRejectionCode, AuctionState } from "../engine/auction/kernel";
import { applyAuctionCommand } from "../engine/auction/kernel";
import {
  decideFranchiseBid,
  validateFranchiseBidderStrategy,
  type FranchiseBidderStrategy,
} from "./franchise-bidder";
import type { PlayerValuationEstimate } from "../valuation";

export interface AgentAuctionRunInput {
  readonly initialState: AuctionState;
  readonly nominationOrder: readonly string[];
  readonly strategies: readonly FranchiseBidderStrategy[];
  readonly estimatesByPlayerId: Readonly<Record<string, PlayerValuationEstimate | undefined>>;
  readonly maximumTurnsPerLot?: number;
}

export interface AgentAuctionDecisionRecord {
  readonly playerId: string;
  readonly franchiseId: string | null;
  readonly action: "BID" | "PASS" | "NOMINATION_SKIPPED";
  readonly reason: string;
  readonly amountLakhs: number | null;
  readonly accepted: boolean;
  readonly kernelRejectionCode?: AuctionRejectionCode;
}

export interface AgentAuctionRunResult {
  readonly state: AuctionState;
  readonly decisions: readonly AgentAuctionDecisionRecord[];
  readonly completed: boolean;
  readonly completionError: string | null;
}

function applyOrThrow(state: AuctionState, command: AuctionCommand): AuctionState {
  const result = applyAuctionCommand(state, command);
  if (!result.accepted) throw new Error("auction simulation command failed: " + result.code + " — " + result.message);
  return result.state;
}

/**
 * Deterministic multi-agent auction loop.
 * Strategy order rotates by lot to avoid always giving the same franchise first move.
 * Agents only propose; the kernel is the sole authority that accepts state transitions.
 */
export function runAgentAuction(input: AgentAuctionRunInput): AgentAuctionRunResult {
  const { initialState } = input;
  if (initialState.phase !== "READY") throw new Error("agent auction must start from a READY auction state");
  const maximumTurnsPerLot = input.maximumTurnsPerLot ?? 10_000;
  if (!Number.isSafeInteger(maximumTurnsPerLot) || maximumTurnsPerLot < 1) {
    throw new Error("maximumTurnsPerLot must be a positive safe integer");
  }

  const franchiseIds = Object.keys(initialState.franchises).sort();
  if (input.strategies.length !== franchiseIds.length) {
    throw new Error("exactly one strategy is required for every franchise");
  }
  const strategyByFranchise = new Map<string, FranchiseBidderStrategy>();
  for (const strategy of input.strategies) {
    validateFranchiseBidderStrategy(strategy);
    if (!initialState.franchises[strategy.franchiseId]) throw new Error("strategy references an unknown franchise");
    if (strategyByFranchise.has(strategy.franchiseId)) throw new Error("duplicate strategy for franchise " + strategy.franchiseId);
    strategyByFranchise.set(strategy.franchiseId, strategy);
  }
  if (franchiseIds.some((id) => !strategyByFranchise.has(id))) {
    throw new Error("every franchise must have exactly one bidding strategy");
  }

  if (new Set(input.nominationOrder).size !== input.nominationOrder.length) {
    throw new Error("nominationOrder must not contain duplicate players");
  }
  for (const playerId of input.nominationOrder) {
    if (!initialState.players[playerId]) throw new Error("nominationOrder references unknown player " + playerId);
  }

  let state = initialState;
  const decisions: AgentAuctionDecisionRecord[] = [];
  for (let lotIndex = 0; lotIndex < input.nominationOrder.length; lotIndex += 1) {
    if (state.phase === "COMPLETED") break;
    const playerId = input.nominationOrder[lotIndex]!;
    const nomination = applyAuctionCommand(state, {
      type: "NOMINATE", playerId, expectedVersion: state.version,
    });
    if (!nomination.accepted) {
      decisions.push({
        playerId, franchiseId: null, action: "NOMINATION_SKIPPED",
        reason: nomination.code + ": " + nomination.message, amountLakhs: null, accepted: false,
        kernelRejectionCode: nomination.code,
      });
      continue;
    }
    state = nomination.state;

    let consecutivePasses = 0;
    let turns = 0;
    while (state.phase === "LOT_OPEN" && state.currentLot) {
      if (turns >= maximumTurnsPerLot) {
        throw new Error("maximumTurnsPerLot exceeded for player " + playerId);
      }
      const franchiseId = franchiseIds[(turns + lotIndex) % franchiseIds.length]!;
      const strategy = strategyByFranchise.get(franchiseId)!;
      const decision = decideFranchiseBid(state, strategy, (Object.hasOwn(input.estimatesByPlayerId, playerId) ? input.estimatesByPlayerId[playerId] : undefined));
      turns += 1;

      if (decision.action === "BID" && decision.command) {
        const bid = applyAuctionCommand(state, decision.command);
        if (bid.accepted) {
          state = bid.state;
          consecutivePasses = 0;
          decisions.push({
            playerId, franchiseId, action: "BID", reason: decision.reason,
            amountLakhs: decision.command.amountLakhs, accepted: true,
          });
          continue;
        }
        decisions.push({
          playerId, franchiseId, action: "PASS",
          reason: "KERNEL_REJECTED: " + bid.code + " — " + bid.message,
          amountLakhs: decision.command.amountLakhs, accepted: false,
          kernelRejectionCode: bid.code,
        });
      } else {
        decisions.push({
          playerId, franchiseId, action: "PASS", reason: decision.reason,
          amountLakhs: null, accepted: false,
        });
      }
      consecutivePasses += 1;
      if (consecutivePasses >= franchiseIds.length) break;
    }

    state = applyOrThrow(state, { type: "CLOSE_LOT", expectedVersion: state.version });
  }

  const completion = applyAuctionCommand(state, { type: "COMPLETE_AUCTION", expectedVersion: state.version });
  if (completion.accepted) {
    state = completion.state;
    return { state, decisions, completed: true, completionError: null };
  }
  return { state, decisions, completed: false, completionError: completion.code + ": " + completion.message };
}
