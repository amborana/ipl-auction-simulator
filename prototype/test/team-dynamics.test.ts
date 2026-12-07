import { describe, expect, it } from "vitest";
import {
  createTeamDynamicsState,
  getTeamDynamicsSummary,
  hydrateTeamDynamicsState,
  isValidTeamDynamicsState,
  mediateRelationship,
  registerTeamMember,
  runTeamMeeting,
  validateTeamDynamicsState,
  type TeamDynamicsState,
} from "../src/team-dynamics";

function empty() {
  return createTeamDynamicsState(17, "team-a");
}
function withTwoMembers() {
  let state = empty();
  const first = registerTeamMember(state, {
    id: "player-1", displayName: "Fictional Player", kind: "PLAYER",
    role: "BATTER", initialMoraleBps: 7_000,
  });
  if (!first.accepted) throw new Error("Fixture member registration failed");
  state = first.state;
  const second = registerTeamMember(state, {
    id: "staff-1", displayName: "Simulation Coach", kind: "STAFF",
    role: "BATTING_COACH", initialMoraleBps: 7_500,
  });
  if (!second.accepted) throw new Error("Fixture member registration failed");
  return second.state;
}
function relationship(state: TeamDynamicsState) {
  return Object.values(state.relationships)[0]!;
}

describe("team morale and relationship dynamics", () => {
  it("creates deterministic empty state and rejects invalid franchise identity or seed", () => {
    expect(empty()).toEqual(empty());
    expect(() => createTeamDynamicsState(-1, "team-a")).toThrow(/unsigned 32-bit/);
    expect(() => createTeamDynamicsState(1, "")).toThrow(/franchiseId/);
  });

  it("hydrates pre-existing signed players and staff contracts during legacy career restore", () => {
    const members = [
      { id: "player-legacy", displayName: "Legacy Player", kind: "PLAYER" as const, role: "BATTER", initialMoraleBps: 6_500 },
      { id: "staff-legacy", displayName: "Legacy Coach", kind: "STAFF" as const, role: "BATTING_COACH", initialMoraleBps: 7_000 },
    ];
    const hydrated = hydrateTeamDynamicsState(22, "legacy-franchise", members);
    expect(hydrated.members["player-legacy"]?.moraleBps).toBe(6_500);
    expect(hydrated.members["staff-legacy"]?.moraleBps).toBe(7_000);
    expect(Object.keys(hydrated.relationships)).toHaveLength(1);
    expect(hydrated.events).toHaveLength(2);
    expect(hydrateTeamDynamicsState(22, "legacy-franchise", [])).toEqual(createTeamDynamicsState(22, "legacy-franchise"));
    expect(() => hydrateTeamDynamicsState(22, "legacy-franchise", [members[0]!, members[0]!])).toThrow(/Could not hydrate/);
  });

  it("registers players and staff, creating seeded neutral relationship baselines", () => {
    const state = withTwoMembers();
    expect(state.members["player-1"]?.moraleBps).toBe(7_000);
    expect(state.members["staff-1"]?.kind).toBe("STAFF");
    expect(state.relationships[relationship(state).id]).toMatchObject({
      chemistryBps: expect.any(Number), trustBps: expect.any(Number), tensionBps: expect.any(Number),
    });
    expect(isValidTeamDynamicsState(state)).toBe(true);
    expect(registerTeamMember(state, {
      id: "player-1", displayName: "Duplicate", kind: "PLAYER", role: "BATTER", initialMoraleBps: 5_000,
    })).toMatchObject({ accepted: false, code: "DUPLICATE_MEMBER" });
    expect(registerTeamMember(state, {
      id: "", displayName: "Invalid", kind: "PLAYER", role: "BATTER", initialMoraleBps: 5_000,
    })).toMatchObject({ accepted: false, code: "INVALID_MEMBER" });
    expect(registerTeamMember(state, {
      id: "bad-name", displayName: "", kind: "PLAYER", role: "BATTER", initialMoraleBps: 5_000,
    })).toMatchObject({ accepted: false, code: "INVALID_MEMBER" });
    expect(registerTeamMember(state, {
      id: "bad-kind", displayName: "Bad", kind: "UNKNOWN" as never, role: "BATTER", initialMoraleBps: 5_000,
    })).toMatchObject({ accepted: false, code: "INVALID_MEMBER" });
    expect(registerTeamMember(state, {
      id: "bad-role", displayName: "Bad", kind: "PLAYER", role: "", initialMoraleBps: 5_000,
    })).toMatchObject({ accepted: false, code: "INVALID_MEMBER" });
    expect(registerTeamMember(state, {
      id: "bad-morale", displayName: "Bad", kind: "PLAYER", role: "BATTER", initialMoraleBps: 10_001,
    })).toMatchObject({ accepted: false, code: "INVALID_MEMBER" });
  });

  it("validates state envelope, members, relationships and relationship references", () => {
    const valid = withTwoMembers();
    expect(isValidTeamDynamicsState(null)).toBe(false);
    expect(isValidTeamDynamicsState([])).toBe(false);
    expect(isValidTeamDynamicsState({ ...valid, franchiseId: "" })).toBe(false);
    expect(isValidTeamDynamicsState({ ...valid, seed: -1 })).toBe(false);
    expect(isValidTeamDynamicsState({ ...valid, seed: 0x1_0000_0000 })).toBe(false);
    expect(isValidTeamDynamicsState({ ...valid, version: -1 })).toBe(false);
    expect(isValidTeamDynamicsState({ ...valid, members: null })).toBe(false);
    expect(isValidTeamDynamicsState({ ...valid, relationships: null })).toBe(false);
    expect(isValidTeamDynamicsState({ ...valid, teamMeetingUsed: "yes" })).toBe(false);
    expect(isValidTeamDynamicsState({ ...valid, mediatedRelationshipIds: null })).toBe(false);
    expect(isValidTeamDynamicsState({ ...valid, events: null })).toBe(false);

    const member = valid.members["player-1"]!;
    const invalidMembers = [
      null,
      { ...member, id: "other" },
      { ...member, displayName: "" },
      { ...member, kind: "UNKNOWN" },
      { ...member, role: "" },
      { ...member, moraleBps: -1 },
      { ...member, moraleBps: 10_001 },
    ];
    for (const invalid of invalidMembers) {
      expect(isValidTeamDynamicsState({
        ...valid, members: { ...valid.members, "player-1": invalid },
      })).toBe(false);
    }

    const rel = relationship(valid);
    const invalidRelationships = [
      null,
      { ...rel, id: "wrong" },
      { ...rel, memberAId: 42 },
      { ...rel, memberBId: 42 },
      { ...rel, memberBId: rel.memberAId },
      { ...rel, memberBId: "missing", id: "player-1::missing" },
      { ...rel, chemistryBps: -1 },
      { ...rel, trustBps: 10_001 },
      { ...rel, tensionBps: -1 },
    ];
    for (const invalid of invalidRelationships) {
      expect(isValidTeamDynamicsState({
        ...valid, relationships: { [rel.id]: invalid },
      })).toBe(false);
    }
    expect(isValidTeamDynamicsState({ ...valid, mediatedRelationshipIds: ["missing"] })).toBe(false);
    expect(isValidTeamDynamicsState({ ...valid, mediatedRelationshipIds: [rel.id, rel.id] })).toBe(false);
    expect(() => validateTeamDynamicsState({ ...valid, version: -1 } as TeamDynamicsState)).toThrow(/invalid/);
  });

  it("validates event sequences and meeting and mediation history consistency", () => {
    const valid = withTwoMembers();
    const rel = relationship(valid);
    const event = valid.events[0]!;
    const invalidEvents = [
      null,
      { ...event, sequence: 99 },
      { ...event, type: "UNKNOWN" },
      { ...event, memberIds: null },
      { ...event, memberIds: [] },
      { ...event, memberIds: ["missing"] },
      { ...event, detail: "" },
      { ...event, memberIds: ["player-1", "staff-1"] },
      { ...event, relationshipId: rel.id },
    ];
    for (const invalid of invalidEvents) {
      expect(isValidTeamDynamicsState({ ...valid, events: [invalid, valid.events[1]] })).toBe(false);
    }
    const meeting = runTeamMeeting(valid, valid.version);
    expect(meeting.accepted).toBe(true);
    if (!meeting.accepted) return;
    const meetingEvent = meeting.state.events.at(-1)!;
    expect(isValidTeamDynamicsState({ ...meeting.state, teamMeetingUsed: false })).toBe(false);
    expect(isValidTeamDynamicsState({
      ...meeting.state,
      events: [...meeting.state.events, { ...meetingEvent, sequence: meetingEvent.sequence + 1 }],
    })).toBe(false);
    const mediation = mediateRelationship(valid, rel.id, valid.version);
    expect(mediation.accepted).toBe(true);
    if (!mediation.accepted) return;
    const mediationEvent = mediation.state.events.at(-1)!;
    expect(isValidTeamDynamicsState({
      ...mediation.state,
      events: [...mediation.state.events, { ...mediationEvent, sequence: mediationEvent.sequence + 1, relationshipId: "missing" }],
    })).toBe(false);
    expect(isValidTeamDynamicsState({
      ...mediation.state,
      mediatedRelationshipIds: [],
    })).toBe(false);
    expect(isValidTeamDynamicsState({
      ...valid,
      events: [{
        sequence: 1, type: "TEAM_MEETING", memberIds: ["player-1", "player-1"],
        relationshipId: null, detail: "Duplicate meeting member",
      }],
      teamMeetingUsed: true,
    })).toBe(false);
    expect(isValidTeamDynamicsState({
      ...valid,
      events: [{
        sequence: 1, type: "TEAM_MEETING", memberIds: ["player-1", "staff-1"],
        relationshipId: rel.id, detail: "Meeting with invalid relationship reference",
      }],
      teamMeetingUsed: true,
    })).toBe(false);
    expect(isValidTeamDynamicsState({
      ...valid,
      events: [
        { sequence: 1, type: "TEAM_MEETING", memberIds: ["player-1", "staff-1"], relationshipId: null, detail: "Meeting" },
        { sequence: 2, type: "TEAM_MEETING", memberIds: ["player-1", "staff-1"], relationshipId: null, detail: "Second meeting" },
      ],
      teamMeetingUsed: true,
    })).toBe(false);
    expect(isValidTeamDynamicsState({
      ...valid,
      events: [{
        sequence: 1, type: "MEDIATION", memberIds: ["player-1"],
        relationshipId: rel.id, detail: "Bad mediation",
      }],
      mediatedRelationshipIds: [rel.id],
    })).toBe(false);
  });

  it("holds one seasonal team meeting to improve morale and relationship trust", () => {
    const emptyState = empty();
    expect(runTeamMeeting(emptyState, emptyState.version)).toMatchObject({ accepted: false, code: "NO_TEAM_MEMBERS" });
    const state = withTwoMembers();
    expect(runTeamMeeting(state, 99)).toMatchObject({ accepted: false, code: "STALE_VERSION" });
    const before = getTeamDynamicsSummary(state);
    const result = runTeamMeeting(state, state.version);
    expect(result.accepted).toBe(true);
    if (!result.accepted) return;
    const after = getTeamDynamicsSummary(result.state);
    expect(after.averageMoraleBps).toBe((before.averageMoraleBps ?? 0) + 300);
    expect(after.averageTrustBps).toBe((before.averageTrustBps ?? 0) + 200);
    expect(after.teamMeetingAvailable).toBe(false);
    expect(runTeamMeeting(result.state, result.state.version))
      .toMatchObject({ accepted: false, code: "TEAM_MEETING_ALREADY_USED" });
  });

  it("allows new players to join after a team meeting and mediation", () => {
    const state = withTwoMembers();
    const meeting = runTeamMeeting(state, state.version);
    expect(meeting.accepted).toBe(true);
    if (!meeting.accepted) return;
    const rel = relationship(meeting.state);
    const mediation = mediateRelationship(meeting.state, rel.id, meeting.state.version);
    expect(mediation.accepted).toBe(true);
    if (!mediation.accepted) return;
    const joined = registerTeamMember(mediation.state, {
      id: "late-signing", displayName: "Late Signing", kind: "PLAYER",
      role: "ALL_ROUNDER", initialMoraleBps: 6_500,
    });
    expect(joined.accepted).toBe(true);
    if (!joined.accepted) return;
    expect(joined.state.members["late-signing"]?.moraleBps).toBe(6_500);
    expect(joined.state.events.map((event) => event.type)).toEqual([
      "MEMBER_JOINED", "MEMBER_JOINED", "TEAM_MEETING", "MEDIATION", "MEMBER_JOINED",
    ]);
    expect(isValidTeamDynamicsState(joined.state)).toBe(true);
  });

  it("mediates a relationship once, improving trust and chemistry while reducing tension", () => {
    const state = withTwoMembers();
    const rel = relationship(state);
    expect(mediateRelationship(state, "missing", state.version))
      .toMatchObject({ accepted: false, code: "UNKNOWN_RELATIONSHIP" });
    expect(mediateRelationship(state, rel.id, 99))
      .toMatchObject({ accepted: false, code: "STALE_VERSION" });
    const before = getTeamDynamicsSummary(state);
    const result = mediateRelationship(state, rel.id, state.version);
    expect(result.accepted).toBe(true);
    if (!result.accepted) return;
    const after = getTeamDynamicsSummary(result.state);
    expect(after.averageTrustBps).toBe((before.averageTrustBps ?? 0) + 500);
    expect(after.averageTensionBps).toBe((before.averageTensionBps ?? 0) - 600);
    expect(after.unmediatedRelationshipCount).toBe(0);
    expect(mediateRelationship(result.state, rel.id, result.state.version))
      .toMatchObject({ accepted: false, code: "RELATIONSHIP_ALREADY_MEDIATED" });
  });

  it("clamps morale, chemistry, trust and tension at their supported bounds", () => {
    const state = withTwoMembers();
    const rel = relationship(state);
    const saturated = {
      ...state,
      members: {
        ...state.members,
        "player-1": { ...state.members["player-1"]!, moraleBps: 9_950 },
        "staff-1": { ...state.members["staff-1"]!, moraleBps: 9_950 },
      },
      relationships: {
        ...state.relationships,
        [rel.id]: { ...rel, chemistryBps: 9_950, trustBps: 9_950, tensionBps: 50 },
      },
    } as TeamDynamicsState;
    const meeting = runTeamMeeting(saturated, saturated.version);
    expect(meeting.accepted).toBe(true);
    if (!meeting.accepted) return;
    expect(meeting.state.members["player-1"]?.moraleBps).toBe(10_000);
    expect(meeting.state.relationships[rel.id]?.trustBps).toBe(10_000);
    expect(meeting.state.relationships[rel.id]?.tensionBps).toBe(0);
    const mediation = mediateRelationship(saturated, rel.id, saturated.version);
    expect(mediation.accepted).toBe(true);
    if (!mediation.accepted) return;
    expect(mediation.state.relationships[rel.id]?.chemistryBps).toBe(10_000);
    expect(mediation.state.relationships[rel.id]?.trustBps).toBe(10_000);
    expect(mediation.state.relationships[rel.id]?.tensionBps).toBe(0);
  });

  it("summarizes empty and populated dynamics without inventing scores", () => {
    expect(getTeamDynamicsSummary(empty())).toMatchObject({
      memberCount: 0, relationshipCount: 0, averageMoraleBps: null,
      averageChemistryBps: null, averageTrustBps: null, averageTensionBps: null,
      teamMeetingAvailable: false, unmediatedRelationshipCount: 0,
    });
    expect(getTeamDynamicsSummary(withTwoMembers())).toMatchObject({
      memberCount: 2, relationshipCount: 1, teamMeetingAvailable: true, unmediatedRelationshipCount: 1,
    });
  });
});
