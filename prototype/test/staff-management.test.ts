import { describe, expect, it } from "vitest";
import {
  STAFF_ROLES,
  createStaffMarket,
  getStaffBudgetSummary,
  hireStaffCandidate,
  isValidStaffMarketState,
  validateStaffMarketState,
  type StaffMarketState,
} from "../src/staff-management";
import { createLeadershipStructure } from "../src/leadership-authority";

function market(budget = 1_000) {
  return createStaffMarket(2027, "franchise-a", budget);
}
function firstCandidate(state = market(), role = "BATTING_COACH") {
  return Object.values(state.candidates).find((candidate) => candidate.role === role)!;
}
function command(state: StaffMarketState, candidateId: string, overrides: Record<string, unknown> = {}) {
  const candidate = state.candidates[candidateId];
  return {
    candidateId,
    annualSalaryLakhs: candidate?.askingSalaryLakhs ?? 50,
    contractYears: 2,
    proposedByRole: "DIRECTOR_OF_CRICKET" as const,
    expectedVersion: state.version,
    ...overrides,
  };
}
function hiredState() {
  const state = market();
  const candidate = firstCandidate(state);
  const result = hireStaffCandidate(state, createLeadershipStructure(state.franchiseId, "BOARD_OVERSIGHT"), command(state, candidate.id));
  if (!result.accepted) throw new Error("Expected fixture staff hire to pass");
  return result.state;
}

describe("staff recruitment and contract management", () => {
  it("creates deterministic role-specific fictional candidates", () => {
    const first = market();
    expect(first).toEqual(market());
    expect(Object.keys(first.candidates)).toHaveLength(STAFF_ROLES.length * 3);
    for (const role of STAFF_ROLES) {
      const candidates = Object.values(first.candidates).filter((candidate) => candidate.role === role);
      expect(candidates).toHaveLength(3);
      expect(candidates.every((candidate) => candidate.displayName.startsWith("Simulation "))).toBe(true);
      expect(candidates.every((candidate) => candidate.primarySkillBps >= 5_500 && candidate.primarySkillBps < 9_500)).toBe(true);
      expect(candidates.every((candidate) => candidate.askingSalaryLakhs >= 30 && candidate.askingSalaryLakhs <= 100)).toBe(true);
    }
    expect(() => createStaffMarket(-1, "franchise-a", 100)).toThrow(/unsigned 32-bit/);
    expect(() => createStaffMarket(1, "", 100)).toThrow(/franchiseId/);
    expect(() => createStaffMarket(1, "franchise-a", 0)).toThrow(/positive whole number/);
  });

  it("validates the market envelope, candidates, contracts, commitments and event history", () => {
    const valid = market();
    expect(isValidStaffMarketState(valid)).toBe(true);
    expect(isValidStaffMarketState(null)).toBe(false);
    expect(isValidStaffMarketState([])).toBe(false);
    expect(isValidStaffMarketState({ ...valid, franchiseId: "" })).toBe(false);
    expect(isValidStaffMarketState({ ...valid, version: -1 })).toBe(false);
    expect(isValidStaffMarketState({ ...valid, budgetLakhs: 0 })).toBe(false);
    expect(isValidStaffMarketState({ ...valid, committedBudgetLakhs: -1 })).toBe(false);
    expect(isValidStaffMarketState({ ...valid, committedBudgetLakhs: 2_000 })).toBe(false);
    expect(isValidStaffMarketState({ ...valid, candidates: null })).toBe(false);
    expect(isValidStaffMarketState({ ...valid, contracts: null })).toBe(false);
    expect(isValidStaffMarketState({ ...valid, events: null })).toBe(false);
    const candidate = firstCandidate(valid);
    const invalidCandidates = [
      { ...candidate, id: "wrong-id" },
      { ...candidate, displayName: "" },
      { ...candidate, role: "UNKNOWN" },
      { ...candidate, primarySkillBps: 10_001 },
      { ...candidate, secondarySkillBps: -1 },
      { ...candidate, leadershipBps: 10_001 },
      { ...candidate, experienceSeasons: -1 },
      { ...candidate, askingSalaryLakhs: 0 },
      { ...candidate, preferredContractYears: 4 },
      { ...candidate, status: "UNKNOWN" },
    ];
    for (const invalid of invalidCandidates) {
      expect(isValidStaffMarketState({
        ...valid, candidates: { ...valid.candidates, [candidate.id]: invalid },
      })).toBe(false);
    }
    const hired = hiredState();
    const contract = Object.values(hired.contracts)[0]!;
    const candidateHired = hired.candidates[contract.candidateId]!;
    expect(isValidStaffMarketState({ ...hired, committedBudgetLakhs: 1 })).toBe(false);
    const invalidContracts = [
      { ...contract, id: "wrong-id" },
      { ...contract, candidateId: "missing" },
      { ...contract, displayName: "" },
      { ...contract, role: "UNKNOWN" },
      { ...contract, annualSalaryLakhs: 0 },
      { ...contract, contractYears: 4 },
      { ...contract, remainingYears: 0 },
      { ...contract, remainingYears: 4 },
      { ...contract, totalCommitmentLakhs: 1 },
      { ...contract, status: "RELEASED" },
    ];
    for (const invalid of invalidContracts) {
      expect(isValidStaffMarketState({ ...hired, contracts: { [contract.id]: invalid } })).toBe(false);
    }
    expect(isValidStaffMarketState({
      ...hired,
      candidates: { ...hired.candidates, [candidateHired.id]: { ...candidateHired, status: "AVAILABLE" } },
    })).toBe(false);
    expect(isValidStaffMarketState({
      ...hired,
      contracts: { ...hired.contracts, duplicate: { ...contract, id: "duplicate" } },
    })).toBe(false);
    expect(isValidStaffMarketState({
      ...hired,
      events: [{ ...hired.events[0]!, sequence: 2 }],
    })).toBe(false);
    expect(isValidStaffMarketState({
      ...hired,
      events: [{ ...hired.events[0]!, type: "UNKNOWN" }],
    })).toBe(false);
    expect(isValidStaffMarketState({
      ...hired,
      events: [{ ...hired.events[0]!, candidateId: "missing" }],
    })).toBe(false);
    expect(isValidStaffMarketState({
      ...hired,
      events: [{ ...hired.events[0]!, detail: "" }],
    })).toBe(false);
    expect(isValidStaffMarketState({
      ...hired,
      candidates: {
        ...hired.candidates,
        [contract.candidateId]: { ...candidateHired, role: "ANALYST" },
      },
    })).toBe(false);
    expect(isValidStaffMarketState({
      ...valid,
      candidates: {
        ...valid.candidates,
        [candidate.id]: { ...candidate, status: "HIRED" },
      },
    })).toBe(false);
    expect(isValidStaffMarketState({ ...hired, events: [] })).toBe(false);
    expect(() => validateStaffMarketState({ ...valid, version: -1 } as StaffMarketState)).toThrow(/invalid/);
  });

  it("requires the correct franchise authority and current market version", () => {
    const state = market();
    const candidate = firstCandidate(state);
    const leadership = createLeadershipStructure(state.franchiseId, "BOARD_OVERSIGHT");
    expect(hireStaffCandidate(state, createLeadershipStructure("other-franchise", "BOARD_OVERSIGHT"), command(state, candidate.id)))
      .toMatchObject({ accepted: false, code: "INVALID_LEADERSHIP" });
    expect(hireStaffCandidate(state, leadership, command(state, candidate.id, { expectedVersion: 99 })))
      .toMatchObject({ accepted: false, code: "STALE_VERSION" });
    expect(hireStaffCandidate(state, leadership, command(state, "missing")))
      .toMatchObject({ accepted: false, code: "UNKNOWN_CANDIDATE" });
    expect(hireStaffCandidate(state, leadership, command(state, candidate.id, { proposedByRole: "HEAD_COACH" })))
      .toMatchObject({ accepted: false, code: "APPROVAL_REQUIRED", authorizedRoles: ["BOARD", "DIRECTOR_OF_CRICKET"] });
  });

  it("validates contract terms, asking salary, role uniqueness and total budget", () => {
    const state = market(500);
    const candidate = firstCandidate(state);
    const leadership = createLeadershipStructure(state.franchiseId, "BOARD_OVERSIGHT");
    expect(hireStaffCandidate(state, leadership, command(state, candidate.id, { annualSalaryLakhs: 0 })))
      .toMatchObject({ accepted: false, code: "INVALID_CONTRACT" });
    expect(hireStaffCandidate(state, leadership, command(state, candidate.id, { contractYears: 4 })))
      .toMatchObject({ accepted: false, code: "INVALID_CONTRACT" });
    expect(hireStaffCandidate(state, leadership, command(state, candidate.id, { annualSalaryLakhs: candidate.askingSalaryLakhs - 1 })))
      .toMatchObject({ accepted: false, code: "BELOW_ASKING_SALARY" });
    expect(hireStaffCandidate(state, leadership, command(state, candidate.id, { annualSalaryLakhs: 300, contractYears: 2 })))
      .toMatchObject({ accepted: false, code: "BUDGET_EXCEEDED" });
    const hired = hireStaffCandidate(state, leadership, command(state, candidate.id));
    expect(hired.accepted).toBe(true);
    if (!hired.accepted) return;
    expect(hireStaffCandidate(hired.state, leadership, command(hired.state, candidate.id)))
      .toMatchObject({ accepted: false, code: "CANDIDATE_ALREADY_HIRED" });
    const anotherForSameRole = Object.values(hired.state.candidates).find((item) => item.role === candidate.role && item.status === "AVAILABLE")!;
    expect(hireStaffCandidate(hired.state, leadership, command(hired.state, anotherForSameRole.id)))
      .toMatchObject({ accepted: false, code: "ROLE_ALREADY_FILLED" });
  });

  it("commits a valid staff contract atomically and exposes budget and roster summaries", () => {
    const state = market(1_000);
    const candidate = firstCandidate(state);
    const leadership = createLeadershipStructure(state.franchiseId, "BOARD_OVERSIGHT");
    const result = hireStaffCandidate(state, leadership, command(state, candidate.id, { contractYears: 3 }));
    expect(result.accepted).toBe(true);
    if (!result.accepted) return;
    expect(result.state.version).toBe(1);
    expect(result.state.candidates[candidate.id]?.status).toBe("HIRED");
    expect(result.contract.totalCommitmentLakhs).toBe(candidate.askingSalaryLakhs * 3);
    expect(result.state.events).toHaveLength(1);
    expect(isValidStaffMarketState(result.state)).toBe(true);
    expect(getStaffBudgetSummary(result.state)).toMatchObject({
      budgetLakhs: 1_000,
      committedBudgetLakhs: candidate.askingSalaryLakhs * 3,
      remainingBudgetLakhs: 1_000 - candidate.askingSalaryLakhs * 3,
      activeContracts: 1,
      availableCandidates: STAFF_ROLES.length * 3 - 1,
    });
    expect(() => getStaffBudgetSummary({ ...result.state, committedBudgetLakhs: 10_000 })).toThrow(/invalid/);
  });
});
