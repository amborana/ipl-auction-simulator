/**
 * Authoritative, headless auction kernel.
 *
 * This module owns legality and state transitions only. It deliberately does
 * not estimate player value or choose bids. Currency is integer lakh units.
 */
export type AuctionFormat = "MEGA" | "MINI" | "CUSTOM";
export type RuleEvidenceStatus = "VERIFIED" | "PROVISIONAL" | "SIMULATION";
export type PlayerNationality = "INDIAN" | "OVERSEAS" | "UNKNOWN";
export type PlayerRegistrationStatus = "REGISTERED" | "RETAINED" | "UNREGISTERED" | "UNKNOWN";
export type AuctionPlayerRole = "BATTER" | "BOWLER" | "ALL_ROUNDER" | "WICKET_KEEPER" | "UNCLASSIFIED";

export interface RuleEvidence {
  readonly status: RuleEvidenceStatus;
  readonly effectiveSeason: number;
  readonly sourceUrl?: string;
  readonly note: string;
}

export interface AuctionRuleset {
  readonly id: string;
  readonly season: number;
  readonly format: AuctionFormat;
  readonly pursePerFranchiseLakhs: number;
  readonly minimumSquadSize: number;
  readonly maximumSquadSize: number;
  readonly maximumOverseasSquadSize: number;
  /** Fixed fallback increment for this explicitly configured ruleset. */
  readonly bidIncrementLakhs: number;
  /** Optional progressive bands; upToLakhs is an exclusive upper bound and the final band must be null. */
  readonly bidIncrementBands?: readonly { readonly upToLakhs: number | null; readonly incrementLakhs: number }[];
  readonly allowAcceleratedLots?: boolean;
  readonly allowLotWithdrawals?: boolean;
  /** Enables the explicitly configured simulation matching-right workflow. */
  readonly matchingRightsEnabled?: boolean;
  /** Season-specific retention cap; omitted when the ruleset has no retention mechanism. */
  readonly maximumRetentionsPerFranchise?: number;
  readonly evidence: RuleEvidence;
  /** Must be explicit when any rule or reserve price is simulated/provisional. */
  readonly allowSimulationAssumptions: boolean;
}

export interface AuctionPrice {
  readonly amountLakhs: number;
  readonly basis: "OFFICIAL" | "SIMULATED";
  readonly sourceUrl?: string;
}

export interface AuctionPlayer {
  readonly id: string;
  readonly displayName: string;
  readonly role: AuctionPlayerRole;
  readonly nationality: PlayerNationality;
  readonly registrationStatus: PlayerRegistrationStatus;
  readonly basePrice: AuctionPrice;
}

export interface AuctionFranchiseInput {
  readonly id: string;
  readonly displayName: string;
  /** Remaining purse after retentions/pre-auction commitments. */
  readonly remainingPurseLakhs: number;
  readonly initialSquadPlayerIds: readonly string[];
  /** Former players for whom this franchise owns a configured matching right. */
  readonly matchingRightsPlayerIds?: readonly string[];
  /** Retained players must also appear in initialSquadPlayerIds. */
  readonly retainedPlayerIds?: readonly string[];
  readonly retentionPricesByPlayerId?: Readonly<Record<string, AuctionPrice>>;
  /** Non-retention pre-auction spend; required when explicit purse accounting is supplied. */
  readonly preAuctionCommitmentsLakhs?: number;
}

export interface CreateAuctionInput {
  readonly auctionId: string;
  readonly seed: number;
  readonly ruleset: AuctionRuleset;
  readonly players: readonly AuctionPlayer[];
  readonly franchises: readonly AuctionFranchiseInput[];
}

export interface AuctionFranchiseState {
  readonly id: string;
  readonly displayName: string;
  readonly remainingPurseLakhs: number;
  readonly squadPlayerIds: readonly string[];
  readonly matchingRightsPlayerIds: readonly string[];
  readonly retainedPlayerIds: readonly string[];
  readonly retentionSpendLakhs: number;
  readonly preAuctionCommitmentsLakhs: number;
}

export interface OpenLot {
  readonly playerId: string;
  readonly openingPriceLakhs: number;
  readonly currentBidLakhs: number | null;
  readonly currentBidderId: string | null;
  readonly bidCount: number;
  readonly attemptNumber: number;
  readonly pendingMatchingRightFranchiseId: string | null;
}

export interface AuctionLotResult {
  readonly playerId: string;
  readonly status: "SOLD" | "UNSOLD" | "WITHDRAWN";
  readonly attemptNumber: number;
  readonly winnerFranchiseId: string | null;
  readonly soldPriceLakhs: number | null;
}

export type AuctionPhase = "READY" | "LOT_OPEN" | "RTM_PENDING" | "COMPLETED";

export type AuctionCommand =
  | { readonly type: "NOMINATE"; readonly playerId: string; readonly accelerated?: boolean; readonly expectedVersion: number }
  | { readonly type: "BID"; readonly franchiseId: string; readonly amountLakhs: number; readonly expectedVersion: number }
  | { readonly type: "PASS"; readonly franchiseId: string; readonly expectedVersion: number }
  | { readonly type: "CLOSE_LOT"; readonly expectedVersion: number }
  | { readonly type: "WITHDRAW_LOT"; readonly expectedVersion: number }
  | { readonly type: "EXERCISE_RTM"; readonly franchiseId: string; readonly expectedVersion: number }
  | { readonly type: "DECLINE_RTM"; readonly franchiseId: string; readonly expectedVersion: number }
  | { readonly type: "COMPLETE_AUCTION"; readonly expectedVersion: number };

export interface AuctionEvent {
  readonly sequence: number;
  readonly version: number;
  readonly type: AuctionCommand["type"];
  readonly command: AuctionCommand;
  readonly detail: string;
}

export interface AuctionState {
  readonly auctionId: string;
  readonly seed: number;
  readonly ruleset: AuctionRuleset;
  readonly version: number;
  readonly phase: AuctionPhase;
  readonly players: Readonly<Record<string, AuctionPlayer>>;
  readonly franchises: Readonly<Record<string, AuctionFranchiseState>>;
  readonly soldTo: Readonly<Record<string, string>>;
  readonly currentLot: OpenLot | null;
  readonly lotResults: readonly AuctionLotResult[];
  readonly events: readonly AuctionEvent[];
  /** Accepted commands are retained so the state can be deterministically replayed. */
  readonly commandLog: readonly AuctionCommand[];
}

export type AuctionRejectionCode =
  | "INVALID_COMMAND"
  | "STALE_VERSION"
  | "INVALID_PHASE"
  | "UNKNOWN_PLAYER"
  | "PLAYER_NOT_REGISTERED"
  | "UNKNOWN_NATIONALITY"
  | "PLAYER_ALREADY_SOLD"
  | "PLAYER_ALREADY_NOMINATED"
  | "PLAYER_ALREADY_OWNED"
  | "NO_ELIGIBLE_BUYER"
  | "UNKNOWN_FRANCHISE"
  | "INVALID_BID_AMOUNT"
  | "BID_INCREMENT"
  | "ALREADY_HIGHEST_BIDDER"
  | "INSUFFICIENT_PURSE"
  | "SQUAD_LIMIT"
  | "OVERSEAS_LIMIT"
  | "MINIMUM_SQUAD_NOT_MET"
  | "LOT_WITHDRAWAL_DISABLED"
  | "MATCHING_RIGHT_NOT_AVAILABLE";

export type AuctionCommandResult =
  | { readonly accepted: true; readonly state: AuctionState; readonly event: AuctionEvent }
  | { readonly accepted: false; readonly state: AuctionState; readonly code: AuctionRejectionCode; readonly message: string };

function isSafeIntegerAtLeast(value: number, minimum: number): boolean {
  return Number.isSafeInteger(value) && value >= minimum;
}

function isHttpUrl(value: string | undefined): boolean {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  return trimmed.startsWith("https://") || trimmed.startsWith("http://");
}

function validateRuleset(ruleset: AuctionRuleset): void {
  if (!ruleset.id.trim()) throw new Error("ruleset id must be non-empty");
  if (!["MEGA", "MINI", "CUSTOM"].includes(ruleset.format)) throw new Error("auction format is unsupported");
  if (!["VERIFIED", "PROVISIONAL", "SIMULATION"].includes(ruleset.evidence.status)) throw new Error("ruleset evidence status is invalid");
  if (!isSafeIntegerAtLeast(ruleset.season, 2008)) throw new Error("ruleset season must be a safe integer >= 2008");
  if (!isSafeIntegerAtLeast(ruleset.pursePerFranchiseLakhs, 1)) throw new Error("pursePerFranchiseLakhs must be positive");
  if (!isSafeIntegerAtLeast(ruleset.minimumSquadSize, 0) ||
      !isSafeIntegerAtLeast(ruleset.maximumSquadSize, 1) ||
      ruleset.minimumSquadSize > ruleset.maximumSquadSize) {
    throw new Error("squad size bounds are invalid");
  }
  if (!isSafeIntegerAtLeast(ruleset.maximumOverseasSquadSize, 0) ||
      ruleset.maximumOverseasSquadSize > ruleset.maximumSquadSize) {
    throw new Error("maximumOverseasSquadSize is invalid");
  }
  if (!isSafeIntegerAtLeast(ruleset.bidIncrementLakhs, 1)) throw new Error("bidIncrementLakhs must be positive");
  if (ruleset.allowAcceleratedLots !== undefined && typeof ruleset.allowAcceleratedLots !== "boolean") throw new Error("allowAcceleratedLots must be boolean when configured");
  if (ruleset.allowLotWithdrawals !== undefined && typeof ruleset.allowLotWithdrawals !== "boolean") throw new Error("allowLotWithdrawals must be boolean when configured");
  if (ruleset.matchingRightsEnabled !== undefined && typeof ruleset.matchingRightsEnabled !== "boolean") throw new Error("matchingRightsEnabled must be boolean when configured");
  if (ruleset.maximumRetentionsPerFranchise !== undefined && !isSafeIntegerAtLeast(ruleset.maximumRetentionsPerFranchise, 0)) throw new Error("maximumRetentionsPerFranchise must be a non-negative safe integer");
  if (ruleset.bidIncrementBands !== undefined) {
    if (!Array.isArray(ruleset.bidIncrementBands) || ruleset.bidIncrementBands.length === 0) throw new Error("bidIncrementBands must be a non-empty ordered list");
    let previousUpperBound = 0;
    ruleset.bidIncrementBands.forEach((band, index) => {
      if (!isSafeIntegerAtLeast(band.incrementLakhs, 1)) throw new Error("bid increment band amount must be positive");
      if (band.upToLakhs === null) {
        if (index !== ruleset.bidIncrementBands!.length - 1) throw new Error("unbounded bid increment band must be last");
      } else {
        if (!isSafeIntegerAtLeast(band.upToLakhs, 1) || band.upToLakhs <= previousUpperBound) throw new Error("bid increment band bounds must be positive and strictly increasing");
        previousUpperBound = band.upToLakhs;
      }
    });
    if (ruleset.bidIncrementBands[ruleset.bidIncrementBands.length - 1]!.upToLakhs !== null) throw new Error("final bid increment band must be unbounded");
  }
  if (!isSafeIntegerAtLeast(ruleset.evidence.effectiveSeason, 2008) || ruleset.evidence.effectiveSeason > ruleset.season || !ruleset.evidence.note.trim()) {
    throw new Error("ruleset evidence requires an effective season and note");
  }
  if (ruleset.evidence.status === "VERIFIED" && !isHttpUrl(ruleset.evidence.sourceUrl)) {
    throw new Error("verified rulesets require an HTTP(S) source URL");
  }
  if (typeof ruleset.allowSimulationAssumptions !== "boolean") throw new Error("allowSimulationAssumptions must be explicit");
  if (ruleset.evidence.status !== "VERIFIED" && !ruleset.allowSimulationAssumptions) {
    throw new Error("provisional or simulated rules require allowSimulationAssumptions=true");
  }
}

function validateAuctionPrice(price: AuctionPrice, label: string, allowSimulationAssumptions: boolean): void {
  if (!["OFFICIAL", "SIMULATED"].includes(price.basis)) throw new Error(label + " basis is invalid");
  if (!isSafeIntegerAtLeast(price.amountLakhs, 1)) throw new Error(label + " amount must be a positive safe integer");
  if (price.basis === "OFFICIAL" && !isHttpUrl(price.sourceUrl)) throw new Error(label + " official prices require an HTTP(S) source URL");
  if (price.basis === "SIMULATED" && !allowSimulationAssumptions) throw new Error(label + " simulated prices require allowSimulationAssumptions=true");
}

function validatePlayer(player: AuctionPlayer, allowSimulationAssumptions: boolean): void {
  if (!player.id.trim() || !player.displayName.trim()) throw new Error("player id and displayName must be non-empty");
  if (!["BATTER", "BOWLER", "ALL_ROUNDER", "WICKET_KEEPER", "UNCLASSIFIED"].includes(player.role)) throw new Error("player role is invalid");
  if (!["INDIAN", "OVERSEAS", "UNKNOWN"].includes(player.nationality)) throw new Error("player nationality is invalid");
  if (!["REGISTERED", "RETAINED", "UNREGISTERED", "UNKNOWN"].includes(player.registrationStatus)) throw new Error("player registration status is invalid");
  validateAuctionPrice(player.basePrice, "player base price", allowSimulationAssumptions);
}

export function createAuctionState(input: CreateAuctionInput): AuctionState {
  if (!input.auctionId.trim()) throw new Error("auctionId must be non-empty");
  if (!isSafeIntegerAtLeast(input.seed, 0)) throw new Error("seed must be a non-negative safe integer");
  validateRuleset(input.ruleset);

  const players: Record<string, AuctionPlayer> = Object.create(null) as Record<string, AuctionPlayer>;
  for (const player of input.players) {
    validatePlayer(player, input.ruleset.allowSimulationAssumptions);
    if (Object.hasOwn(players, player.id)) throw new Error("player ids must be unique");
    players[player.id] = { ...player, basePrice: { ...player.basePrice } };
  }
  if (Object.keys(players).length === 0) throw new Error("auction player pool must not be empty");

  const franchises: Record<string, AuctionFranchiseState> = Object.create(null) as Record<string, AuctionFranchiseState>;
  const assignedPlayers = new Set<string>();
  const matchingRightOwners = new Map<string, string>();
  for (const franchise of input.franchises) {
    if (!franchise.id.trim() || !franchise.displayName.trim() || Object.hasOwn(franchises, franchise.id)) {
      throw new Error("franchise ids must be unique and names must be non-empty");
    }
    if (!isSafeIntegerAtLeast(franchise.remainingPurseLakhs, 0) ||
        franchise.remainingPurseLakhs > input.ruleset.pursePerFranchiseLakhs) {
      throw new Error("franchise remaining purse is outside the configured purse");
    }
    if (new Set(franchise.initialSquadPlayerIds).size !== franchise.initialSquadPlayerIds.length) {
      throw new Error("initial franchise squad contains duplicate players");
    }
    if (franchise.initialSquadPlayerIds.length > input.ruleset.maximumSquadSize) {
      throw new Error("initial franchise squad exceeds maximumSquadSize");
    }
    let overseasCount = 0;
    for (const playerId of franchise.initialSquadPlayerIds) {
      const player = players[playerId];
      if (!player) throw new Error("initial squad references an unknown player: " + playerId);
      if (assignedPlayers.has(playerId)) throw new Error("a player cannot belong to multiple initial squads");
      if (matchingRightOwners.has(playerId)) throw new Error("a player cannot be retained and have a matching right");
      if (player.nationality === "UNKNOWN") throw new Error("initial squad player nationality must be known");
      if (player.nationality === "OVERSEAS") overseasCount += 1;
      assignedPlayers.add(playerId);
    }
    if (overseasCount > input.ruleset.maximumOverseasSquadSize) {
      throw new Error("initial squad exceeds maximumOverseasSquadSize");
    }
    const retainedPlayerIds = franchise.retainedPlayerIds ?? [];
    if (new Set(retainedPlayerIds).size !== retainedPlayerIds.length) throw new Error("retained player list contains duplicates");
    if (retainedPlayerIds.length > 0 && input.ruleset.maximumRetentionsPerFranchise === undefined) throw new Error("maximumRetentionsPerFranchise must be configured when retentions are present");
    if (input.ruleset.maximumRetentionsPerFranchise !== undefined && retainedPlayerIds.length > input.ruleset.maximumRetentionsPerFranchise) throw new Error("retained player count exceeds maximumRetentionsPerFranchise");
    for (const playerId of retainedPlayerIds) {
      if (!franchise.initialSquadPlayerIds.includes(playerId)) throw new Error("retained player must be included in the initial squad: " + playerId);
      if (players[playerId]?.registrationStatus !== "RETAINED") throw new Error("retained player must have RETAINED registration status");
    }
    const retentionPrices = franchise.retentionPricesByPlayerId ?? {};
    const retentionPriceIds = Object.keys(retentionPrices);
    if (retentionPriceIds.length !== retainedPlayerIds.length || retainedPlayerIds.some((playerId) => !Object.hasOwn(retentionPrices, playerId))) {
      throw new Error("each retained player must have exactly one retention price");
    }
    let retentionSpendLakhs = 0;
    for (const playerId of retainedPlayerIds) {
      const price = retentionPrices[playerId]!;
      validateAuctionPrice(price, "retention price", input.ruleset.allowSimulationAssumptions);
      retentionSpendLakhs += price.amountLakhs;
      if (!Number.isSafeInteger(retentionSpendLakhs)) throw new Error("retention spend exceeds safe integer range");
    }
    const preAuctionCommitmentsLakhs = franchise.preAuctionCommitmentsLakhs ?? 0;
    if (!isSafeIntegerAtLeast(preAuctionCommitmentsLakhs, 0)) throw new Error("preAuctionCommitmentsLakhs must be a non-negative safe integer");
    const explicitPurseAccounting = franchise.preAuctionCommitmentsLakhs !== undefined ||
      franchise.retainedPlayerIds !== undefined || franchise.retentionPricesByPlayerId !== undefined;
    if (explicitPurseAccounting &&
        retentionSpendLakhs + preAuctionCommitmentsLakhs + franchise.remainingPurseLakhs !== input.ruleset.pursePerFranchiseLakhs) {
      throw new Error("retention spend, pre-auction commitments and remaining purse must reconcile to the configured franchise purse");
    }
    const matchingRights = franchise.matchingRightsPlayerIds ?? [];
    if (matchingRights.length > 0 && input.ruleset.matchingRightsEnabled !== true) throw new Error("matching rights require matchingRightsEnabled=true");
    if (new Set(matchingRights).size !== matchingRights.length) throw new Error("franchise matching rights contain duplicate players");
    for (const playerId of matchingRights) {
      const player = players[playerId];
      if (!player) throw new Error("matching right references an unknown player: " + playerId);
      if (player.registrationStatus !== "REGISTERED" || player.nationality === "UNKNOWN") throw new Error("matching right player must be registered with known nationality");
      if (assignedPlayers.has(playerId)) throw new Error("a player cannot be retained and have a matching right");
      if (matchingRightOwners.has(playerId)) throw new Error("a player can have only one matching-right owner");
      matchingRightOwners.set(playerId, franchise.id);
    }
    franchises[franchise.id] = {
      id: franchise.id,
      displayName: franchise.displayName,
      remainingPurseLakhs: franchise.remainingPurseLakhs,
      squadPlayerIds: [...franchise.initialSquadPlayerIds],
      matchingRightsPlayerIds: [...matchingRights],
      retainedPlayerIds: [...retainedPlayerIds],
      retentionSpendLakhs,
      preAuctionCommitmentsLakhs,
    };
  }
  if (Object.keys(franchises).length < 2) throw new Error("an auction requires at least two franchises");

  return {
    auctionId: input.auctionId,
    seed: input.seed,
    ruleset: { ...input.ruleset, evidence: { ...input.ruleset.evidence } },
    version: 0,
    phase: "READY",
    players,
    franchises,
    soldTo: Object.create(null) as Record<string, string>,
    currentLot: null,
    lotResults: [],
    events: [],
    commandLog: [],
  };
}

function reject(state: AuctionState, code: AuctionRejectionCode, message: string): AuctionCommandResult {
  return { accepted: false, state, code, message };
}

function accept(
  state: AuctionState,
  command: AuctionCommand,
  changes: Partial<Pick<AuctionState, "phase" | "franchises" | "soldTo" | "currentLot" | "lotResults">>,
  detail: string,
): AuctionCommandResult {
  const version = state.version + 1;
  const event: AuctionEvent = {
    sequence: state.events.length + 1,
    version,
    type: command.type,
    command: { ...command },
    detail,
  };
  const next: AuctionState = {
    ...state,
    ...changes,
    version,
    events: [...state.events, event],
    commandLog: [...state.commandLog, { ...command }],
  };
  return { accepted: true, state: next, event };
}

function franchiseCanAcquire(state: AuctionState, franchise: AuctionFranchiseState, player: AuctionPlayer, amountLakhs: number): AuctionRejectionCode | null {
  if (franchise.remainingPurseLakhs < amountLakhs) return "INSUFFICIENT_PURSE";
  if (franchise.squadPlayerIds.length >= state.ruleset.maximumSquadSize) return "SQUAD_LIMIT";
  if (player.nationality === "OVERSEAS") {
    const overseasCount = franchise.squadPlayerIds.reduce((count, playerId) =>
      count + (state.players[playerId]?.nationality === "OVERSEAS" ? 1 : 0), 0);
    if (overseasCount >= state.ruleset.maximumOverseasSquadSize) return "OVERSEAS_LIMIT";
  }
  return null;
}


/** Returns the only legal next bid for the current lot, or null when no lot is open. */
export function getRequiredBidAmount(state: AuctionState): number | null {
  if (state.phase !== "LOT_OPEN" || !state.currentLot) return null;
  if (state.currentLot.currentBidLakhs === null) return state.currentLot.openingPriceLakhs;
  const currentBid = state.currentLot.currentBidLakhs;
  const band = state.ruleset.bidIncrementBands?.find((item) => item.upToLakhs === null || currentBid < item.upToLakhs);
  return currentBid + (band?.incrementLakhs ?? state.ruleset.bidIncrementLakhs);
}

function finalizeSoldLot(
  state: AuctionState,
  command: AuctionCommand,
  winnerFranchiseId: string,
  detail: string,
): AuctionCommandResult {
  const lot = state.currentLot!;
  const player = state.players[lot.playerId]!;
  const updatedFranchises: Record<string, AuctionFranchiseState> = Object.create(null) as Record<string, AuctionFranchiseState>;
  for (const franchise of Object.values(state.franchises)) {
    updatedFranchises[franchise.id] = {
      ...franchise,
      matchingRightsPlayerIds: franchise.matchingRightsPlayerIds.filter((playerId) => playerId !== player.id),
    };
  }
  const cleanWinner = updatedFranchises[winnerFranchiseId]!;
  updatedFranchises[winnerFranchiseId] = {
    ...cleanWinner,
    remainingPurseLakhs: cleanWinner.remainingPurseLakhs - lot.currentBidLakhs!,
    squadPlayerIds: [...cleanWinner.squadPlayerIds, player.id],
  };
  const result: AuctionLotResult = {
    playerId: player.id, status: "SOLD", winnerFranchiseId, soldPriceLakhs: lot.currentBidLakhs,
    attemptNumber: lot.attemptNumber,
  };
  return accept(state, command, {
    phase: "READY", currentLot: null,
    franchises: updatedFranchises,
    soldTo: { ...state.soldTo, [player.id]: winnerFranchiseId },
    lotResults: [...state.lotResults, result],
  }, detail);
}

export function applyAuctionCommand(state: AuctionState, command: AuctionCommand): AuctionCommandResult {
  if (!isSafeIntegerAtLeast(command.expectedVersion, 0)) {
    return reject(state, "INVALID_COMMAND", "expectedVersion must be a non-negative safe integer");
  }
  if (command.expectedVersion !== state.version) {
    return reject(state, "STALE_VERSION", "command was created against a stale auction version");
  }
  if (state.phase === "COMPLETED") return reject(state, "INVALID_PHASE", "auction is already completed");

  switch (command.type) {
    case "NOMINATE": {
      if (state.phase !== "READY") return reject(state, "INVALID_PHASE", "a lot is already open");
      const player = state.players[command.playerId];
      if (!player) return reject(state, "UNKNOWN_PLAYER", "nominated player does not exist in this auction pool");
      if (player.registrationStatus !== "REGISTERED") {
        return reject(state, "PLAYER_NOT_REGISTERED", "only players with verified REGISTERED status can be nominated");
      }
      if (player.nationality === "UNKNOWN") {
        return reject(state, "UNKNOWN_NATIONALITY", "player nationality must be known before overseas eligibility can be enforced");
      }
      if (state.soldTo[player.id]) return reject(state, "PLAYER_ALREADY_SOLD", "player has already been sold in this auction");
      const previousLots = state.lotResults.filter((result) => result.playerId === player.id);
      if (previousLots.length > 0) {
        const previous = previousLots[previousLots.length - 1]!;
        const canReenter = command.accelerated === true && state.ruleset.allowAcceleratedLots === true && (previous.status === "UNSOLD" || previous.status === "WITHDRAWN");
        if (!canReenter) return reject(state, "PLAYER_ALREADY_NOMINATED", "player has already had a lot; accelerated re-entry is not permitted by this ruleset");
      }
      if (Object.values(state.franchises).some((franchise) => franchise.squadPlayerIds.includes(player.id))) {
        return reject(state, "PLAYER_ALREADY_OWNED", "player is already present in a franchise squad");
      }
      if (player.basePrice.basis === "SIMULATED" && !state.ruleset.allowSimulationAssumptions) {
        return reject(state, "INVALID_COMMAND", "simulated base price is not allowed by this ruleset");
      }
      const feasible = Object.values(state.franchises).some((franchise) =>
        franchiseCanAcquire(state, franchise, player, player.basePrice.amountLakhs) === null);
      if (!feasible) return reject(state, "NO_ELIGIBLE_BUYER", "no franchise can legally afford this player's reserve price");
      const currentLot: OpenLot = {
        playerId: player.id,
        openingPriceLakhs: player.basePrice.amountLakhs,
        currentBidLakhs: null,
        currentBidderId: null,
        bidCount: 0,
        attemptNumber: previousLots.length + 1,
        pendingMatchingRightFranchiseId: null,
      };
      return accept(state, command, { phase: "LOT_OPEN", currentLot }, "Player nominated; bidding opened at reserve price");
    }
    case "BID": {
      if (state.phase !== "LOT_OPEN" || !state.currentLot) return reject(state, "INVALID_PHASE", "there is no open lot to bid on");
      const franchise = state.franchises[command.franchiseId];
      if (!franchise) return reject(state, "UNKNOWN_FRANCHISE", "bidding franchise does not exist");
      if (!isSafeIntegerAtLeast(command.amountLakhs, 1)) return reject(state, "INVALID_BID_AMOUNT", "bid amount must be a positive safe integer");
      if (state.currentLot.currentBidderId === franchise.id) {
        return reject(state, "ALREADY_HIGHEST_BIDDER", "a franchise cannot bid against its own standing bid");
      }
      const player = state.players[state.currentLot.playerId]!;
      const requiredAmount = getRequiredBidAmount(state)!;
      if (command.amountLakhs !== requiredAmount) {
        return reject(state, "BID_INCREMENT", "bid must equal the configured next increment of " + requiredAmount + " lakh");
      }
      const constraint = franchiseCanAcquire(state, franchise, player, command.amountLakhs);
      if (constraint) {
        const messages: Record<AuctionRejectionCode, string> = {
          INVALID_COMMAND: "invalid command", STALE_VERSION: "stale version", INVALID_PHASE: "invalid phase",
          UNKNOWN_PLAYER: "unknown player", PLAYER_NOT_REGISTERED: "player is not registered",
          UNKNOWN_NATIONALITY: "nationality is unknown", PLAYER_ALREADY_SOLD: "player already sold",
          PLAYER_ALREADY_OWNED: "player already owned", PLAYER_ALREADY_NOMINATED: "player already nominated",
          NO_ELIGIBLE_BUYER: "no eligible buyer",
          UNKNOWN_FRANCHISE: "unknown franchise", INVALID_BID_AMOUNT: "invalid bid amount",
          BID_INCREMENT: "bid increment is invalid", ALREADY_HIGHEST_BIDDER: "already highest bidder",
          INSUFFICIENT_PURSE: "franchise purse is insufficient", SQUAD_LIMIT: "squad maximum reached",
          OVERSEAS_LIMIT: "overseas squad maximum reached", MINIMUM_SQUAD_NOT_MET: "minimum squad size not met",
          LOT_WITHDRAWAL_DISABLED: "lot withdrawal is disabled by this ruleset",
          MATCHING_RIGHT_NOT_AVAILABLE: "matching right is not available",
        };
        return reject(state, constraint, messages[constraint]);
      }
      const currentLot: OpenLot = {
        ...state.currentLot,
        currentBidLakhs: command.amountLakhs,
        currentBidderId: franchise.id,
        bidCount: state.currentLot.bidCount + 1,
      };
      return accept(state, command, { currentLot }, "Bid accepted");
    }
    case "PASS": {
      if (state.phase !== "LOT_OPEN" || !state.currentLot) return reject(state, "INVALID_PHASE", "there is no open lot to pass on");
      if (!state.franchises[command.franchiseId]) return reject(state, "UNKNOWN_FRANCHISE", "passing franchise does not exist");
      return accept(state, command, {}, "Franchise passed this bidding turn; the lot remains open for rival bids");
    }
    case "CLOSE_LOT": {
      if (state.phase !== "LOT_OPEN" || !state.currentLot) return reject(state, "INVALID_PHASE", "there is no open lot to close");
      const lot = state.currentLot;
      if (lot.currentBidderId === null || lot.currentBidLakhs === null) {
        const result: AuctionLotResult = {
          playerId: lot.playerId, status: "UNSOLD", winnerFranchiseId: null, soldPriceLakhs: null, attemptNumber: lot.attemptNumber,
        };
        return accept(state, command, {
          phase: "READY", currentLot: null, lotResults: [...state.lotResults, result],
        }, "Lot closed unsold; no valid bids were received");
      }
      const winner = state.franchises[lot.currentBidderId]!;
      const player = state.players[lot.playerId]!;
      const constraint = franchiseCanAcquire(state, winner, player, lot.currentBidLakhs);
      if (constraint) return reject(state, constraint, "winning franchise no longer satisfies purchase constraints");
      const matchingRightHolder = Object.values(state.franchises).find((franchise) =>
        franchise.id !== winner.id &&
        franchise.matchingRightsPlayerIds.includes(player.id) &&
        franchiseCanAcquire(state, franchise, player, lot.currentBidLakhs!) === null);
      if (matchingRightHolder && state.ruleset.matchingRightsEnabled === true) {
        const pendingLot: OpenLot = { ...lot, pendingMatchingRightFranchiseId: matchingRightHolder.id };
        return accept(state, command, { phase: "RTM_PENDING", currentLot: pendingLot },
          "Lot closed; matching right offered to " + matchingRightHolder.displayName);
      }
      return finalizeSoldLot(state, command, winner.id, "Lot sold; squad assignment and purse debit committed atomically");
    }
    case "WITHDRAW_LOT": {
      if (state.phase !== "LOT_OPEN" || !state.currentLot) return reject(state, "INVALID_PHASE", "there is no open lot to withdraw");
      if (state.ruleset.allowLotWithdrawals !== true) return reject(state, "LOT_WITHDRAWAL_DISABLED", "lot withdrawal is disabled by this ruleset");
      const result: AuctionLotResult = {
        playerId: state.currentLot.playerId, status: "WITHDRAWN", winnerFranchiseId: null,
        soldPriceLakhs: null, attemptNumber: state.currentLot.attemptNumber,
      };
      return accept(state, command, { phase: "READY", currentLot: null, lotResults: [...state.lotResults, result] }, "Auctioneer withdrew the lot; no franchise was charged");
    }
    case "EXERCISE_RTM": {
      if (state.phase !== "RTM_PENDING" || !state.currentLot || !state.currentLot.pendingMatchingRightFranchiseId) return reject(state, "INVALID_PHASE", "there is no pending matching-right decision");
      if (command.franchiseId !== state.currentLot.pendingMatchingRightFranchiseId) return reject(state, "MATCHING_RIGHT_NOT_AVAILABLE", "this franchise does not hold the pending matching right");
      const holder = state.franchises[command.franchiseId];
      const player = state.players[state.currentLot.playerId]!;
      if (!holder || !holder.matchingRightsPlayerIds.includes(player.id)) return reject(state, "MATCHING_RIGHT_NOT_AVAILABLE", "matching right is no longer available");
      const constraint = franchiseCanAcquire(state, holder, player, state.currentLot.currentBidLakhs!);
      if (constraint) return reject(state, constraint, "matching-right holder no longer satisfies purchase constraints");
      return finalizeSoldLot(state, command, holder.id, "Matching right exercised; player assigned at the standing winning bid");
    }
    case "DECLINE_RTM": {
      if (state.phase !== "RTM_PENDING" || !state.currentLot || !state.currentLot.pendingMatchingRightFranchiseId) return reject(state, "INVALID_PHASE", "there is no pending matching-right decision");
      if (command.franchiseId !== state.currentLot.pendingMatchingRightFranchiseId) return reject(state, "MATCHING_RIGHT_NOT_AVAILABLE", "this franchise does not hold the pending matching right");
      if (!state.currentLot.currentBidderId) return reject(state, "INVALID_COMMAND", "a matching right cannot be declined without a standing bidder");
      return finalizeSoldLot(state, command, state.currentLot.currentBidderId, "Matching right declined; standing high bidder wins the lot");
    }
    case "COMPLETE_AUCTION": {
      if (state.phase !== "READY" || state.currentLot) return reject(state, "INVALID_PHASE", "close the current lot before completing the auction");
      const shortSquads = Object.values(state.franchises)
        .filter((franchise) => franchise.squadPlayerIds.length < state.ruleset.minimumSquadSize);
      if (shortSquads.length > 0) {
        return reject(state, "MINIMUM_SQUAD_NOT_MET", "minimum squad size not met by: " + shortSquads.map((item) => item.id).join(", "));
      }
      return accept(state, command, { phase: "COMPLETED" }, "Auction completed; all franchise squad constraints satisfied");
    }
  }
}

export function replayAuction(input: CreateAuctionInput, commands: readonly AuctionCommand[]): AuctionState {
  let state = createAuctionState(input);
  for (const command of commands) {
    const result = applyAuctionCommand(state, command);
    if (!result.accepted) {
      throw new Error("auction replay rejected command " + command.type + ": " + result.code + " — " + result.message);
    }
    state = result.state;
  }
  return state;
}
