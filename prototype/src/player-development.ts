import { createRandomSource, deriveSeed } from "./random";
import { STAFF_ROLES, type StaffRole } from "./staff-management";

export const DEVELOPMENT_FOCI = ["BATTING", "BOWLING", "FIELDING", "FITNESS", "MENTAL"] as const;
export type DevelopmentFocus = typeof DEVELOPMENT_FOCI[number];
export const TRAINING_INTENSITIES = ["LOW", "BALANCED", "HIGH"] as const;
export type TrainingIntensity = typeof TRAINING_INTENSITIES[number];

export interface DevelopmentAttributes {
  readonly BATTING: number;
  readonly BOWLING: number;
  readonly FIELDING: number;
  readonly FITNESS: number;
  readonly MENTAL: number;
}
export interface PlayerDevelopmentProfile {
  readonly playerId: string;
  readonly role: string;
  readonly source: "SIMULATED";
  readonly attributes: DevelopmentAttributes;
  readonly potential: DevelopmentAttributes;
  readonly fatigueBps: number;
  readonly moraleBps: number;
  readonly sessionsCompleted: number;
}
export interface DevelopmentEvent {
  readonly sequence: number;
  readonly type: "PLAYER_REGISTERED" | "TRAINING_COMPLETED";
  readonly playerId: string;
  readonly focus: DevelopmentFocus | null;
  readonly intensity: TrainingIntensity | null;
  readonly coachCandidateId: string | null;
  readonly coachRole: StaffRole | null;
  readonly gainBps: number;
  readonly detail: string;
}
export interface PlayerDevelopmentState {
  readonly franchiseId: string;
  readonly seed: number;
  readonly version: number;
  readonly profiles: Readonly<Record<string, PlayerDevelopmentProfile>>;
  readonly events: readonly DevelopmentEvent[];
}
export interface TrainingCoach {
  readonly candidateId: string;
  readonly role: StaffRole;
  readonly skillBps: number;
}
export interface TrainingCommand {
  readonly playerId: string;
  readonly focus: DevelopmentFocus;
  readonly intensity: TrainingIntensity;
  readonly coach?: TrainingCoach;
  readonly expectedVersion: number;
}
export type DevelopmentFailureCode =
  | "STALE_VERSION"
  | "UNKNOWN_PLAYER"
  | "PLAYER_ALREADY_REGISTERED"
  | "INVALID_PLAYER"
  | "INVALID_PLAN"
  | "INVALID_COACH"
  | "SESSION_LIMIT_REACHED"
  | "PLAYER_TOO_FATIGUED"
  | "ATTRIBUTE_AT_POTENTIAL";
export type DevelopmentResult =
  | { readonly accepted: true; readonly state: PlayerDevelopmentState; readonly profile: PlayerDevelopmentProfile; readonly gainBps: number }
  | { readonly accepted: false; readonly state: PlayerDevelopmentState; readonly code: DevelopmentFailureCode; readonly message: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isSafeIntegerAtLeast = (value: unknown, minimum: number): value is number =>
  Number.isSafeInteger(value) && Number(value) >= minimum;
const isBps = (value: unknown): value is number =>
  isSafeIntegerAtLeast(value, 0) && Number(value) <= 10_000;
const isFocus = (value: string): value is DevelopmentFocus =>
  (DEVELOPMENT_FOCI as readonly string[]).includes(value);
const isIntensity = (value: string): value is TrainingIntensity =>
  (TRAINING_INTENSITIES as readonly string[]).includes(value);
const isStaffRole = (value: string): value is StaffRole =>
  (STAFF_ROLES as readonly string[]).includes(value);

function attributesForRole(role: string, random: () => number): DevelopmentAttributes {
  const range: Record<"BATTING" | "BOWLING" | "FIELDING", readonly [number, number]> = role === "BATTER"
    ? { BATTING: [5_800, 8_000], BOWLING: [2_000, 4_500], FIELDING: [4_500, 7_000] }
    : role === "BOWLER"
      ? { BATTING: [2_000, 4_500], BOWLING: [5_800, 8_000], FIELDING: [4_500, 7_000] }
      : role === "WICKET_KEEPER"
        ? { BATTING: [4_500, 7_000], BOWLING: [1_000, 3_000], FIELDING: [6_000, 8_500] }
        : { BATTING: [4_500, 7_000], BOWLING: [4_000, 7_000], FIELDING: [4_500, 7_000] };
  const value = (key: "BATTING" | "BOWLING" | "FIELDING") =>
    range[key][0] + Math.floor(random() * (range[key][1] - range[key][0] + 1));
  return {
    BATTING: value("BATTING"),
    BOWLING: value("BOWLING"),
    FIELDING: value("FIELDING"),
    FITNESS: 4_500 + Math.floor(random() * 2_501),
    MENTAL: 4_500 + Math.floor(random() * 2_501),
  };
}

export function isValidPlayerDevelopmentState(value: unknown): value is PlayerDevelopmentState {
  if (!isRecord(value) || typeof value.franchiseId !== "string" || !value.franchiseId.trim() ||
      !isSafeIntegerAtLeast(value.seed, 0) || Number(value.seed) > 0xffff_ffff ||
      !isSafeIntegerAtLeast(value.version, 0) || !isRecord(value.profiles) || !Array.isArray(value.events)) return false;
  const profiles = value.profiles as Record<string, unknown>;
  const trainingCounts = new Map<string, number>();
  const registered = new Set<string>();
  for (const [id, raw] of Object.entries(profiles)) {
    if (!isRecord(raw) || raw.playerId !== id || typeof raw.role !== "string" || !raw.role.trim() ||
        raw.source !== "SIMULATED" || !isRecord(raw.attributes) || !isRecord(raw.potential) ||
        !isBps(raw.fatigueBps) || !isBps(raw.moraleBps) ||
        !isSafeIntegerAtLeast(raw.sessionsCompleted, 0) || Number(raw.sessionsCompleted) > 5) return false;
    for (const focus of DEVELOPMENT_FOCI) {
      if (!isBps(raw.attributes[focus]) || !isBps(raw.potential[focus]) ||
          Number(raw.potential[focus]) < Number(raw.attributes[focus])) return false;
    }
  }
  for (let index = 0; index < value.events.length; index += 1) {
    const raw = value.events[index];
    if (!isRecord(raw) || raw.sequence !== index + 1 || typeof raw.playerId !== "string" ||
        !Object.hasOwn(profiles, raw.playerId) || typeof raw.detail !== "string" || !raw.detail.trim() ||
        !isSafeIntegerAtLeast(raw.gainBps, 0)) return false;
    if (raw.type === "PLAYER_REGISTERED") {
      if (registered.has(raw.playerId) || raw.focus !== null || raw.intensity !== null ||
          raw.coachCandidateId !== null || raw.coachRole !== null || raw.gainBps !== 0) return false;
      registered.add(raw.playerId);
    } else if (raw.type === "TRAINING_COMPLETED") {
      if (typeof raw.focus !== "string" || !isFocus(raw.focus) ||
          typeof raw.intensity !== "string" || !isIntensity(raw.intensity) ||
          (raw.coachCandidateId !== null && (typeof raw.coachCandidateId !== "string" || !raw.coachCandidateId.trim())) ||
          (raw.coachRole !== null && (typeof raw.coachRole !== "string" || !isStaffRole(raw.coachRole)))) return false;
      trainingCounts.set(raw.playerId, (trainingCounts.get(raw.playerId) ?? 0) + 1);
    } else return false;
  }
  if (registered.size !== Object.keys(profiles).length) return false;
  for (const [id, raw] of Object.entries(profiles)) {
    if ((trainingCounts.get(id) ?? 0) !== Number((raw as Record<string, unknown>).sessionsCompleted)) return false;
  }
  return true;
}

export function validatePlayerDevelopmentState(state: PlayerDevelopmentState): void {
  if (!isValidPlayerDevelopmentState(state)) throw new Error("Player development state is invalid");
}

export function createPlayerDevelopmentState(seed: number, franchiseId: string): PlayerDevelopmentState {
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffff_ffff) {
    throw new Error("development seed must be an unsigned 32-bit integer");
  }
  if (typeof franchiseId !== "string" || !franchiseId.trim()) throw new Error("franchiseId is required");
  return {
    franchiseId, seed, version: 0,
    profiles: Object.create(null) as Record<string, PlayerDevelopmentProfile>,
    events: [],
  };
}

function reject(state: PlayerDevelopmentState, code: DevelopmentFailureCode, message: string): DevelopmentResult {
  return { accepted: false, state, code, message };
}

export function registerPlayerDevelopment(
  state: PlayerDevelopmentState,
  player: { readonly id: string; readonly role: string },
): DevelopmentResult {
  validatePlayerDevelopmentState(state);
  if (typeof player.id !== "string" || !player.id.trim() ||
      typeof player.role !== "string" || !player.role.trim()) {
    return reject(state, "INVALID_PLAYER", "Player identity and role are required for development");
  }
  if (Object.hasOwn(state.profiles, player.id)) {
    return reject(state, "PLAYER_ALREADY_REGISTERED", "Player already has a development profile");
  }
  const random = createRandomSource(deriveSeed(state.seed, "player-development", player.id));
  const attributes = attributesForRole(player.role, () => random.next());
  const potential = Object.fromEntries(DEVELOPMENT_FOCI.map((focus) => [
    focus, Math.min(10_000, attributes[focus] + 500 + Math.floor(random.next() * 2_001)),
  ])) as unknown as DevelopmentAttributes;
  const profile: PlayerDevelopmentProfile = {
    playerId: player.id, role: player.role, source: "SIMULATED",
    attributes, potential, fatigueBps: 0, moraleBps: 6_500, sessionsCompleted: 0,
  };
  const next: PlayerDevelopmentState = {
    ...state,
    version: state.version + 1,
    profiles: { ...state.profiles, [player.id]: profile },
    events: [...state.events, {
      sequence: state.events.length + 1, type: "PLAYER_REGISTERED", playerId: player.id,
      focus: null, intensity: null, coachCandidateId: null, coachRole: null, gainBps: 0,
      detail: "A simulated development profile was created for " + player.id,
    }],
  };
  validatePlayerDevelopmentState(next);
  return { accepted: true, state: next, profile, gainBps: 0 };
}


export function hydratePlayerDevelopmentState(
  seed: number,
  franchiseId: string,
  players: readonly { readonly id: string; readonly role: string }[],
): PlayerDevelopmentState {
  let state = createPlayerDevelopmentState(seed, franchiseId);
  for (const player of players) {
    const result = registerPlayerDevelopment(state, player);
    if (!result.accepted) throw new Error("Could not hydrate player development: " + result.message);
    state = result.state;
  }
  return state;
}

const BASE_GAINS: Readonly<Record<TrainingIntensity, number>> = { LOW: 75, BALANCED: 150, HIGH: 250 };
const FATIGUE_GAINS: Readonly<Record<TrainingIntensity, number>> = { LOW: 500, BALANCED: 1_200, HIGH: 2_500 };
const MORALE_GAINS: Readonly<Record<TrainingIntensity, number>> = { LOW: 100, BALANCED: 50, HIGH: -200 };
const COACH_FOCUS: Readonly<Record<DevelopmentFocus, StaffRole>> = {
  BATTING: "BATTING_COACH",
  BOWLING: "BOWLING_COACH",
  FIELDING: "FIELDING_COACH",
  FITNESS: "FIELDING_COACH",
  MENTAL: "ANALYST",
};

function clampBps(value: number): number {
  return Math.max(0, Math.min(10_000, Math.round(value)));
}

export function runTrainingSession(state: PlayerDevelopmentState, command: TrainingCommand): DevelopmentResult {
  validatePlayerDevelopmentState(state);
  if (!Number.isSafeInteger(command.expectedVersion) || command.expectedVersion !== state.version) {
    return reject(state, "STALE_VERSION", "Development state changed; refresh before training");
  }
  const profile = state.profiles[command.playerId];
  if (!profile) return reject(state, "UNKNOWN_PLAYER", "Player is not registered for development");
  if (!isFocus(command.focus) || !isIntensity(command.intensity)) {
    return reject(state, "INVALID_PLAN", "Choose a supported training focus and intensity");
  }
  if (command.coach && (
    typeof command.coach.candidateId !== "string" || !command.coach.candidateId.trim() ||
    !isStaffRole(command.coach.role) || !isBps(command.coach.skillBps)
  )) return reject(state, "INVALID_COACH", "Assigned coach profile is invalid");
  if (profile.sessionsCompleted >= 5) return reject(state, "SESSION_LIMIT_REACHED", "Player has completed the five-session development plan");
  if (profile.fatigueBps >= 9_000) return reject(state, "PLAYER_TOO_FATIGUED", "Player needs recovery before another training session");
  if (profile.attributes[command.focus] >= profile.potential[command.focus]) {
    return reject(state, "ATTRIBUTE_AT_POTENTIAL", "This attribute has reached its simulated development potential");
  }
  const coachBonus = command.coach
    ? Math.max(0, Math.floor((command.coach.skillBps - 5_000) / 100)) *
      (command.coach.role === COACH_FOCUS[command.focus] ? 1 : 0.5)
    : 0;
  const random = createRandomSource(deriveSeed(
    state.seed, "training-session", command.playerId, String(profile.sessionsCompleted),
    command.focus, command.intensity, command.coach?.candidateId ?? "no-coach",
  ));
  const variation = Math.floor(random.next() * 41) - 20;
  const proposedGain = Math.max(1, BASE_GAINS[command.intensity] + coachBonus + variation);
  const nextAttribute = Math.min(profile.potential[command.focus], profile.attributes[command.focus] + proposedGain);
  const gainBps = nextAttribute - profile.attributes[command.focus];
  const nextProfile: PlayerDevelopmentProfile = {
    ...profile,
    attributes: { ...profile.attributes, [command.focus]: nextAttribute },
    fatigueBps: clampBps(profile.fatigueBps + FATIGUE_GAINS[command.intensity]),
    moraleBps: clampBps(profile.moraleBps + MORALE_GAINS[command.intensity]),
    sessionsCompleted: profile.sessionsCompleted + 1,
  };
  const next: PlayerDevelopmentState = {
    ...state,
    version: state.version + 1,
    profiles: { ...state.profiles, [command.playerId]: nextProfile },
    events: [...state.events, {
      sequence: state.events.length + 1, type: "TRAINING_COMPLETED", playerId: command.playerId,
      focus: command.focus, intensity: command.intensity,
      coachCandidateId: command.coach?.candidateId ?? null,
      coachRole: command.coach?.role ?? null,
      gainBps,
      detail: command.intensity + " " + command.focus.toLowerCase() + " session added " + gainBps +
        " basis points for " + command.playerId,
    }],
  };
  validatePlayerDevelopmentState(next);
  return { accepted: true, state: next, profile: nextProfile, gainBps };
}

export function getPlayerDevelopmentSummary(state: PlayerDevelopmentState, playerId: string): {
  readonly profile: PlayerDevelopmentProfile;
  readonly remainingSessions: number;
  readonly averageSkillBps: number;
} | null {
  validatePlayerDevelopmentState(state);
  const profile = state.profiles[playerId];
  if (!profile) return null;
  const averageSkillBps = Math.round(DEVELOPMENT_FOCI.reduce((sum, focus) => sum + profile.attributes[focus], 0) / DEVELOPMENT_FOCI.length);
  return { profile, remainingSessions: 5 - profile.sessionsCompleted, averageSkillBps };
}
