import { createRandomSource, deriveSeed } from "./random";
import {
  authorizeLeadershipDecision,
  isValidLeadershipStructure,
  type LeadershipRole,
  type LeadershipStructure,
} from "./leadership-authority";

export const STAFF_ROLES = [
  "BATTING_COACH",
  "BOWLING_COACH",
  "FIELDING_COACH",
  "ANALYST",
  "SCOUTING_LEAD",
] as const;
export type StaffRole = typeof STAFF_ROLES[number];

export const STAFF_ROLE_LABELS: Readonly<Record<StaffRole, string>> = {
  BATTING_COACH: "Batting coach",
  BOWLING_COACH: "Bowling coach",
  FIELDING_COACH: "Fielding coach",
  ANALYST: "Performance analyst",
  SCOUTING_LEAD: "Scouting lead",
};

export interface StaffCandidate {
  readonly id: string;
  readonly displayName: string;
  readonly role: StaffRole;
  readonly primarySkillBps: number;
  readonly secondarySkillBps: number;
  readonly leadershipBps: number;
  readonly experienceSeasons: number;
  readonly askingSalaryLakhs: number;
  readonly preferredContractYears: number;
  readonly status: "AVAILABLE" | "HIRED";
}

export interface StaffContract {
  readonly id: string;
  readonly candidateId: string;
  readonly displayName: string;
  readonly role: StaffRole;
  readonly annualSalaryLakhs: number;
  readonly contractYears: number;
  readonly remainingYears: number;
  readonly totalCommitmentLakhs: number;
  readonly status: "ACTIVE";
}

export interface StaffMarketEvent {
  readonly sequence: number;
  readonly type: "STAFF_HIRED";
  readonly candidateId: string;
  readonly detail: string;
}

export interface StaffMarketState {
  readonly franchiseId: string;
  readonly version: number;
  readonly budgetLakhs: number;
  readonly committedBudgetLakhs: number;
  readonly candidates: Readonly<Record<string, StaffCandidate>>;
  readonly contracts: Readonly<Record<string, StaffContract>>;
  readonly events: readonly StaffMarketEvent[];
}

export interface StaffHireCommand {
  readonly candidateId: string;
  readonly annualSalaryLakhs: number;
  readonly contractYears: number;
  readonly proposedByRole: LeadershipRole;
  readonly expectedVersion: number;
}

export type StaffHireFailureCode =
  | "STALE_VERSION"
  | "UNKNOWN_CANDIDATE"
  | "CANDIDATE_ALREADY_HIRED"
  | "ROLE_ALREADY_FILLED"
  | "INVALID_CONTRACT"
  | "BELOW_ASKING_SALARY"
  | "BUDGET_EXCEEDED"
  | "APPROVAL_REQUIRED"
  | "INVALID_LEADERSHIP";

export type StaffHireResult =
  | { readonly accepted: true; readonly state: StaffMarketState; readonly contract: StaffContract }
  | { readonly accepted: false; readonly state: StaffMarketState; readonly code: StaffHireFailureCode; readonly message: string; readonly authorizedRoles?: readonly LeadershipRole[] };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isStaffRole = (value: string): value is StaffRole =>
  (STAFF_ROLES as readonly string[]).includes(value);
const isSafeIntegerAtLeast = (value: unknown, minimum: number): value is number =>
  Number.isSafeInteger(value) && Number(value) >= minimum;

export function isValidStaffMarketState(value: unknown): value is StaffMarketState {
  if (!isRecord(value) || typeof value.franchiseId !== "string" || !value.franchiseId.trim() ||
      !isSafeIntegerAtLeast(value.version, 0) || !isSafeIntegerAtLeast(value.budgetLakhs, 1) ||
      !isSafeIntegerAtLeast(value.committedBudgetLakhs, 0) ||
      Number(value.committedBudgetLakhs) > Number(value.budgetLakhs) ||
      !isRecord(value.candidates) || !isRecord(value.contracts) || !Array.isArray(value.events)) return false;

  const hiredCandidateIds = new Set<string>();
  for (const [id, raw] of Object.entries(value.candidates)) {
    if (!isRecord(raw) || raw.id !== id || typeof raw.displayName !== "string" || !raw.displayName.trim() ||
        typeof raw.role !== "string" || !isStaffRole(raw.role) ||
        !isSafeIntegerAtLeast(raw.primarySkillBps, 0) || Number(raw.primarySkillBps) > 10_000 ||
        !isSafeIntegerAtLeast(raw.secondarySkillBps, 0) || Number(raw.secondarySkillBps) > 10_000 ||
        !isSafeIntegerAtLeast(raw.leadershipBps, 0) || Number(raw.leadershipBps) > 10_000 ||
        !isSafeIntegerAtLeast(raw.experienceSeasons, 0) ||
        !isSafeIntegerAtLeast(raw.askingSalaryLakhs, 1) ||
        !isSafeIntegerAtLeast(raw.preferredContractYears, 1) || Number(raw.preferredContractYears) > 3 ||
        (raw.status !== "AVAILABLE" && raw.status !== "HIRED")) return false;
    if (raw.status === "HIRED") hiredCandidateIds.add(id);
  }

  const contractedCandidateIds = new Set<string>();
  const filledRoles = new Set<string>();
  let committedTotal = 0;
  for (const [id, raw] of Object.entries(value.contracts)) {
    if (!isRecord(raw) || raw.id !== id || typeof raw.candidateId !== "string" ||
        !Object.hasOwn(value.candidates, raw.candidateId) ||
        typeof raw.displayName !== "string" || !raw.displayName.trim() ||
        typeof raw.role !== "string" || !isStaffRole(raw.role) ||
        !isSafeIntegerAtLeast(raw.annualSalaryLakhs, 1) ||
        !isSafeIntegerAtLeast(raw.contractYears, 1) || Number(raw.contractYears) > 3 ||
        !isSafeIntegerAtLeast(raw.remainingYears, 1) || Number(raw.remainingYears) > Number(raw.contractYears) ||
        !isSafeIntegerAtLeast(raw.totalCommitmentLakhs, 1) ||
        Number(raw.totalCommitmentLakhs) !== Number(raw.annualSalaryLakhs) * Number(raw.contractYears) ||
        raw.status !== "ACTIVE" || hiredCandidateIds.has(raw.candidateId) === false ||
        contractedCandidateIds.has(raw.candidateId) || filledRoles.has(raw.role)) return false;
    const candidate = value.candidates[raw.candidateId] as Record<string, unknown>;
    if (candidate.role !== raw.role || candidate.displayName !== raw.displayName) return false;
    contractedCandidateIds.add(raw.candidateId);
    filledRoles.add(raw.role);
    committedTotal += Number(raw.totalCommitmentLakhs);
  }
  if (committedTotal !== Number(value.committedBudgetLakhs)) return false;
  if (hiredCandidateIds.size !== contractedCandidateIds.size) return false;

  for (let index = 0; index < value.events.length; index += 1) {
    const event = value.events[index];
    if (!isRecord(event) || event.sequence !== index + 1 || event.type !== "STAFF_HIRED" ||
        typeof event.candidateId !== "string" || !contractedCandidateIds.has(event.candidateId) ||
        typeof event.detail !== "string" || !event.detail.trim()) return false;
  }
  return value.events.length === Object.keys(value.contracts).length;
}

export function validateStaffMarketState(state: StaffMarketState): void {
  if (!isValidStaffMarketState(state)) throw new Error("Staff market state is invalid");
}

export function createStaffMarket(seed: number, franchiseId: string, budgetLakhs: number): StaffMarketState {
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffff_ffff) {
    throw new Error("staff market seed must be an unsigned 32-bit integer");
  }
  if (typeof franchiseId !== "string" || !franchiseId.trim()) throw new Error("franchiseId is required");
  if (!isSafeIntegerAtLeast(budgetLakhs, 1)) throw new Error("staff budget must be a positive whole number of lakh");

  const candidates: Record<string, StaffCandidate> = Object.create(null) as Record<string, StaffCandidate>;
  for (const role of STAFF_ROLES) {
    for (let index = 0; index < 3; index += 1) {
      const id = franchiseId + ":staff:" + role.toLowerCase() + ":" + (index + 1);
      const random = createRandomSource(deriveSeed(seed, "staff-candidate", franchiseId, role, String(index)));
      candidates[id] = {
        id,
        displayName: "Simulation " + STAFF_ROLE_LABELS[role] + " Candidate " + (index + 1),
        role,
        primarySkillBps: 5_500 + Math.floor(random.next() * 4_000),
        secondarySkillBps: 4_000 + Math.floor(random.next() * 5_000),
        leadershipBps: 4_000 + Math.floor(random.next() * 5_000),
        experienceSeasons: 1 + Math.floor(random.next() * 20),
        askingSalaryLakhs: 30 + Math.floor(random.next() * 71),
        preferredContractYears: 1 + Math.floor(random.next() * 3),
        status: "AVAILABLE",
      };
    }
  }
  return {
    franchiseId,
    version: 0,
    budgetLakhs,
    committedBudgetLakhs: 0,
    candidates,
    contracts: Object.create(null) as Record<string, StaffContract>,
    events: [],
  };
}

function reject(
  state: StaffMarketState,
  code: StaffHireFailureCode,
  message: string,
  authorizedRoles?: readonly LeadershipRole[],
): StaffHireResult {
  return {
    accepted: false, state, code, message,
    ...(authorizedRoles ? { authorizedRoles: [...authorizedRoles] } : {}),
  };
}

export function hireStaffCandidate(
  state: StaffMarketState,
  leadership: LeadershipStructure,
  command: StaffHireCommand,
): StaffHireResult {
  validateStaffMarketState(state);
  if (!isValidLeadershipStructure(leadership) || leadership.franchiseId !== state.franchiseId) {
    return reject(state, "INVALID_LEADERSHIP", "Leadership structure does not belong to this franchise");
  }
  if (!Number.isSafeInteger(command.expectedVersion) || command.expectedVersion !== state.version) {
    return reject(state, "STALE_VERSION", "Staff market changed; refresh before hiring");
  }
  const candidate = Object.hasOwn(state.candidates, command.candidateId) ? state.candidates[command.candidateId] : undefined;
  if (!candidate) return reject(state, "UNKNOWN_CANDIDATE", "Staff candidate does not exist");
  if (candidate.status !== "AVAILABLE") return reject(state, "CANDIDATE_ALREADY_HIRED", "Staff candidate has already been hired");
  if (Object.values(state.contracts).some((contract) => contract.role === candidate.role && contract.status === "ACTIVE")) {
    return reject(state, "ROLE_ALREADY_FILLED", "This staff role already has an active contract");
  }
  if (!Number.isSafeInteger(command.annualSalaryLakhs) || command.annualSalaryLakhs <= 0 ||
      !Number.isSafeInteger(command.contractYears) || command.contractYears < 1 || command.contractYears > 3) {
    return reject(state, "INVALID_CONTRACT", "Salary must be a positive whole number and contract length must be 1–3 seasons");
  }
  if (command.annualSalaryLakhs < candidate.askingSalaryLakhs) {
    return reject(state, "BELOW_ASKING_SALARY", "Offer is below the candidate's asking salary");
  }
  const totalCommitmentLakhs = command.annualSalaryLakhs * command.contractYears;
  if (!Number.isSafeInteger(totalCommitmentLakhs) ||
      state.budgetLakhs - state.committedBudgetLakhs < totalCommitmentLakhs) {
    return reject(state, "BUDGET_EXCEEDED", "Staff contract commitment exceeds the remaining staff budget");
  }
  const authorization = authorizeLeadershipDecision(leadership, "STAFFING", command.proposedByRole);
  if (authorization.status === "APPROVAL_REQUIRED") {
    return reject(state, "APPROVAL_REQUIRED", authorization.reason, authorization.authorizedRoles);
  }
  const contract: StaffContract = {
    id: "staff-contract:" + candidate.id,
    candidateId: candidate.id,
    displayName: candidate.displayName,
    role: candidate.role,
    annualSalaryLakhs: command.annualSalaryLakhs,
    contractYears: command.contractYears,
    remainingYears: command.contractYears,
    totalCommitmentLakhs,
    status: "ACTIVE",
  };
  const next: StaffMarketState = {
    ...state,
    version: state.version + 1,
    committedBudgetLakhs: state.committedBudgetLakhs + totalCommitmentLakhs,
    candidates: { ...state.candidates, [candidate.id]: { ...candidate, status: "HIRED" } },
    contracts: { ...state.contracts, [contract.id]: contract },
    events: [...state.events, {
      sequence: state.events.length + 1,
      type: "STAFF_HIRED",
      candidateId: candidate.id,
      detail: "Hired " + candidate.displayName + " as " + STAFF_ROLE_LABELS[candidate.role] +
        " for " + command.contractYears + " seasons at " + command.annualSalaryLakhs + " lakh per season",
    }],
  };
  validateStaffMarketState(next);
  return { accepted: true, state: next, contract };
}

export function getStaffBudgetSummary(state: StaffMarketState): {
  readonly budgetLakhs: number;
  readonly committedBudgetLakhs: number;
  readonly remainingBudgetLakhs: number;
  readonly activeContracts: number;
  readonly availableCandidates: number;
} {
  validateStaffMarketState(state);
  return {
    budgetLakhs: state.budgetLakhs,
    committedBudgetLakhs: state.committedBudgetLakhs,
    remainingBudgetLakhs: state.budgetLakhs - state.committedBudgetLakhs,
    activeContracts: Object.values(state.contracts).filter((contract) => contract.status === "ACTIVE").length,
    availableCandidates: Object.values(state.candidates).filter((candidate) => candidate.status === "AVAILABLE").length,
  };
}
