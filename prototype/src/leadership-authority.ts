export const LEADERSHIP_GOVERNANCE_MODELS = [
  "OWNER_LED",
  "BOARD_OVERSIGHT",
  "DIRECTOR_LED",
  "COACH_LED",
] as const;
export type LeadershipGovernanceModel = typeof LEADERSHIP_GOVERNANCE_MODELS[number];

export const LEADERSHIP_ROLES = [
  "OWNER",
  "BOARD",
  "DIRECTOR_OF_CRICKET",
  "HEAD_COACH",
  "CAPTAIN",
] as const;
export type LeadershipRole = typeof LEADERSHIP_ROLES[number];

export const LEADERSHIP_DECISION_DOMAINS = [
  "BUDGET",
  "RECRUITMENT",
  "STAFFING",
  "DEVELOPMENT",
  "SELECTION",
  "TACTICS",
] as const;
export type LeadershipDecisionDomain = typeof LEADERSHIP_DECISION_DOMAINS[number];

export interface LeadershipSeat {
  readonly role: LeadershipRole;
  readonly displayName: string;
  readonly source: "ROLE_PLACEHOLDER" | "USER_DEFINED";
}

export interface LeadershipStructure {
  readonly id: string;
  readonly version: "leadership-v1";
  readonly franchiseId: string;
  readonly governanceModel: LeadershipGovernanceModel;
  readonly seats: readonly LeadershipSeat[];
  readonly authorityByDomain: Readonly<Record<LeadershipDecisionDomain, readonly LeadershipRole[]>>;
}

export type LeadershipAuthorization =
  | { readonly status: "APPROVED"; readonly domain: LeadershipDecisionDomain; readonly proposedByRole: LeadershipRole; readonly reason: string }
  | { readonly status: "APPROVAL_REQUIRED"; readonly domain: LeadershipDecisionDomain; readonly proposedByRole: LeadershipRole; readonly authorizedRoles: readonly LeadershipRole[]; readonly reason: string };

const DEFAULT_SEAT_NAMES: Readonly<Record<LeadershipRole, string>> = {
  OWNER: "Owner representative",
  BOARD: "Board delegate",
  DIRECTOR_OF_CRICKET: "Director of cricket",
  HEAD_COACH: "Head coach",
  CAPTAIN: "Captain",
};

const AUTHORITY: Readonly<Record<LeadershipGovernanceModel, Readonly<Record<LeadershipDecisionDomain, readonly LeadershipRole[]>>>> = {
  OWNER_LED: {
    BUDGET: ["OWNER"],
    RECRUITMENT: ["OWNER"],
    STAFFING: ["OWNER"],
    DEVELOPMENT: ["HEAD_COACH"],
    SELECTION: ["HEAD_COACH"],
    TACTICS: ["HEAD_COACH", "CAPTAIN"],
  },
  BOARD_OVERSIGHT: {
    BUDGET: ["BOARD"],
    RECRUITMENT: ["DIRECTOR_OF_CRICKET"],
    STAFFING: ["BOARD", "DIRECTOR_OF_CRICKET"],
    DEVELOPMENT: ["HEAD_COACH"],
    SELECTION: ["HEAD_COACH"],
    TACTICS: ["HEAD_COACH", "CAPTAIN"],
  },
  DIRECTOR_LED: {
    BUDGET: ["BOARD"],
    RECRUITMENT: ["DIRECTOR_OF_CRICKET"],
    STAFFING: ["DIRECTOR_OF_CRICKET"],
    DEVELOPMENT: ["HEAD_COACH"],
    SELECTION: ["HEAD_COACH"],
    TACTICS: ["HEAD_COACH", "CAPTAIN"],
  },
  COACH_LED: {
    BUDGET: ["BOARD"],
    RECRUITMENT: ["HEAD_COACH"],
    STAFFING: ["DIRECTOR_OF_CRICKET"],
    DEVELOPMENT: ["HEAD_COACH"],
    SELECTION: ["HEAD_COACH", "CAPTAIN"],
    TACTICS: ["HEAD_COACH", "CAPTAIN"],
  },
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isRole = (value: string): value is LeadershipRole =>
  (LEADERSHIP_ROLES as readonly string[]).includes(value);
const isDomain = (value: string): value is LeadershipDecisionDomain =>
  (LEADERSHIP_DECISION_DOMAINS as readonly string[]).includes(value);
const isGovernanceModel = (value: string): value is LeadershipGovernanceModel =>
  (LEADERSHIP_GOVERNANCE_MODELS as readonly string[]).includes(value);

export function isValidLeadershipStructure(value: unknown): value is LeadershipStructure {
  if (!isRecord(value) || typeof value.id !== "string" || !value.id.trim() ||
      value.version !== "leadership-v1" || typeof value.franchiseId !== "string" || !value.franchiseId.trim() ||
      typeof value.governanceModel !== "string" || !isGovernanceModel(value.governanceModel) ||
      !Array.isArray(value.seats) || value.seats.length !== LEADERSHIP_ROLES.length ||
      !isRecord(value.authorityByDomain)) return false;

  const seenRoles = new Set<string>();
  for (const rawSeat of value.seats) {
    if (!isRecord(rawSeat) || typeof rawSeat.role !== "string" || !isRole(rawSeat.role) ||
        typeof rawSeat.displayName !== "string" || !rawSeat.displayName.trim() ||
        (rawSeat.source !== "ROLE_PLACEHOLDER" && rawSeat.source !== "USER_DEFINED") ||
        seenRoles.has(rawSeat.role)) return false;
    seenRoles.add(rawSeat.role);
  }

  for (const domain of LEADERSHIP_DECISION_DOMAINS) {
    const rawRoles = value.authorityByDomain[domain];
    if (!Array.isArray(rawRoles) || rawRoles.length === 0) return false;
    const roles = rawRoles as unknown[];
    if (roles.some((role) => typeof role !== "string" || !isRole(role)) ||
        new Set(roles).size !== roles.length) return false;
  }
  return true;
}

export function validateLeadershipStructure(structure: LeadershipStructure): void {
  if (!isValidLeadershipStructure(structure)) throw new Error("Leadership structure is invalid");
}

export function createLeadershipStructure(
  franchiseId: string,
  governanceModel: LeadershipGovernanceModel,
  seatNames: Partial<Readonly<Record<LeadershipRole, string>>> = {},
): LeadershipStructure {
  if (typeof franchiseId !== "string" || !franchiseId.trim()) throw new Error("franchiseId is required");
  if (typeof governanceModel !== "string" || !isGovernanceModel(governanceModel)) throw new Error("Unknown leadership governance model");
  if (!isRecord(seatNames)) throw new Error("seatNames must be a role-to-name object");
  for (const [role, name] of Object.entries(seatNames)) {
    if (!isRole(role)) throw new Error("seatNames contains an unknown leadership role");
    if (typeof name !== "string" || !name.trim()) throw new Error("leadership seat names must be non-empty");
  }
  const authorityByDomain: Record<LeadershipDecisionDomain, readonly LeadershipRole[]> = {
    BUDGET: [...AUTHORITY[governanceModel].BUDGET],
    RECRUITMENT: [...AUTHORITY[governanceModel].RECRUITMENT],
    STAFFING: [...AUTHORITY[governanceModel].STAFFING],
    DEVELOPMENT: [...AUTHORITY[governanceModel].DEVELOPMENT],
    SELECTION: [...AUTHORITY[governanceModel].SELECTION],
    TACTICS: [...AUTHORITY[governanceModel].TACTICS],
  };
  return {
    id: franchiseId + ":leadership:" + governanceModel.toLowerCase() + ":v1",
    version: "leadership-v1",
    franchiseId,
    governanceModel,
    seats: LEADERSHIP_ROLES.map((role) => ({
      role,
      displayName: seatNames[role]?.trim() ?? DEFAULT_SEAT_NAMES[role],
      source: seatNames[role] === undefined ? "ROLE_PLACEHOLDER" : "USER_DEFINED",
    })),
    authorityByDomain,
  };
}

export function generateLeadershipStructure(seed: number, franchiseId: string): LeadershipStructure {
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffff_ffff) {
    throw new Error("leadership seed must be an unsigned 32-bit integer");
  }
  if (typeof franchiseId !== "string" || !franchiseId.trim()) throw new Error("franchiseId is required");
  let hash = (seed ^ 0x9e3779b9) >>> 0;
  for (const character of franchiseId) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  const model = LEADERSHIP_GOVERNANCE_MODELS[hash % LEADERSHIP_GOVERNANCE_MODELS.length]!;
  return createLeadershipStructure(franchiseId, model);
}

export function authorizeLeadershipDecision(
  structure: LeadershipStructure,
  domain: LeadershipDecisionDomain,
  proposedByRole: LeadershipRole,
): LeadershipAuthorization {
  validateLeadershipStructure(structure);
  if (typeof domain !== "string" || !isDomain(domain)) throw new Error("Unknown leadership decision domain");
  if (typeof proposedByRole !== "string" || !isRole(proposedByRole)) throw new Error("Unknown leadership role");
  const authorizedRoles = structure.authorityByDomain[domain];
  if (authorizedRoles.includes(proposedByRole)) {
    return {
      status: "APPROVED", domain, proposedByRole,
      reason: proposedByRole.replaceAll("_", " ") + " holds authority for " + domain.toLowerCase() + " decisions.",
    };
  }
  return {
    status: "APPROVAL_REQUIRED", domain, proposedByRole, authorizedRoles: [...authorizedRoles],
    reason: proposedByRole.replaceAll("_", " ") + " may propose this decision, but approval is required from " +
      authorizedRoles.map((role) => role.replaceAll("_", " ")).join(" or ") + ".",
  };
}

export function getLeadershipAuthoritySummary(structure: LeadershipStructure): {
  readonly governanceModel: LeadershipGovernanceModel;
  readonly recruitment: readonly LeadershipRole[];
  readonly budget: readonly LeadershipRole[];
  readonly tactics: readonly LeadershipRole[];
} {
  validateLeadershipStructure(structure);
  return {
    governanceModel: structure.governanceModel,
    recruitment: [...structure.authorityByDomain.RECRUITMENT],
    budget: [...structure.authorityByDomain.BUDGET],
    tactics: [...structure.authorityByDomain.TACTICS],
  };
}
