import { deriveSeed, createRandomSource } from "./random";
import type { PlayerRole } from "./auction";
import { isValidFranchiseCultureProfile, scoreFranchiseCultureFit, validateFranchiseCultureProfile, type FranchiseCultureProfile } from "./franchise-culture";
import { validateLeadershipStructure, type LeadershipStructure } from "./leadership-authority";
import { validateStaffMarketState, type StaffMarketState } from "./staff-management";
import { validateTeamDynamicsState, type TeamDynamicsState } from "./team-dynamics";
import { validatePlayerDevelopmentState, type PlayerDevelopmentState } from "./player-development";
import type { SeasonVenueContext } from "./venue-context";

export type NegotiationPhase = "OPEN" | "CLOSED";
export type OfferStatus =
  | "PENDING"
  | "COUNTERED"
  | "ACCEPTED"
  | "REJECTED"
  | "WITHDRAWN"
  | "EXPIRED"
  | "SIGNED_ELSEWHERE";

export interface PreAuctionRules {
  /** Custom per-career cap. Zero is valid; no fixed five-player assumption. */
  readonly maxSigningsPerFranchise: number;
  readonly maxContractYears: number;
  readonly minimumOfferLakhs: number;
  readonly maximumOfferLakhs: number;
  readonly offerLifetimeRounds: number;
  readonly maximumCounterRounds: number;
  readonly allowCustomPlayer: boolean;
  readonly customPlayerAttributeBudget: number;
  readonly maximumPlayerAttribute: number;
}

export interface FranchiseMarketProfile {
  readonly id: string;
  readonly displayName: string;
  readonly purseLakhs: number;
  readonly rosterLimit: number;
  readonly signedPlayerIds: readonly string[];
  readonly prestigeBps: number;
  readonly roleOpportunityBps: Readonly<Partial<Record<PlayerRole, number>>>;
  readonly cultureFitBpsByPlayerId?: Readonly<Record<string, number>>;
  /** Simulated strategy identity; not a claim about a real franchise private policy. */
  readonly cultureProfile?: FranchiseCultureProfile;
  /** Fictional role placeholders and governance rules; no real staff identities are inferred. */
  readonly leadershipStructure?: LeadershipStructure;
  /** Fictional staff candidates, contracts and a separate simulated staff budget. */
  readonly staffMarket?: StaffMarketState;
  /** Explainable, simulated team morale and relationship state. */
  readonly teamDynamics?: TeamDynamicsState;
  /** Simulated player skill, potential, fatigue and training history. */
  readonly development?: PlayerDevelopmentState;
}

export interface PlayerSeasonStats {
  readonly season: number;
  readonly matches: number;
  readonly batting: { readonly innings: number; readonly runs: number; readonly balls: number; readonly fours: number; readonly sixes: number; readonly average: number | null; readonly strikeRate: number | null; readonly highestScore?: number; readonly fifties: number; readonly hundreds: number };
  readonly bowling: { readonly innings?: number; readonly balls: number; readonly overs: string; readonly runsConceded: number; readonly wickets: number; readonly economy: number | null; readonly average: number | null; readonly bestFigures: { readonly wickets: number; readonly runs: number } | null };
  readonly source: string;
}

export interface PlayerAgentProfile {
  readonly id: string;
  readonly displayName: string;
  readonly role: PlayerRole;
  readonly minimumSalaryLakhs: number;
  readonly expectedSalaryLakhs: number;
  readonly preferredContractYears: number;
  readonly salaryWeightBps: number;
  readonly opportunityWeightBps: number;
  readonly cultureWeightBps: number;
  readonly prestigeWeightBps: number;
  readonly acceptanceThresholdBps: number;
  readonly customCreated?: boolean;
  readonly age?: number;
  readonly attributes?: Readonly<Record<string, number>>;
  readonly seasonStats?: PlayerSeasonStats;
  readonly team?: string;
  readonly teams?: readonly string[];
  readonly seasonMatches?: number;
  readonly dataOrigin?: "REAL" | "FICTIONAL";
  readonly roleBasis?: "VERIFIED_SOURCE" | "STATISTICAL_ESTIMATE" | "USER_CREATED";
  readonly valuationBasis?: "SIMULATED_ESTIMATE";
}

export interface CustomPlayerDraft {
  readonly id: string;
  readonly displayName: string;
  readonly age: number;
  readonly role: PlayerRole;
  readonly attributes: Readonly<Record<string, number>>;
  readonly minimumSalaryLakhs: number;
  readonly expectedSalaryLakhs: number;
  readonly preferredContractYears: number;
  readonly salaryWeightBps: number;
  readonly opportunityWeightBps: number;
  readonly cultureWeightBps: number;
  readonly prestigeWeightBps: number;
  readonly acceptanceThresholdBps: number;
}

export interface OfferTerms {
  /** Purse commitment for the first/current season, in integer lakh units. */
  readonly salaryLakhs: number;
  readonly contractYears: number;
  readonly promisedRole: "CORE" | "ROTATION" | "DEVELOPMENT";
}

export interface NegotiationOffer {
  readonly id: string;
  readonly playerId: string;
  readonly franchiseId: string;
  readonly terms: OfferTerms;
  readonly status: OfferStatus;
  readonly createdRound: number;
  readonly expiresAtRound: number;
  readonly counterRounds: number;
  readonly counterTerms?: OfferTerms;
}

export interface SigningEvent {
  readonly sequence: number;
  readonly round: number;
  readonly type:
    | "WINDOW_OPENED"
    | "CUSTOM_PLAYER_CREATED"
    | "OFFER_SUBMITTED"
    | "PLAYER_COUNTERED"
    | "PLAYER_ACCEPTED"
    | "PLAYER_REJECTED"
    | "OFFER_WITHDRAWN"
    | "OFFER_EXPIRED"
    | "PLAYER_SIGNED_ELSEWHERE"
    | "WINDOW_CLOSED";
  readonly playerId?: string;
  readonly franchiseId?: string;
  readonly offerId?: string;
  readonly detail: string;
}

export interface PreAuctionState {
  readonly seed: number;
  readonly round: number;
  readonly phase: NegotiationPhase;
  readonly rules: PreAuctionRules;
  readonly franchises: Readonly<Record<string, FranchiseMarketProfile>>;
  readonly players: Readonly<Record<string, PlayerAgentProfile>>;
  readonly offers: Readonly<Record<string, NegotiationOffer>>;
  readonly customPlayerCreated: boolean;
  readonly events: readonly SigningEvent[];
  /** Optional season-specific venue and seeded pitch context; absent on older saves/seasons without a verified registry. */
  readonly venueContext?: SeasonVenueContext;
}

export interface SubmitOfferInput {
  readonly id: string;
  readonly playerId: string;
  readonly franchiseId: string;
  readonly terms: OfferTerms;
}

function assertInteger(value: number, field: string, minimum = 0): void {
  if (!Number.isSafeInteger(value) || value < minimum) {
    throw new Error(`${field} must be a safe integer greater than or equal to ${minimum}`);
  }
}

function assertBps(value: number, field: string): void {
  if (!Number.isSafeInteger(value) || value < 0 || value > 10_000) {
    throw new Error(`${field} must be between 0 and 10000`);
  }
}

function appendEvent(
  state: PreAuctionState,
  event: Omit<SigningEvent, "sequence" | "round">,
): readonly SigningEvent[] {
  return [...state.events, { ...event, sequence: state.events.length + 1, round: state.round }];
}

function activeOffer(offer: NegotiationOffer): boolean {
  return offer.status === "PENDING" || offer.status === "COUNTERED";
}

function acceptedSigningCount(state: PreAuctionState, franchiseId: string): number {
  return Object.values(state.offers).filter(
    (offer) => offer.franchiseId === franchiseId && offer.status === "ACCEPTED",
  ).length;
}

function acceptedPurse(state: PreAuctionState, franchiseId: string): number {
  return Object.values(state.offers)
    .filter((offer) => offer.franchiseId === franchiseId && offer.status === "ACCEPTED")
    .reduce((sum, offer) => sum + offer.terms.salaryLakhs, 0);
}

function isKnownRole(role: string): role is PlayerRole {
  return role === "BATTER" || role === "BOWLER" || role === "ALL_ROUNDER" || role === "WICKET_KEEPER" || role === "UNCLASSIFIED";
}

function playerIsAlreadySigned(state: PreAuctionState, playerId: string): boolean {
  return Object.values(state.franchises).some((franchise) => franchise.signedPlayerIds.includes(playerId));
}

function activeTargetCount(state: PreAuctionState, franchiseId: string): number {
  const targets = new Set(
    Object.values(state.offers)
      .filter((offer) => offer.franchiseId === franchiseId && activeOffer(offer))
      .map((offer) => offer.playerId),
  );
  return targets.size;
}

function reservedPurse(state: PreAuctionState, franchiseId: string): number {
  return Object.values(state.offers)
    .filter((offer) => offer.franchiseId === franchiseId && activeOffer(offer))
    .reduce((sum, offer) => sum + Math.max(offer.terms.salaryLakhs, offer.counterTerms?.salaryLakhs ?? 0), 0);
}

function availablePurse(state: PreAuctionState, franchiseId: string): number {
  const franchise = Object.hasOwn(state.franchises, franchiseId) ? state.franchises[franchiseId] : undefined;
  if (!franchise) throw new Error("Unknown franchise");
  return franchise.purseLakhs - acceptedPurse(state, franchiseId) - reservedPurse(state, franchiseId);
}

function validateRules(rules: PreAuctionRules): void {
  assertInteger(rules.maxSigningsPerFranchise, "maxSigningsPerFranchise");
  assertInteger(rules.maxContractYears, "maxContractYears", 1);
  assertInteger(rules.minimumOfferLakhs, "minimumOfferLakhs");
  assertInteger(rules.maximumOfferLakhs, "maximumOfferLakhs", 1);
  assertInteger(rules.offerLifetimeRounds, "offerLifetimeRounds", 1);
  assertInteger(rules.maximumCounterRounds, "maximumCounterRounds");
  assertInteger(rules.customPlayerAttributeBudget, "customPlayerAttributeBudget");
  assertInteger(rules.maximumPlayerAttribute, "maximumPlayerAttribute", 1);
  if (rules.minimumOfferLakhs > rules.maximumOfferLakhs) throw new Error("Offer range is invalid");
  if (typeof rules.allowCustomPlayer !== "boolean") throw new Error("allowCustomPlayer must be a boolean");
}

export function createPreAuctionState(input: {
  readonly seed: number;
  readonly rules: PreAuctionRules;
  readonly franchises: readonly FranchiseMarketProfile[];
  readonly players: readonly PlayerAgentProfile[];
}): PreAuctionState {
  assertInteger(input.seed, "seed");
  if (input.seed > 0xffff_ffff) throw new Error("seed must fit the unsigned 32-bit generator range");
  validateRules(input.rules);
  const franchises = Object.create(null) as Record<string, FranchiseMarketProfile>;
  const players = Object.create(null) as Record<string, PlayerAgentProfile>;
  for (const franchise of input.franchises) {
    if (!franchise.id.trim() || Object.hasOwn(franchises, franchise.id)) throw new Error("Franchise ids must be unique and non-empty");
    if (!franchise.displayName.trim()) throw new Error("Franchise display name is required");
    assertInteger(franchise.purseLakhs, "purseLakhs");
    assertInteger(franchise.rosterLimit, "rosterLimit");
    assertBps(franchise.prestigeBps, "prestigeBps");
    for (const value of Object.values(franchise.roleOpportunityBps)) {
      if (value !== undefined) assertBps(value, "roleOpportunityBps");
    }
    if (franchise.cultureProfile) validateFranchiseCultureProfile(franchise.cultureProfile);
    if (franchise.leadershipStructure) validateLeadershipStructure(franchise.leadershipStructure);
    if (franchise.staffMarket) {
      validateStaffMarketState(franchise.staffMarket);
      if (franchise.staffMarket.franchiseId !== franchise.id) throw new Error("Staff market belongs to a different franchise");
    }
    if (franchise.teamDynamics) {
      validateTeamDynamicsState(franchise.teamDynamics);
      if (franchise.teamDynamics.franchiseId !== franchise.id) throw new Error("Team dynamics belong to a different franchise");
    }
    if (franchise.development) {
      validatePlayerDevelopmentState(franchise.development);
      if (franchise.development.franchiseId !== franchise.id) throw new Error("Player development belongs to a different franchise");
    }
    for (const value of Object.values(franchise.cultureFitBpsByPlayerId ?? {})) {
      assertBps(value, "cultureFitBps");
    }
    if (new Set(franchise.signedPlayerIds).size !== franchise.signedPlayerIds.length) {
      throw new Error("Initial franchise roster contains duplicate players");
    }
    if (franchise.signedPlayerIds.length > franchise.rosterLimit) throw new Error("Initial roster exceeds roster limit");
    franchises[franchise.id] = {
      ...franchise,
      signedPlayerIds: [...franchise.signedPlayerIds],
      roleOpportunityBps: { ...franchise.roleOpportunityBps },
      ...(franchise.cultureFitBpsByPlayerId
        ? { cultureFitBpsByPlayerId: { ...franchise.cultureFitBpsByPlayerId } }
        : {}),
      ...(franchise.cultureProfile
        ? { cultureProfile: { ...franchise.cultureProfile, roleFitBps: { ...franchise.cultureProfile.roleFitBps }, targetRoleCounts: { ...franchise.cultureProfile.targetRoleCounts } } }
        : {}),
      ...(franchise.leadershipStructure
        ? { leadershipStructure: { ...franchise.leadershipStructure, seats: franchise.leadershipStructure.seats.map((seat) => ({ ...seat })), authorityByDomain: {
          BUDGET: [...franchise.leadershipStructure.authorityByDomain.BUDGET],
          RECRUITMENT: [...franchise.leadershipStructure.authorityByDomain.RECRUITMENT],
          STAFFING: [...franchise.leadershipStructure.authorityByDomain.STAFFING],
          DEVELOPMENT: [...franchise.leadershipStructure.authorityByDomain.DEVELOPMENT],
          SELECTION: [...franchise.leadershipStructure.authorityByDomain.SELECTION],
          TACTICS: [...franchise.leadershipStructure.authorityByDomain.TACTICS],
        } } }
        : {}),
      ...(franchise.staffMarket
        ? { staffMarket: {
          ...franchise.staffMarket,
          candidates: Object.fromEntries(Object.entries(franchise.staffMarket.candidates).map(([id, candidate]) => [id, { ...candidate }])),
          contracts: Object.fromEntries(Object.entries(franchise.staffMarket.contracts).map(([id, contract]) => [id, { ...contract }])),
          events: franchise.staffMarket.events.map((event) => ({ ...event })),
        } }
        : {}),
      ...(franchise.teamDynamics
        ? { teamDynamics: {
          ...franchise.teamDynamics,
          members: Object.fromEntries(Object.entries(franchise.teamDynamics.members).map(([id, member]) => [id, { ...member }])),
          relationships: Object.fromEntries(Object.entries(franchise.teamDynamics.relationships).map(([id, relationship]) => [id, { ...relationship }])),
          mediatedRelationshipIds: [...franchise.teamDynamics.mediatedRelationshipIds],
          events: franchise.teamDynamics.events.map((event) => ({ ...event, memberIds: [...event.memberIds] })),
        } }
        : {}),
      ...(franchise.development
        ? { development: {
          ...franchise.development,
          profiles: Object.fromEntries(Object.entries(franchise.development.profiles).map(([id, profile]) => [id, { ...profile, attributes: { ...profile.attributes }, potential: { ...profile.potential } }])),
          events: franchise.development.events.map((event) => ({ ...event })),
        } }
        : {}),
    };
  }
  for (const player of input.players) {
    if (!player.id.trim() || Object.hasOwn(players, player.id)) throw new Error("Player ids must be unique and non-empty");
    if (!player.displayName.trim()) throw new Error("Player display name is required");
    if (!isKnownRole(player.role)) throw new Error("Player role is invalid");
    assertInteger(player.minimumSalaryLakhs, "minimumSalaryLakhs");
    assertInteger(player.expectedSalaryLakhs, "expectedSalaryLakhs", 1);
    if (player.minimumSalaryLakhs > input.rules.maximumOfferLakhs || player.expectedSalaryLakhs > input.rules.maximumOfferLakhs) {
      throw new Error("Player salary expectations exceed the configured offer ceiling");
    }
    assertInteger(player.preferredContractYears, "preferredContractYears", 1);
    if (player.preferredContractYears > input.rules.maxContractYears) {
      throw new Error("Player preferred contract exceeds the ruleset limit");
    }
    if (player.minimumSalaryLakhs > player.expectedSalaryLakhs) {
      throw new Error("Player minimum salary cannot exceed expected salary");
    }
    assertBps(player.salaryWeightBps, "salaryWeightBps");
    assertBps(player.opportunityWeightBps, "opportunityWeightBps");
    assertBps(player.cultureWeightBps, "cultureWeightBps");
    assertBps(player.prestigeWeightBps, "prestigeWeightBps");
    assertBps(player.acceptanceThresholdBps, "acceptanceThresholdBps");
    if (player.salaryWeightBps + player.opportunityWeightBps + player.cultureWeightBps + player.prestigeWeightBps === 0) {
      throw new Error("Player agent must have at least one positive decision weight");
    }
    if (player.attributes) {
      const attributes = Object.values(player.attributes);
      if (attributes.length === 0 || attributes.some(
        (value) => !Number.isSafeInteger(value) || value < 0 || value > input.rules.maximumPlayerAttribute,
      )) {
        throw new Error("Player attributes are outside the allowed range");
      }
      if (attributes.reduce((sum, value) => sum + value, 0) > input.rules.customPlayerAttributeBudget) {
        throw new Error("Player attributes exceed the configured attribute budget");
      }
    }
    players[player.id] = {
      ...player,
      ...(player.attributes ? { attributes: { ...player.attributes } } : {}),
    };
  }
  const assignedPlayerIds = new Set<string>();
  for (const franchise of Object.values(franchises)) {
    for (const playerId of franchise.signedPlayerIds) {
      if (!players[playerId]) throw new Error(`Unknown player in initial roster: ${playerId}`);
      if (assignedPlayerIds.has(playerId)) throw new Error("A player cannot belong to multiple initial franchises");
      assignedPlayerIds.add(playerId);
    }
  }
  const customPlayers = Object.values(players).filter((player) => player.customCreated);
  if (customPlayers.length > 1) throw new Error("Career already contains more than one custom-created player");
  const state: PreAuctionState = {
    seed: input.seed,
    round: 0,
    phase: "OPEN",
    rules: { ...input.rules },
    franchises,
    players,
    offers: {},
    customPlayerCreated: customPlayers.length === 1,
    events: [],
  };
  return {
    ...state,
    events: appendEvent(state, { type: "WINDOW_OPENED", detail: "Pre-auction recruitment window opened" }),
  };
}

export function createCustomPlayer(
  state: PreAuctionState,
  draft: CustomPlayerDraft,
): PreAuctionState {
  if (state.phase !== "OPEN") throw new Error("Signing window is closed");
  if (!state.rules.allowCustomPlayer) throw new Error("Custom player creation is disabled by this ruleset");
  if (state.customPlayerCreated) throw new Error("Only one custom player may be created per career");
  if (!draft.id || Object.hasOwn(state.players, draft.id)) throw new Error("Player id must be unique and non-empty");
  if (!isKnownRole(draft.role)) throw new Error("Custom player role is invalid");
  if (!draft.displayName.trim()) throw new Error("Player name is required");
  assertInteger(draft.age, "age", 16);
  if (draft.age > 45) throw new Error("Player age is outside the supported range");
  const values = Object.values(draft.attributes);
  if (values.length === 0) throw new Error("At least one player attribute is required");
  for (const value of values) {
    if (!Number.isSafeInteger(value) || value < 0 || value > state.rules.maximumPlayerAttribute) {
      throw new Error("Custom player attribute is outside the allowed range");
    }
  }
  if (values.reduce((sum, value) => sum + value, 0) > state.rules.customPlayerAttributeBudget) {
    throw new Error("Custom player exceeds the attribute budget");
  }
  assertInteger(draft.minimumSalaryLakhs, "minimumSalaryLakhs");
  assertInteger(draft.expectedSalaryLakhs, "expectedSalaryLakhs", 1);
  if (draft.minimumSalaryLakhs > state.rules.maximumOfferLakhs || draft.expectedSalaryLakhs > state.rules.maximumOfferLakhs) {
    throw new Error("Custom player salary expectations exceed the configured offer ceiling");
  }
  if (draft.minimumSalaryLakhs > draft.expectedSalaryLakhs) {
    throw new Error("Custom player minimum salary cannot exceed expected salary");
  }
  assertInteger(draft.preferredContractYears, "preferredContractYears", 1);
  if (draft.preferredContractYears > state.rules.maxContractYears) throw new Error("Custom player preferred contract exceeds the ruleset limit");
  assertBps(draft.salaryWeightBps, "salaryWeightBps");
  assertBps(draft.opportunityWeightBps, "opportunityWeightBps");
  assertBps(draft.cultureWeightBps, "cultureWeightBps");
  assertBps(draft.prestigeWeightBps, "prestigeWeightBps");
  assertBps(draft.acceptanceThresholdBps, "acceptanceThresholdBps");
  const player: PlayerAgentProfile = {
    id: draft.id,
    displayName: draft.displayName.trim(),
    role: draft.role,
    minimumSalaryLakhs: draft.minimumSalaryLakhs,
    expectedSalaryLakhs: draft.expectedSalaryLakhs,
    preferredContractYears: draft.preferredContractYears,
    salaryWeightBps: draft.salaryWeightBps,
    opportunityWeightBps: draft.opportunityWeightBps,
    cultureWeightBps: draft.cultureWeightBps,
    prestigeWeightBps: draft.prestigeWeightBps,
    acceptanceThresholdBps: draft.acceptanceThresholdBps,
    age: draft.age,
    customCreated: true,
    attributes: { ...draft.attributes },
  };
  const next = { ...state, players: { ...state.players, [player.id]: player }, customPlayerCreated: true };
  return {
    ...next,
    events: appendEvent(state, {
      type: "CUSTOM_PLAYER_CREATED",
      playerId: player.id,
      detail: `Custom player ${player.displayName} entered the player market`,
    }),
  };
}

function validateTerms(state: PreAuctionState, terms: OfferTerms): void {
  assertInteger(terms.salaryLakhs, "salaryLakhs", 1);
  assertInteger(terms.contractYears, "contractYears", 1);
  if (terms.salaryLakhs < state.rules.minimumOfferLakhs || terms.salaryLakhs > state.rules.maximumOfferLakhs) {
    throw new Error("Offer salary is outside the configured ruleset range");
  }
  if (terms.contractYears > state.rules.maxContractYears) throw new Error("Contract duration exceeds the ruleset limit");
}

export function submitOffer(state: PreAuctionState, input: SubmitOfferInput): PreAuctionState {
  if (state.phase !== "OPEN") throw new Error("Signing window is closed");
  if (!input.id || Object.hasOwn(state.offers, input.id)) throw new Error("Offer id must be unique and non-empty");
  const player = Object.hasOwn(state.players, input.playerId) ? state.players[input.playerId] : undefined;
  const franchise = Object.hasOwn(state.franchises, input.franchiseId) ? state.franchises[input.franchiseId] : undefined;
  if (!player || !franchise) throw new Error("Offer must reference an existing player and franchise");
  if (playerIsAlreadySigned(state, player.id)) throw new Error("Player is already signed by a franchise");
  if (Object.values(state.offers).some((offer) => offer.playerId === player.id && offer.franchiseId === franchise.id && activeOffer(offer))) {
    throw new Error("This franchise already has an active offer for this player");
  }
  validateTerms(state, input.terms);
  const hasActiveTarget = Object.values(state.offers).some(
    (offer) => offer.franchiseId === franchise.id && offer.playerId === player.id && activeOffer(offer),
  );
  const projectedTargets = activeTargetCount(state, franchise.id) + (hasActiveTarget ? 0 : 1);
  if (acceptedSigningCount(state, franchise.id) + projectedTargets > state.rules.maxSigningsPerFranchise) {
    throw new Error("Franchise has reached its configured pre-auction signing cap");
  }
  if (input.terms.salaryLakhs > availablePurse(state, franchise.id)) {
    throw new Error("Offer exceeds available purse after existing commitments and reservations");
  }
  const expiresAtRound = state.round + state.rules.offerLifetimeRounds;
  assertInteger(expiresAtRound, "expiresAtRound");
  const offer: NegotiationOffer = {
    id: input.id,
    playerId: player.id,
    franchiseId: franchise.id,
    terms: { ...input.terms },
    status: "PENDING",
    createdRound: state.round,
    expiresAtRound,
    counterRounds: 0,
  };
  const next = { ...state, offers: { ...state.offers, [offer.id]: offer } };
  return {
    ...next,
    events: appendEvent(state, {
      type: "OFFER_SUBMITTED",
      playerId: player.id,
      franchiseId: franchise.id,
      offerId: offer.id,
      detail: `${franchise.displayName} offered ${offer.terms.salaryLakhs} lakh for ${player.displayName}`,
    }),
  };
}

function clampBps(value: number): number {
  return Math.max(0, Math.min(10_000, Math.round(value)));
}

function scoreOffer(state: PreAuctionState, offer: NegotiationOffer): number {
  const player = Object.hasOwn(state.players, offer.playerId) ? state.players[offer.playerId] : undefined;
  const franchise = Object.hasOwn(state.franchises, offer.franchiseId) ? state.franchises[offer.franchiseId] : undefined;
  if (!player || !franchise) throw new Error("Offer references an unknown player or franchise");
  const salary = clampBps((offer.terms.salaryLakhs / player.expectedSalaryLakhs) * 10_000);
  const opportunity = franchise.roleOpportunityBps[player.role] ?? 5_000;
  const culture = franchise.cultureFitBpsByPlayerId?.[player.id] ??
    (franchise.cultureProfile ? scoreFranchiseCultureFit(franchise.cultureProfile, player).scoreBps : 5_000);
  const prestige = franchise.prestigeBps;
  const weights = [
    player.salaryWeightBps,
    player.opportunityWeightBps,
    player.cultureWeightBps,
    player.prestigeWeightBps,
  ];
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  if (totalWeight === 0) return 0;
  const weighted =
    salary * weights[0]! +
    opportunity * weights[1]! +
    culture * weights[2]! +
    prestige * weights[3]!;
  const contractFit = offer.terms.contractYears >= player.preferredContractYears ? 10_000 : 7_500;
  return clampBps((weighted / totalWeight) * (0.9 + contractFit / 100_000));
}

export interface PlayerMarketDecision {
  readonly selectedOfferId: string | null;
  readonly outcome: "ACCEPTED" | "COUNTERED" | "REJECTED" | "NO_OFFERS";
  readonly scoreBps?: number;
}

export function resolvePlayerMarket(
  state: PreAuctionState,
  playerId: string,
): { readonly state: PreAuctionState; readonly decision: PlayerMarketDecision } {
  if (state.phase !== "OPEN") throw new Error("Signing window is closed");
  const player = Object.hasOwn(state.players, playerId) ? state.players[playerId] : undefined;
  if (!player) throw new Error("Unknown player");
  const candidates = Object.values(state.offers)
    .filter((offer) => offer.playerId === playerId && offer.status === "PENDING" && offer.expiresAtRound > state.round)
    .map((offer) => {
      const random = createRandomSource(deriveSeed(state.seed, "player-choice", playerId, offer.id));
      return { offer, score: scoreOffer(state, offer), tieBreak: random.next() };
    })
    .sort((a, b) => b.score - a.score || a.tieBreak - b.tieBreak || a.offer.id.localeCompare(b.offer.id));
  const selected = candidates[0];
  if (!selected) return { state, decision: { selectedOfferId: null, outcome: "NO_OFFERS" } };

  const { offer, score } = selected;
  if (offer.terms.salaryLakhs < player.minimumSalaryLakhs || score < player.acceptanceThresholdBps) {
    if (offer.counterRounds < state.rules.maximumCounterRounds) {
      const counterSalary = Math.min(
        state.rules.maximumOfferLakhs,
        Math.max(state.rules.minimumOfferLakhs, player.minimumSalaryLakhs, player.expectedSalaryLakhs),
      );
      const counterTerms: OfferTerms = {
        salaryLakhs: counterSalary,
        contractYears: Math.min(state.rules.maxContractYears, Math.max(offer.terms.contractYears, player.preferredContractYears)),
        promisedRole: offer.terms.promisedRole === "DEVELOPMENT" ? "ROTATION" : offer.terms.promisedRole,
      };
      const updated: NegotiationOffer = {
        ...offer,
        status: "COUNTERED",
        counterRounds: offer.counterRounds + 1,
        counterTerms,
      };
      const next = { ...state, offers: { ...state.offers, [offer.id]: updated } };
      return {
        state: {
          ...next,
          events: appendEvent(state, {
            type: "PLAYER_COUNTERED",
            playerId,
            franchiseId: offer.franchiseId,
            offerId: offer.id,
            detail: `${player.displayName} countered at ${counterSalary} lakh`,
          }),
        },
        decision: { selectedOfferId: offer.id, outcome: "COUNTERED", scoreBps: score },
      };
    }
    const rejected = { ...offer, status: "REJECTED" as const };
    const next = { ...state, offers: { ...state.offers, [offer.id]: rejected } };
    return {
      state: {
        ...next,
        events: appendEvent(state, {
          type: "PLAYER_REJECTED",
          playerId,
          franchiseId: offer.franchiseId,
          offerId: offer.id,
          detail: `${player.displayName} rejected the offer`,
        }),
      },
      decision: { selectedOfferId: offer.id, outcome: "REJECTED", scoreBps: score },
    };
  }

  const franchise = Object.hasOwn(state.franchises, offer.franchiseId) ? state.franchises[offer.franchiseId] : undefined;
  if (!franchise) throw new Error("Offer references an unknown franchise");
  const committed = Object.values(state.offers)
    .filter((candidate) => candidate.franchiseId === franchise.id && candidate.status === "ACCEPTED")
    .reduce((sum, candidate) => sum + candidate.terms.salaryLakhs, 0);
  const otherReservations = reservedPurse(state, franchise.id) - offer.terms.salaryLakhs;
  if (committed + otherReservations + offer.terms.salaryLakhs > franchise.purseLakhs) {
    throw new Error("Accepted offer exceeds available purse");
  }
  if (acceptedSigningCount(state, franchise.id) >= state.rules.maxSigningsPerFranchise) throw new Error("Franchise has reached its configured pre-auction signing cap");
  if (franchise.signedPlayerIds.length >= franchise.rosterLimit) throw new Error("Franchise roster is full");
  const accepted: NegotiationOffer = { ...offer, status: "ACCEPTED" };
  const offers: Record<string, NegotiationOffer> = { ...state.offers, [offer.id]: accepted };
  const updatedFranchises: Record<string, FranchiseMarketProfile> = {
    ...state.franchises,
    [franchise.id]: { ...franchise, signedPlayerIds: [...franchise.signedPlayerIds, playerId] },
  };
  for (const other of Object.values(state.offers)) {
    if (other.playerId === playerId && other.id !== offer.id && activeOffer(other)) {
      offers[other.id] = { ...other, status: "SIGNED_ELSEWHERE" };
    }
  }
  const next = { ...state, offers, franchises: updatedFranchises };
  return {
    state: {
      ...next,
      events: appendEvent(state, {
        type: "PLAYER_ACCEPTED",
        playerId,
        franchiseId: franchise.id,
        offerId: offer.id,
        detail: `${player.displayName} signed with ${franchise.displayName}`,
      }),
    },
    decision: { selectedOfferId: offer.id, outcome: "ACCEPTED", scoreBps: score },
  };
}

export function acceptPlayerCounter(state: PreAuctionState, offerId: string): PreAuctionState {
  if (state.phase !== "OPEN") throw new Error("Signing window is closed");
  const offer = Object.hasOwn(state.offers, offerId) ? state.offers[offerId] : undefined;
  if (!offer || offer.status !== "COUNTERED" || !offer.counterTerms) throw new Error("No active player counteroffer exists");
  if (offer.expiresAtRound <= state.round) throw new Error("Counteroffer has expired");
  validateTerms(state, offer.counterTerms);
  const franchise = Object.hasOwn(state.franchises, offer.franchiseId) ? state.franchises[offer.franchiseId] : undefined;
  if (!franchise) throw new Error("Offer references an unknown franchise");
  const counter = offer.counterTerms;
  const committed = Object.values(state.offers)
    .filter((candidate) => candidate.franchiseId === franchise.id && candidate.status === "ACCEPTED")
    .reduce((sum, candidate) => sum + candidate.terms.salaryLakhs, 0);
  const otherReservations = reservedPurse(state, franchise.id) - Math.max(offer.terms.salaryLakhs, counter.salaryLakhs);
  if (committed + otherReservations + counter.salaryLakhs > franchise.purseLakhs) {
    throw new Error("Counteroffer exceeds available purse");
  }
  if (acceptedSigningCount(state, franchise.id) >= state.rules.maxSigningsPerFranchise) throw new Error("Franchise has reached its configured pre-auction signing cap");
  if (franchise.signedPlayerIds.length >= franchise.rosterLimit) throw new Error("Franchise roster is full");
  const accepted: NegotiationOffer = { ...offer, terms: counter, status: "ACCEPTED" };
  const offers: Record<string, NegotiationOffer> = { ...state.offers, [offerId]: accepted };
  for (const other of Object.values(state.offers)) {
    if (other.playerId === offer.playerId && other.id !== offerId && activeOffer(other)) {
      offers[other.id] = { ...other, status: "SIGNED_ELSEWHERE" };
    }
  }
  const next = {
    ...state,
    offers,
    franchises: {
      ...state.franchises,
      [franchise.id]: { ...franchise, signedPlayerIds: [...franchise.signedPlayerIds, offer.playerId] },
    },
  };
  return {
    ...next,
    events: appendEvent(state, {
      type: "PLAYER_ACCEPTED",
      playerId: offer.playerId,
      franchiseId: franchise.id,
      offerId,
      detail: `Franchise accepted the counteroffer at ${counter.salaryLakhs} lakh`,
    }),
  };
}

export function withdrawOffer(state: PreAuctionState, offerId: string): PreAuctionState {
  if (state.phase !== "OPEN") throw new Error("Signing window is closed");
  const offer = Object.hasOwn(state.offers, offerId) ? state.offers[offerId] : undefined;
  if (!offer || !activeOffer(offer)) throw new Error("Offer is not active");
  const updated = { ...offer, status: "WITHDRAWN" as const };
  const next = { ...state, offers: { ...state.offers, [offerId]: updated } };
  return {
    ...next,
    events: appendEvent(state, {
      type: "OFFER_WITHDRAWN",
      playerId: offer.playerId,
      franchiseId: offer.franchiseId,
      offerId,
      detail: "Franchise withdrew its offer",
    }),
  };
}

export function advanceNegotiationRound(state: PreAuctionState): PreAuctionState {
  if (state.phase !== "OPEN") throw new Error("Signing window is closed");
  const nextRound = state.round + 1;
  assertInteger(nextRound, "round");
  const offers: Record<string, NegotiationOffer> = { ...state.offers };
  const expired: NegotiationOffer[] = [];
  for (const offer of Object.values(state.offers)) {
    if (activeOffer(offer) && offer.expiresAtRound <= nextRound) {
      offers[offer.id] = { ...offer, status: "EXPIRED" };
      expired.push(offer);
    }
  }
  const next: PreAuctionState = { ...state, round: nextRound, offers };
  return {
    ...next,
    events: expired.reduce(
      (events, offer) => [...events, {
        sequence: events.length + 1,
        round: nextRound,
        type: "OFFER_EXPIRED" as const,
        playerId: offer.playerId,
        franchiseId: offer.franchiseId,
        offerId: offer.id,
        detail: "Offer expired at the end of its negotiation window",
      }],
      state.events,
    ),
  };
}

export function closePreAuctionWindow(state: PreAuctionState): PreAuctionState {
  if (state.phase !== "OPEN") throw new Error("Signing window is already closed");
  const unresolved = Object.values(state.offers).some(activeOffer);
  if (unresolved) throw new Error("Resolve, withdraw or allow all active offers to expire before closing");
  const next = { ...state, phase: "CLOSED" as const };
  return {
    ...next,
    events: appendEvent(state, { type: "WINDOW_CLOSED", detail: "Pre-auction signing window closed" }),
  };
}

export function getFranchiseSigningSummary(
  state: PreAuctionState,
  franchiseId: string,
): { readonly signedCount: number; readonly rosterCount: number; readonly signingLimit: number; readonly committedPurseLakhs: number; readonly reservedPurseLakhs: number; readonly availablePurseLakhs: number } {
  const franchise = Object.hasOwn(state.franchises, franchiseId) ? state.franchises[franchiseId] : undefined;
  if (!franchise) throw new Error("Unknown franchise");
  const committedPurseLakhs = acceptedPurse(state, franchiseId);
  const reservedPurseLakhs = reservedPurse(state, franchiseId);
  return {
    signedCount: acceptedSigningCount(state, franchiseId),
    rosterCount: franchise.signedPlayerIds.length,
    signingLimit: state.rules.maxSigningsPerFranchise,
    committedPurseLakhs,
    reservedPurseLakhs,
    availablePurseLakhs: franchise.purseLakhs - committedPurseLakhs - reservedPurseLakhs,
  };
}
