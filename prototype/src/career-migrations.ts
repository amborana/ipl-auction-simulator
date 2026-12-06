import type { PreAuctionState } from "./pre-auction";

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
function isMarket(value: unknown): value is PreAuctionState {
  if (!isRecord(value) || !isRecord(value.rules) || !isRecord(value.franchises) ||
      !isRecord(value.players) || !isRecord(value.offers) || !Array.isArray(value.events)) return false;
  if (!Number.isSafeInteger(value.seed) || !Number.isSafeInteger(value.round) ||
      (value.phase !== "OPEN" && value.phase !== "CLOSED") || typeof value.customPlayerCreated !== "boolean") return false;
  const rules = value.rules;
  for (const field of ["maxSigningsPerFranchise", "maxContractYears", "minimumOfferLakhs",
    "maximumOfferLakhs", "offerLifetimeRounds", "maximumCounterRounds",
    "customPlayerAttributeBudget", "maximumPlayerAttribute"]) {
    if (!Number.isSafeInteger(rules[field]) || Number(rules[field]) < 0) return false;
  }
  if (typeof rules.allowCustomPlayer !== "boolean") return false;
  for (const [id, raw] of Object.entries(value.franchises)) {
    if (!isRecord(raw) || raw.id !== id || !isNonEmptyString(raw.displayName) ||
        !isSafeNonNegativeInteger(raw.purseLakhs) || !isSafePositiveInteger(raw.rosterLimit) ||
        !Array.isArray(raw.signedPlayerIds) || !Number.isSafeInteger(raw.prestigeBps)) return false;
  }
  for (const [id, raw] of Object.entries(value.players)) {
    if (!isRecord(raw) || raw.id !== id || !isNonEmptyString(raw.displayName) ||
        !isNonEmptyString(raw.role) || !isSafePositiveInteger(raw.minimumSalaryLakhs) ||
        !isSafePositiveInteger(raw.expectedSalaryLakhs)) return false;
  }
  return true;
}
function isSeasonCareerSnapshot(value: unknown): value is SeasonCareerSnapshot {
  if (!isRecord(value) || !isMarket(value.market) ||
      !isNonEmptyString(value.userFranchiseId) || !isRecord(value.market.franchises) ||
      !Object.hasOwn(value.market.franchises, value.userFranchiseId) ||
      typeof value.selectedPlayerId !== "string" ||
      !Number.isInteger(value.seasonYear) || Number(value.seasonYear) < 2008 || Number(value.seasonYear) > 2026 ||
      (value.franchiseMode !== "REAL" && value.franchiseMode !== "CUSTOM") ||
      !(value.replacedFranchiseId === null || typeof value.replacedFranchiseId === "string")) return false;
  return value.initialPurseLakhs === undefined || isSafePositiveInteger(value.initialPurseLakhs);
}

export function classifyCareerSave(raw: unknown): CareerSaveLoadResult {
  if (!isRecord(raw) || !isNonEmptyString(raw.id) || !Number.isInteger(raw.schemaVersion) ||
      !isNonEmptyString(raw.engineVersion) || !isNonEmptyString(raw.updatedAt) || !isRecord(raw.state)) {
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
