import type { PlayerRole } from "./auction";
import type { FranchiseBidderStrategy } from "./agents/franchise-bidder";

export const FRANCHISE_CULTURE_ARCHETYPES = [
  "BALANCED",
  "WIN_NOW",
  "YOUTH_DEVELOPMENT",
  "BOWLING_FIRST",
  "ROLE_FLEXIBILITY",
] as const;
export type FranchiseCultureArchetype = typeof FRANCHISE_CULTURE_ARCHETYPES[number];
export type FranchiseCultureSource = "SIMULATION_ARCHETYPE" | "USER_SELECTED";

export interface FranchiseCultureProfile {
  readonly id: string;
  readonly archetype: FranchiseCultureArchetype;
  readonly displayName: string;
  readonly description: string;
  readonly source: FranchiseCultureSource;
  readonly youthPreferenceBps: number;
  readonly provenPlayerPreferenceBps: number;
  readonly riskToleranceBps: number;
  readonly aggressionBps: number;
  readonly purseReserveBps: number;
  readonly roleFlexibilityBps: number;
  readonly roleFitBps: Readonly<Partial<Record<PlayerRole, number>>>;
  readonly targetRoleCounts: Readonly<Partial<Record<PlayerRole, number>>>;
}

export interface CultureFitCandidate {
  readonly role: PlayerRole;
  readonly age?: number;
  readonly seasonMatches?: number;
}
export interface FranchiseCultureFit {
  readonly scoreBps: number;
  readonly roleFitBps: number;
  readonly ageFitBps: number;
  readonly experienceFitBps: number;
  readonly explanation: readonly string[];
}

type ArchetypeDefinition = Omit<FranchiseCultureProfile, "id" | "source">;

const BASE_ROLES: Readonly<Partial<Record<PlayerRole, number>>> = {
  BATTER: 6_000, BOWLER: 6_000, ALL_ROUNDER: 6_000, WICKET_KEEPER: 6_000,
};
const BASE_TARGETS: Readonly<Partial<Record<PlayerRole, number>>> = {
  BATTER: 3, BOWLER: 3, ALL_ROUNDER: 2, WICKET_KEEPER: 1,
};

const DEFINITIONS: Readonly<Record<FranchiseCultureArchetype, ArchetypeDefinition>> = {
  BALANCED: {
    archetype: "BALANCED", displayName: "Balanced builder",
    description: "Values role coverage, sustainable budgets and a mix of experience and upside.",
    youthPreferenceBps: 5_000, provenPlayerPreferenceBps: 5_000,
    riskToleranceBps: 5_000, aggressionBps: 5_000, purseReserveBps: 1_000,
    roleFlexibilityBps: 5_000, roleFitBps: BASE_ROLES, targetRoleCounts: BASE_TARGETS,
  },
  WIN_NOW: {
    archetype: "WIN_NOW", displayName: "Win now",
    description: "Prioritises proven contributors and is more willing to compete for immediate impact.",
    youthPreferenceBps: 2_500, provenPlayerPreferenceBps: 8_500,
    riskToleranceBps: 7_500, aggressionBps: 7_000, purseReserveBps: 500,
    roleFlexibilityBps: 4_000, roleFitBps: BASE_ROLES, targetRoleCounts: BASE_TARGETS,
  },
  YOUTH_DEVELOPMENT: {
    archetype: "YOUTH_DEVELOPMENT", displayName: "Youth development",
    description: "Prefers younger prospects, protects long-term resources and invests in development upside.",
    youthPreferenceBps: 8_500, provenPlayerPreferenceBps: 3_500,
    riskToleranceBps: 3_500, aggressionBps: 4_000, purseReserveBps: 1_500,
    roleFlexibilityBps: 7_000,
    roleFitBps: { BATTER: 6_500, BOWLER: 6_500, ALL_ROUNDER: 7_500, WICKET_KEEPER: 6_000 },
    targetRoleCounts: { BATTER: 2, BOWLER: 2, ALL_ROUNDER: 3, WICKET_KEEPER: 1 },
  },
  BOWLING_FIRST: {
    archetype: "BOWLING_FIRST", displayName: "Bowling first",
    description: "Places extra recruitment value on bowling depth and bowling-capable all-rounders.",
    youthPreferenceBps: 5_000, provenPlayerPreferenceBps: 6_000,
    riskToleranceBps: 5_500, aggressionBps: 5_500, purseReserveBps: 1_000,
    roleFlexibilityBps: 6_000,
    roleFitBps: { BATTER: 4_500, BOWLER: 9_000, ALL_ROUNDER: 8_000, WICKET_KEEPER: 5_000 },
    targetRoleCounts: { BATTER: 2, BOWLER: 4, ALL_ROUNDER: 2, WICKET_KEEPER: 1 },
  },
  ROLE_FLEXIBILITY: {
    archetype: "ROLE_FLEXIBILITY", displayName: "Flexible roster",
    description: "Values multi-role options and squad adaptability over narrow role specialisation.",
    youthPreferenceBps: 6_000, provenPlayerPreferenceBps: 5_000,
    riskToleranceBps: 5_000, aggressionBps: 4_500, purseReserveBps: 1_200,
    roleFlexibilityBps: 9_500,
    roleFitBps: { BATTER: 5_500, BOWLER: 5_500, ALL_ROUNDER: 9_000, WICKET_KEEPER: 6_000 },
    targetRoleCounts: { BATTER: 2, BOWLER: 2, ALL_ROUNDER: 4, WICKET_KEEPER: 1 },
  },
};

const clamp = (value: number): number => Math.max(0, Math.min(10_000, Math.round(value)));
const isRole = (value: string): value is PlayerRole =>
  ["BATTER", "BOWLER", "ALL_ROUNDER", "WICKET_KEEPER", "UNCLASSIFIED"].includes(value);

export function isValidFranchiseCultureProfile(value: unknown): value is FranchiseCultureProfile {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const profile = value as Record<string, unknown>;
  if (typeof profile.id !== "string" || !profile.id.trim() ||
      !FRANCHISE_CULTURE_ARCHETYPES.includes(profile.archetype as FranchiseCultureArchetype) ||
      typeof profile.displayName !== "string" || !profile.displayName.trim() ||
      typeof profile.description !== "string" || !profile.description.trim() ||
      (profile.source !== "SIMULATION_ARCHETYPE" && profile.source !== "USER_SELECTED")) return false;
  for (const field of ["youthPreferenceBps", "provenPlayerPreferenceBps", "riskToleranceBps",
    "aggressionBps", "purseReserveBps", "roleFlexibilityBps"] as const) {
    const score = profile[field];
    if (!Number.isSafeInteger(score) || Number(score) < 0 || Number(score) > 10_000) return false;
  }
  if (Number(profile.youthPreferenceBps) + Number(profile.provenPlayerPreferenceBps) === 0) return false;
  if (typeof profile.roleFitBps !== "object" || profile.roleFitBps === null || Array.isArray(profile.roleFitBps) ||
      typeof profile.targetRoleCounts !== "object" || profile.targetRoleCounts === null || Array.isArray(profile.targetRoleCounts)) return false;
  for (const [role, score] of Object.entries(profile.roleFitBps)) {
    if (!isRole(role) || !Number.isSafeInteger(score) || Number(score) < 0 || Number(score) > 10_000) return false;
  }
  for (const [role, count] of Object.entries(profile.targetRoleCounts)) {
    if (!isRole(role) || !Number.isSafeInteger(count) || Number(count) < 0) return false;
  }
  return true;
}

export function validateFranchiseCultureProfile(profile: FranchiseCultureProfile): void {
  if (!isValidFranchiseCultureProfile(profile)) throw new Error("Franchise culture profile is invalid");
}

export function createFranchiseCultureProfile(
  archetype: FranchiseCultureArchetype,
  source: FranchiseCultureSource = "SIMULATION_ARCHETYPE",
): FranchiseCultureProfile {
  if (!FRANCHISE_CULTURE_ARCHETYPES.includes(archetype)) throw new Error("Unknown franchise culture archetype");
  if (source !== "SIMULATION_ARCHETYPE" && source !== "USER_SELECTED") throw new Error("Unknown franchise culture source");
  const definition = DEFINITIONS[archetype];
  return {
    ...definition,
    id: archetype.toLowerCase().replaceAll("_", "-") + "-v1",
    source,
    roleFitBps: { ...definition.roleFitBps },
    targetRoleCounts: { ...definition.targetRoleCounts },
  };
}

export function generateFranchiseCultureProfile(seed: number, franchiseId: string): FranchiseCultureProfile {
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffff_ffff) throw new Error("culture seed must be an unsigned 32-bit integer");
  if (!franchiseId.trim()) throw new Error("franchiseId is required");
  let hash = (seed ^ 0x811c9dc5) >>> 0;
  for (const character of franchiseId) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  const archetype = FRANCHISE_CULTURE_ARCHETYPES[hash % FRANCHISE_CULTURE_ARCHETYPES.length]!;
  return createFranchiseCultureProfile(archetype, "SIMULATION_ARCHETYPE");
}

export function scoreFranchiseCultureFit(
  profile: FranchiseCultureProfile,
  player: CultureFitCandidate,
): FranchiseCultureFit {
  validateFranchiseCultureProfile(profile);
  if (!isRole(player.role)) throw new Error("player role is invalid");
  if (player.age !== undefined && (!Number.isSafeInteger(player.age) || player.age < 15 || player.age > 60)) {
    throw new Error("player age must be a safe integer between 15 and 60");
  }
  if (player.seasonMatches !== undefined && (!Number.isSafeInteger(player.seasonMatches) || player.seasonMatches < 0)) {
    throw new Error("seasonMatches must be a non-negative safe integer");
  }
  const roleFitBps = profile.roleFitBps[player.role] ?? 5_000;
  const ageFitBps = player.age === undefined ? 5_000
    : player.age <= 23 ? 10_000
    : player.age <= 27 ? 8_000
    : player.age <= 31 ? 6_000 : 4_000;
  const experienceFitBps = player.seasonMatches === undefined ? 5_000
    : player.seasonMatches >= 30 ? 10_000
    : player.seasonMatches >= 15 ? 8_000
    : player.seasonMatches >= 5 ? 6_000 : 4_000;
  const stageWeight = profile.youthPreferenceBps + profile.provenPlayerPreferenceBps;
  const stageFitBps = (ageFitBps * profile.youthPreferenceBps +
    experienceFitBps * profile.provenPlayerPreferenceBps) / stageWeight;
  const flexibilityBonus = player.role === "ALL_ROUNDER" ? profile.roleFlexibilityBps / 5 : 0;
  const scoreBps = clamp(roleFitBps * 0.6 + stageFitBps * 0.4 + flexibilityBonus);
  return {
    scoreBps, roleFitBps, ageFitBps, experienceFitBps,
    explanation: [
      "Role alignment: " + roleFitBps + " bps.",
      player.age === undefined ? "Age unavailable; neutral age fit used." : "Age fit: " + ageFitBps + " bps.",
      player.seasonMatches === undefined ? "Experience unavailable; neutral experience fit used." : "Experience fit: " + experienceFitBps + " bps.",
      flexibilityBonus > 0 ? "Multi-role flexibility bonus: " + Math.round(flexibilityBonus) + " bps." : "No multi-role flexibility bonus applied.",
    ],
  };
}

export function applyCultureToBidderStrategy(
  strategy: FranchiseBidderStrategy,
  franchisePurseLakhs: number,
  profile: FranchiseCultureProfile,
): FranchiseBidderStrategy {
  validateFranchiseCultureProfile(profile);
  if (!Number.isSafeInteger(franchisePurseLakhs) || franchisePurseLakhs < 0) {
    throw new Error("franchisePurseLakhs must be a non-negative safe integer");
  }
  return {
    ...strategy,
    version: strategy.version + "+" + profile.id,
    targetRoleCounts: { ...profile.targetRoleCounts },
    riskToleranceBps: profile.riskToleranceBps,
    aggressionBps: profile.aggressionBps,
    maximumRiskPremiumBps: Math.round(profile.riskToleranceBps / 2),
    maximumAggressionPremiumBps: Math.round(profile.aggressionBps / 2),
    purseReserveLakhs: Math.floor(franchisePurseLakhs * profile.purseReserveBps / 10_000),
  };
}
