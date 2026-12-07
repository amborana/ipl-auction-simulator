import { describe, expect, it } from "vitest";
import {
  LEADERSHIP_DECISION_DOMAINS,
  LEADERSHIP_GOVERNANCE_MODELS,
  LEADERSHIP_ROLES,
  authorizeLeadershipDecision,
  createLeadershipStructure,
  generateLeadershipStructure,
  getLeadershipAuthoritySummary,
  isValidLeadershipStructure,
  validateLeadershipStructure,
  type LeadershipStructure,
} from "../src/leadership-authority";

describe("franchise leadership and decision authority", () => {
  it("creates each governance model with all generic leadership seats and complete authority domains", () => {
    for (const model of LEADERSHIP_GOVERNANCE_MODELS) {
      const structure = createLeadershipStructure("franchise-1", model);
      expect(isValidLeadershipStructure(structure)).toBe(true);
      expect(structure.seats.map((seat) => seat.role)).toEqual(LEADERSHIP_ROLES);
      expect(structure.seats.every((seat) => seat.source === "ROLE_PLACEHOLDER")).toBe(true);
      expect(Object.keys(structure.authorityByDomain)).toEqual(LEADERSHIP_DECISION_DOMAINS);
      for (const domain of LEADERSHIP_DECISION_DOMAINS) {
        expect(structure.authorityByDomain[domain].length).toBeGreaterThan(0);
      }
    }
  });

  it("supports fictional custom seat labels and rejects invalid creation inputs", () => {
    const custom = createLeadershipStructure("custom-club", "BOARD_OVERSIGHT", {
      OWNER: "Fictional owner", HEAD_COACH: "Coach A",
    });
    expect(custom.seats.find((seat) => seat.role === "OWNER")).toMatchObject({ displayName: "Fictional owner", source: "USER_DEFINED" });
    expect(custom.seats.find((seat) => seat.role === "HEAD_COACH")).toMatchObject({ displayName: "Coach A", source: "USER_DEFINED" });
    expect(custom.seats.find((seat) => seat.role === "BOARD")?.source).toBe("ROLE_PLACEHOLDER");
    expect(() => createLeadershipStructure("", "DIRECTOR_LED")).toThrow(/franchiseId/);
    expect(() => createLeadershipStructure("x", "UNKNOWN" as never)).toThrow(/Unknown leadership governance model/);
    expect(() => createLeadershipStructure("x", "DIRECTOR_LED", null as never)).toThrow(/seatNames/);
    expect(() => createLeadershipStructure("x", "DIRECTOR_LED", { CEO: "Unknown role" } as never)).toThrow(/unknown leadership role/);
    expect(() => createLeadershipStructure("x", "DIRECTOR_LED", { OWNER: " " })).toThrow(/non-empty/);
  });

  it("validates structure identity, roles, seats, domain coverage and authorized role lists", () => {
    const valid = createLeadershipStructure("franchise-2", "DIRECTOR_LED");
    expect(isValidLeadershipStructure(null)).toBe(false);
    expect(isValidLeadershipStructure([])).toBe(false);
    expect(isValidLeadershipStructure({ ...valid, id: "" })).toBe(false);
    expect(isValidLeadershipStructure({ ...valid, version: "v2" })).toBe(false);
    expect(isValidLeadershipStructure({ ...valid, franchiseId: "" })).toBe(false);
    expect(isValidLeadershipStructure({ ...valid, governanceModel: "UNKNOWN" })).toBe(false);
    expect(isValidLeadershipStructure({ ...valid, seats: {} })).toBe(false);
    expect(isValidLeadershipStructure({ ...valid, seats: [] })).toBe(false);
    expect(isValidLeadershipStructure({ ...valid, authorityByDomain: null })).toBe(false);
    const firstSeat = valid.seats[0]!;
    expect(isValidLeadershipStructure({ ...valid, seats: [{ ...firstSeat, role: "UNKNOWN" }, ...valid.seats.slice(1)] })).toBe(false);
    expect(isValidLeadershipStructure({ ...valid, seats: [{ ...firstSeat, displayName: "" }, ...valid.seats.slice(1)] })).toBe(false);
    expect(isValidLeadershipStructure({ ...valid, seats: [{ ...firstSeat, source: "UNKNOWN" }, ...valid.seats.slice(1)] })).toBe(false);
    expect(isValidLeadershipStructure({ ...valid, seats: [firstSeat, ...valid.seats.slice(1, 4), firstSeat] })).toBe(false);
    expect(isValidLeadershipStructure({ ...valid, authorityByDomain: { ...valid.authorityByDomain, RECRUITMENT: [] } })).toBe(false);
    expect(isValidLeadershipStructure({ ...valid, authorityByDomain: { ...valid.authorityByDomain, RECRUITMENT: ["UNKNOWN"] } })).toBe(false);
    expect(isValidLeadershipStructure({ ...valid, authorityByDomain: { ...valid.authorityByDomain, RECRUITMENT: ["OWNER", "OWNER"] } })).toBe(false);
    const missingDomain = { ...valid.authorityByDomain } as Record<string, readonly string[]>;
    delete missingDomain.TACTICS;
    expect(isValidLeadershipStructure({ ...valid, authorityByDomain: missingDomain })).toBe(false);
    expect(isValidLeadershipStructure({ ...valid, authorityByDomain: { ...valid.authorityByDomain, BUDGET: [42] } })).toBe(false);
    expect(() => validateLeadershipStructure({ ...valid, id: "" })).toThrow(/invalid/);
  });

  it("generates stable seeded rival governance and rejects invalid seeds or identities", () => {
    expect(generateLeadershipStructure(2027, "team-a")).toEqual(generateLeadershipStructure(2027, "team-a"));
    expect(generateLeadershipStructure(2027, "team-a").governanceModel).toBe(generateLeadershipStructure(2027, "team-a").governanceModel);
    expect(() => generateLeadershipStructure(-1, "team-a")).toThrow(/unsigned 32-bit/);
    expect(() => generateLeadershipStructure(1, "")).toThrow(/franchiseId/);
  });

  it("approves authorized decisions and returns approval requirements for unauthorized proposals", () => {
    const board = createLeadershipStructure("team-b", "BOARD_OVERSIGHT");
    expect(authorizeLeadershipDecision(board, "RECRUITMENT", "DIRECTOR_OF_CRICKET")).toMatchObject({
      status: "APPROVED", domain: "RECRUITMENT", proposedByRole: "DIRECTOR_OF_CRICKET",
    });
    const coachRecruitment = authorizeLeadershipDecision(board, "RECRUITMENT", "HEAD_COACH");
    expect(coachRecruitment).toMatchObject({ status: "APPROVAL_REQUIRED", authorizedRoles: ["DIRECTOR_OF_CRICKET"] });
    expect(coachRecruitment.reason).toMatch(/approval is required/);
    expect(authorizeLeadershipDecision(board, "TACTICS", "CAPTAIN").status).toBe("APPROVED");
    expect(() => authorizeLeadershipDecision({ ...board, id: "" }, "BUDGET", "OWNER")).toThrow(/invalid/);
    expect(() => authorizeLeadershipDecision(board, "UNKNOWN" as never, "OWNER")).toThrow(/Unknown leadership decision domain/);
    expect(() => authorizeLeadershipDecision(board, "BUDGET", "UNKNOWN" as never)).toThrow(/Unknown leadership role/);
  });

  it("summarizes the decision rights used by the career screen", () => {
    const structure = createLeadershipStructure("team-c", "COACH_LED");
    const summary = getLeadershipAuthoritySummary(structure);
    expect(summary.governanceModel).toBe("COACH_LED");
    expect(summary.recruitment).toEqual(["HEAD_COACH"]);
    expect(summary.budget).toEqual(["BOARD"]);
    expect(summary.tactics).toEqual(["HEAD_COACH", "CAPTAIN"]);
    expect(() => getLeadershipAuthoritySummary({ ...structure, seats: [] } as LeadershipStructure)).toThrow(/invalid/);
  });
});
