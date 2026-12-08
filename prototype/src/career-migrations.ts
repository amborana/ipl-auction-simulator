import type { PreAuctionState } from "./pre-auction";
import { isValidFranchiseCultureProfile } from "./franchise-culture";
import { isValidLeadershipStructure } from "./leadership-authority";
import { isValidStaffMarketState } from "./staff-management";
import { isValidTeamDynamicsState } from "./team-dynamics";
import { isValidPlayerDevelopmentState } from "./player-development";
import { isValidSeasonVenueContext } from "./venue-context";

export const CURRENT_CAREER_SAVE_VERSION = 4;

export interface SeasonCareerSnapshot {
  readonly market: PreAuctionState;
  readonly userFranchiseId: string;
  readonly selectedPlayerId: string;
  readonly seasonYear: number;
  readonly franchiseMode: "REAL" | "CUSTOM";
  readonly replacedFranchiseId: string | null;
  readonly initialPurseLakhs?: number;
}

export interface VersionedCareerSave {
  readonly id: string;
  readonly schemaVersion: number;
  readonly engineVersion: string;
  readonly updatedAt: string;
  readonly state: unknown;
}

export type CareerSaveLoadResult =
  | { readonly kind: "CURRENT" | "MIGRATED"; readonly save: VersionedCareerSave & { readonly schemaVersion: 4; readonly state: SeasonCareerSnapshot } }
  | { readonly kind: "LEGACY_DEMO" | "UNSUPPORTED" | "INVALID" };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}
function isSafeNonNegativeInteger(value: unknown): value is number {
  return Number.isSafeInteger(value) && Number(value) >= 0;
}
function isSafePositiveInteger(value: unknown): value is number {
  return Number.isSafeInteger(value) && Number(value) > 0;
}
function isBps(value: unknown): boolean {
  return Number.isSafeInteger(value) && Number(value) >= 0 && Number(value) <= 10_000;
}
function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}
function isMarket(value: unknown): value is PreAuctionState {
  if (!isRecord(value) || !isRecord(value.rules) || !isRecord(value.franchises) ||
      !isRecord(value.players) || !isRecord(value.offers) || !Array.isArray(value.events)) return false;
  if (!isSafeNonNegativeInteger(value.seed) || !isSafeNonNegativeInteger(value.round) ||
      (value.phase !== "OPEN" && value.phase !== "CLOSED") || typeof value.customPlayerCreated !== "boolean") return false;
  if (value.venueContext !== undefined && !isValidSeasonVenueContext(value.venueContext)) return false;

  const rules = value.rules;
  const ruleFields = [
    "maxSigningsPerFranchise", "maxContractYears", "minimumOfferLakhs",
    "maximumOfferLakhs", "offerLifetimeRounds", "maximumCounterRounds",
    "customPlayerAttributeBudget", "maximumPlayerAttribute",
  ];
  if (!ruleFields.every((field) => isSafeNonNegativeInteger(rules[field])) ||
      Number(rules.maxContractYears) < 1 || Number(rules.maximumOfferLakhs) < 1 ||
      Number(rules.offerLifetimeRounds) < 1 ||
      Number(rules.minimumOfferLakhs) > Number(rules.maximumOfferLakhs) ||
      Number(rules.maximumPlayerAttribute) < 1 || typeof rules.allowCustomPlayer !== "boolean") return false;

  const playerIds = new Set(Object.keys(value.players));
  const assignedPlayerIds = new Set<string>();
  for (const [id, raw] of Object.entries(value.franchises)) {
    if (!isRecord(raw) || raw.id !== id || !isNonEmptyString(raw.displayName) ||
        !isSafeNonNegativeInteger(raw.purseLakhs) || !isSafePositiveInteger(raw.rosterLimit) ||
        !isStringArray(raw.signedPlayerIds) || raw.signedPlayerIds.length > Number(raw.rosterLimit) ||
        new Set(raw.signedPlayerIds).size !== raw.signedPlayerIds.length || !isBps(raw.prestigeBps) ||
        !isRecord(raw.roleOpportunityBps)) return false;
    if (!Object.values(raw.roleOpportunityBps).every((score) => isBps(score))) return false;
    if (raw.cultureProfile !== undefined && !isValidFranchiseCultureProfile(raw.cultureProfile)) return false;
    if (raw.leadershipStructure !== undefined && !isValidLeadershipStructure(raw.leadershipStructure)) return false;
    if (raw.staffMarket !== undefined && !isValidStaffMarketState(raw.staffMarket)) return false;
    if (raw.teamDynamics !== undefined && !isValidTeamDynamicsState(raw.teamDynamics)) return false;
    if (raw.development !== undefined && !isValidPlayerDevelopmentState(raw.development)) return false;
    if (raw.cultureFitBpsByPlayerId !== undefined &&
        (!isRecord(raw.cultureFitBpsByPlayerId) ||
         !Object.values(raw.cultureFitBpsByPlayerId).every((score) => isBps(score)))) return false;
    for (const playerId of raw.signedPlayerIds) {
      if (!playerIds.has(playerId) || assignedPlayerIds.has(playerId)) return false;
      assignedPlayerIds.add(playerId);
    }
  }

  const roles = new Set(["BATTER", "BOWLER", "ALL_ROUNDER", "WICKET_KEEPER", "UNCLASSIFIED"]);
  for (const [id, raw] of Object.entries(value.players)) {
    if (!isRecord(raw) || raw.id !== id || !isNonEmptyString(raw.displayName) ||
        typeof raw.role !== "string" || !roles.has(raw.role) ||
        !isSafeNonNegativeInteger(raw.minimumSalaryLakhs) ||
        !isSafePositiveInteger(raw.expectedSalaryLakhs) ||
        Number(raw.minimumSalaryLakhs) > Number(rules.maximumOfferLakhs) ||
        Number(raw.expectedSalaryLakhs) > Number(rules.maximumOfferLakhs) ||
        !isSafePositiveInteger(raw.preferredContractYears) ||
        Number(raw.preferredContractYears) > Number(rules.maxContractYears)) return false;
    for (const field of ["salaryWeightBps", "opportunityWeightBps", "cultureWeightBps",
      "prestigeWeightBps", "acceptanceThresholdBps"]) {
      if (!isBps(raw[field])) return false;
    }
  }

  const statuses = new Set(["PENDING", "COUNTERED", "ACCEPTED", "REJECTED", "WITHDRAWN", "EXPIRED", "SIGNED_ELSEWHERE"]);
  const promisedRoles = new Set(["CORE", "ROTATION", "DEVELOPMENT"]);
  const acceptedPlayers = new Set<string>();
  for (const [id, raw] of Object.entries(value.offers)) {
    if (!isRecord(raw) || raw.id !== id || !isNonEmptyString(raw.playerId) ||
        !playerIds.has(raw.playerId) || !isNonEmptyString(raw.franchiseId) ||
        !Object.hasOwn(value.franchises, raw.franchiseId) ||
        typeof raw.status !== "string" || !statuses.has(raw.status) ||
        !isSafeNonNegativeInteger(raw.createdRound) || !isSafeNonNegativeInteger(raw.expiresAtRound) ||
        Number(raw.createdRound) > Number(value.round) || Number(raw.expiresAtRound) < Number(raw.createdRound) ||
        !isSafeNonNegativeInteger(raw.counterRounds) ||
        Number(raw.counterRounds) > Number(rules.maximumCounterRounds) || !isRecord(raw.terms)) return false;
    const validTerms = (terms: Record<string, unknown>) =>
      isSafePositiveInteger(terms.salaryLakhs) &&
      Number(terms.salaryLakhs) >= Number(rules.minimumOfferLakhs) &&
      Number(terms.salaryLakhs) <= Number(rules.maximumOfferLakhs) &&
      isSafePositiveInteger(terms.contractYears) &&
      Number(terms.contractYears) <= Number(rules.maxContractYears) &&
      typeof terms.promisedRole === "string" && promisedRoles.has(terms.promisedRole);
    if (!validTerms(raw.terms)) return false;
    if (raw.counterTerms !== undefined && (!isRecord(raw.counterTerms) || !validTerms(raw.counterTerms))) return false;
    if ((raw.status === "PENDING" || raw.status === "COUNTERED") &&
        Number(raw.expiresAtRound) <= Number(value.round)) return false;
    if (raw.status === "COUNTERED" && !isRecord(raw.counterTerms)) return false;
    if (raw.status === "ACCEPTED") {
      if (acceptedPlayers.has(raw.playerId)) return false;
      acceptedPlayers.add(raw.playerId);
    }
  }

  const eventTypes = new Set([
    "WINDOW_OPENED", "CUSTOM_PLAYER_CREATED", "OFFER_SUBMITTED", "PLAYER_COUNTERED",
    "PLAYER_ACCEPTED", "PLAYER_REJECTED", "OFFER_WITHDRAWN", "OFFER_EXPIRED",
    "PLAYER_SIGNED_ELSEWHERE", "WINDOW_CLOSED",
  ]);
  for (const [index, raw] of value.events.entries()) {
    if (!isRecord(raw) || raw.sequence !== index + 1 ||
        !isSafeNonNegativeInteger(raw.round) || Number(raw.round) > Number(value.round) ||
        typeof raw.type !== "string" || !eventTypes.has(raw.type) ||
        !isNonEmptyString(raw.detail)) return false;
  }
  return true;
}
function isSeasonCareerSnapshot(value: unknown): value is SeasonCareerSnapshot {
  if (!isRecord(value) || !isMarket(value.market) ||
      !isNonEmptyString(value.userFranchiseId) || !isRecord(value.market.franchises) ||
      !Object.hasOwn(value.market.franchises, value.userFranchiseId) ||
      typeof value.selectedPlayerId !== "string" ||
      (value.selectedPlayerId !== "" && !Object.hasOwn(value.market.players, value.selectedPlayerId)) ||
      !Number.isInteger(value.seasonYear) || Number(value.seasonYear) < 2008 || Number(value.seasonYear) > 2026 ||
      (value.franchiseMode !== "REAL" && value.franchiseMode !== "CUSTOM") ||
      !(value.replacedFranchiseId === null || typeof value.replacedFranchiseId === "string")) return false;
  return value.initialPurseLakhs === undefined || isSafePositiveInteger(value.initialPurseLakhs);
}

export function classifyCareerSave(raw: unknown): CareerSaveLoadResult {
  if (!isRecord(raw) || !isNonEmptyString(raw.id) || !isSafePositiveInteger(raw.schemaVersion) ||
      !isNonEmptyString(raw.engineVersion) || !isNonEmptyString(raw.updatedAt) ||
      !Number.isFinite(Date.parse(raw.updatedAt)) || !isRecord(raw.state)) {
    return { kind: "INVALID" };
  }
  if (raw.schemaVersion === 1) return { kind: "LEGACY_DEMO" };
  if (raw.schemaVersion !== 3 && raw.schemaVersion !== CURRENT_CAREER_SAVE_VERSION) return { kind: "UNSUPPORTED" };
  if (!isSeasonCareerSnapshot(raw.state)) return { kind: "INVALID" };

  const migratedState: SeasonCareerSnapshot = {
    ...raw.state,
    initialPurseLakhs: raw.state.initialPurseLakhs ??
      raw.state.market.franchises[raw.state.userFranchiseId]!.purseLakhs,
  };
  const save = {
    id: raw.id,
    schemaVersion: CURRENT_CAREER_SAVE_VERSION as 4,
    engineVersion: raw.engineVersion,
    updatedAt: raw.updatedAt,
    state: migratedState,
  };
  return {
    kind: raw.schemaVersion === CURRENT_CAREER_SAVE_VERSION ? "CURRENT" : "MIGRATED",
    save,
  };
}
