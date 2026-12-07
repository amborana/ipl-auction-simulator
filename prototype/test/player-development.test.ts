import { describe, expect, it } from "vitest";
import {
  DEVELOPMENT_FOCI,
  TRAINING_INTENSITIES,
  createPlayerDevelopmentState,
  getPlayerDevelopmentSummary,
  hydratePlayerDevelopmentState,
  isValidPlayerDevelopmentState,
  registerPlayerDevelopment,
  runTrainingSession,
  validatePlayerDevelopmentState,
  type PlayerDevelopmentState,
} from "../src/player-development";

function empty() {
  return createPlayerDevelopmentState(2027, "team-a");
}
function registered(role = "BATTER") {
  const state = empty();
  const result = registerPlayerDevelopment(state, { id: "player-1", role });
  if (!result.accepted) throw new Error("Player fixture registration failed");
  return result.state;
}
function train(state: PlayerDevelopmentState, overrides: Record<string, unknown> = {}) {
  return runTrainingSession(state, {
    playerId: "player-1",
    focus: "BATTING",
    intensity: "BALANCED",
    expectedVersion: state.version,
    ...overrides,
  } as never);
}
function completeSessions(state: PlayerDevelopmentState, count: number, intensity: "LOW" | "BALANCED" | "HIGH" = "LOW") {
  let current = state;
  for (let index = 0; index < count; index += 1) {
    const result = runTrainingSession(current, {
      playerId: "player-1", focus: "BATTING", intensity, expectedVersion: current.version,
    });
    if (!result.accepted) throw new Error("Training fixture session failed: " + result.message);
    current = result.state;
  }
  return current;
}

describe("player development and training plans", () => {
  it("creates deterministic development state and validates seed and franchise identity", () => {
    expect(empty()).toEqual(empty());
    expect(() => createPlayerDevelopmentState(-1, "team-a")).toThrow(/unsigned 32-bit/);
    expect(() => createPlayerDevelopmentState(1, "")).toThrow(/franchiseId/);
  });

  it("registers role-specific simulated profiles and hydrates existing signed players", () => {
    for (const role of ["BATTER", "BOWLER", "WICKET_KEEPER", "ALL_ROUNDER"]) {
      const state = registered(role);
      const profile = state.profiles["player-1"]!;
      expect(profile.role).toBe(role);
      expect(profile.source).toBe("SIMULATED");
      expect(profile.potential.BATTING).toBeGreaterThanOrEqual(profile.attributes.BATTING);
      expect(profile.potential.BOWLING).toBeGreaterThanOrEqual(profile.attributes.BOWLING);
      expect(profile.sessionsCompleted).toBe(0);
    }
    const hydrated = hydratePlayerDevelopmentState(9, "legacy", [
      { id: "p1", role: "BATTER" }, { id: "p2", role: "BOWLER" },
    ]);
    expect(Object.keys(hydrated.profiles)).toEqual(["p1", "p2"]);
    expect(hydrated.events).toHaveLength(2);
    expect(hydratePlayerDevelopmentState(9, "legacy", [])).toEqual(createPlayerDevelopmentState(9, "legacy"));
    expect(() => hydratePlayerDevelopmentState(9, "legacy", [
      { id: "p1", role: "BATTER" }, { id: "p1", role: "BATTER" },
    ])).toThrow(/Could not hydrate/);
    expect(registerPlayerDevelopment(empty(), { id: "", role: "BATTER" }))
      .toMatchObject({ accepted: false, code: "INVALID_PLAYER" });
    expect(registerPlayerDevelopment(empty(), { id: "p1", role: "" }))
      .toMatchObject({ accepted: false, code: "INVALID_PLAYER" });
    const state = registered();
    expect(registerPlayerDevelopment(state, { id: "player-1", role: "BATTER" }))
      .toMatchObject({ accepted: false, code: "PLAYER_ALREADY_REGISTERED" });
  });

  it("validates state envelopes, profile attributes and potential bounds", () => {
    const valid = registered();
    expect(isValidPlayerDevelopmentState(valid)).toBe(true);
    expect(isValidPlayerDevelopmentState(null)).toBe(false);
    expect(isValidPlayerDevelopmentState([])).toBe(false);
    expect(isValidPlayerDevelopmentState({ ...valid, franchiseId: "" })).toBe(false);
    expect(isValidPlayerDevelopmentState({ ...valid, seed: -1 })).toBe(false);
    expect(isValidPlayerDevelopmentState({ ...valid, seed: 0x1_0000_0000 })).toBe(false);
    expect(isValidPlayerDevelopmentState({ ...valid, version: -1 })).toBe(false);
    expect(isValidPlayerDevelopmentState({ ...valid, profiles: null })).toBe(false);
    expect(isValidPlayerDevelopmentState({ ...valid, events: null })).toBe(false);
    const profile = valid.profiles["player-1"]!;
    const invalidProfiles = [
      null,
      { ...profile, playerId: "wrong" },
      { ...profile, role: "" },
      { ...profile, source: "REAL" },
      { ...profile, attributes: null },
      { ...profile, potential: null },
      { ...profile, fatigueBps: -1 },
      { ...profile, moraleBps: 10_001 },
      { ...profile, sessionsCompleted: 6 },
      { ...profile, attributes: { ...profile.attributes, BATTING: -1 } },
      { ...profile, potential: { ...profile.potential, BOWLING: profile.attributes.BOWLING - 1 } },
    ];
    for (const invalid of invalidProfiles) {
      expect(isValidPlayerDevelopmentState({
        ...valid, profiles: { "player-1": invalid },
      })).toBe(false);
    }
    expect(() => validatePlayerDevelopmentState({ ...valid, version: -1 } as PlayerDevelopmentState)).toThrow(/invalid/);
  });

  it("validates registration and training event history against player profiles", () => {
    const valid = registered();
    const event = valid.events[0]!;
    const invalidEvents = [
      null,
      { ...event, sequence: 3 },
      { ...event, playerId: "missing" },
      { ...event, detail: "" },
      { ...event, gainBps: -1 },
      { ...event, type: "UNKNOWN" },
      { ...event, focus: "BATTING" },
      { ...event, coachCandidateId: "coach" },
    ];
    for (const invalid of invalidEvents) {
      expect(isValidPlayerDevelopmentState({ ...valid, events: [invalid] })).toBe(false);
    }
    const trained = train(valid);
    expect(trained.accepted).toBe(true);
    if (!trained.accepted) return;
    const trainingEvent = trained.state.events[1]!;
    const invalidTrainingEvents = [
      { ...trainingEvent, focus: "UNKNOWN" },
      { ...trainingEvent, intensity: "UNKNOWN" },
      { ...trainingEvent, coachCandidateId: "" },
      { ...trainingEvent, coachRole: "UNKNOWN" },
    ];
    for (const invalid of invalidTrainingEvents) {
      expect(isValidPlayerDevelopmentState({ ...trained.state, events: [trained.state.events[0], invalid] })).toBe(false);
    }
    expect(isValidPlayerDevelopmentState({
      ...trained.state,
      profiles: { "player-1": { ...trained.state.profiles["player-1"]!, sessionsCompleted: 0 } },
    })).toBe(false);
    expect(isValidPlayerDevelopmentState({ ...valid, events: [] })).toBe(false);
    expect(isValidPlayerDevelopmentState({ ...valid, profiles: {} })).toBe(false);
  });

  it("rejects stale, unknown, invalid, exhausted and fatigued training requests", () => {
    const state = registered();
    expect(train(state, { expectedVersion: 99 })).toMatchObject({ accepted: false, code: "STALE_VERSION" });
    expect(train(state, { playerId: "missing" })).toMatchObject({ accepted: false, code: "UNKNOWN_PLAYER" });
    expect(train(state, { focus: "UNKNOWN" })).toMatchObject({ accepted: false, code: "INVALID_PLAN" });
    expect(train(state, { intensity: "EXTREME" })).toMatchObject({ accepted: false, code: "INVALID_PLAN" });
    expect(train(state, { coach: { candidateId: "", role: "BATTING_COACH", skillBps: 8_000 } }))
      .toMatchObject({ accepted: false, code: "INVALID_COACH" });
    expect(train(state, { coach: { candidateId: "coach", role: "UNKNOWN", skillBps: 8_000 } }))
      .toMatchObject({ accepted: false, code: "INVALID_COACH" });
    expect(train(state, { coach: { candidateId: "coach", role: "BATTING_COACH", skillBps: 10_001 } }))
      .toMatchObject({ accepted: false, code: "INVALID_COACH" });
    const exhausted = completeSessions(state, 5);
    expect(train(exhausted)).toMatchObject({ accepted: false, code: "SESSION_LIMIT_REACHED" });
    const fatigued = completeSessions(state, 4, "HIGH");
    expect(train(fatigued, { intensity: "HIGH" })).toMatchObject({ accepted: false, code: "PLAYER_TOO_FATIGUED" });
    const atPotential = {
      ...state,
      profiles: {
        ...state.profiles,
        "player-1": {
          ...state.profiles["player-1"]!,
          attributes: { ...state.profiles["player-1"]!.attributes, BATTING: state.profiles["player-1"]!.potential.BATTING },
        },
      },
    } as PlayerDevelopmentState;
    expect(train(atPotential)).toMatchObject({ accepted: false, code: "ATTRIBUTE_AT_POTENTIAL" });
  });

  it("applies deterministic coach-assisted training with bounded gains, fatigue and morale", () => {
    const state = registered();
    const coach = { candidateId: "coach-1", role: "BATTING_COACH" as const, skillBps: 9_000 };
    const first = train(state, { coach });
    const repeat = train(state, { coach });
    expect(first).toEqual(repeat);
    expect(first.accepted).toBe(true);
    if (!first.accepted) return;
    expect(first.gainBps).toBeGreaterThan(0);
    expect(first.state.version).toBe(2);
    expect(first.profile.sessionsCompleted).toBe(1);
    expect(first.profile.fatigueBps).toBe(1_200);
    expect(first.profile.moraleBps).toBe(6_550);
    expect(first.state.events[1]?.coachCandidateId).toBe("coach-1");
    expect(isValidPlayerDevelopmentState(first.state)).toBe(true);
  });

  it("supports no-coach and mismatched-coach plans across every focus and intensity", () => {
    let state = registered("ALL_ROUNDER");
    for (const focus of DEVELOPMENT_FOCI) {
      for (const intensity of TRAINING_INTENSITIES) {
        const profile = state.profiles["player-1"]!;
        if (profile.sessionsCompleted >= 5) break;
        const result = runTrainingSession(state, {
          playerId: "player-1", focus, intensity,
          coach: { candidateId: "coach-mismatch", role: "SCOUTING_LEAD", skillBps: 6_000 },
          expectedVersion: state.version,
        });
        expect(result.accepted).toBe(true);
        if (result.accepted) state = result.state;
      }
    }
    expect(isValidPlayerDevelopmentState(state)).toBe(true);
    const noCoach = train(registered(), { coach: undefined, intensity: "LOW" });
    expect(noCoach.accepted).toBe(true);
  });

  it("summarizes known profiles and returns null for unknown players", () => {
    const state = registered();
    expect(getPlayerDevelopmentSummary(state, "missing")).toBeNull();
    const summary = getPlayerDevelopmentSummary(state, "player-1");
    expect(summary).toMatchObject({ remainingSessions: 5, averageSkillBps: expect.any(Number) });
    expect(summary?.profile.source).toBe("SIMULATED");
  });
});
