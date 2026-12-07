import { createRandomSource, deriveSeed } from "./random";

export type TeamMemberKind = "PLAYER" | "STAFF";
export interface TeamMember {
  readonly id: string;
  readonly displayName: string;
  readonly kind: TeamMemberKind;
  readonly role: string;
  readonly moraleBps: number;
}
export interface TeamRelationship {
  readonly id: string;
  readonly memberAId: string;
  readonly memberBId: string;
  readonly chemistryBps: number;
  readonly trustBps: number;
  readonly tensionBps: number;
}
export interface TeamDynamicsEvent {
  readonly sequence: number;
  readonly type: "MEMBER_JOINED" | "TEAM_MEETING" | "MEDIATION";
  readonly memberIds: readonly string[];
  readonly relationshipId: string | null;
  readonly detail: string;
}
export interface TeamDynamicsState {
  readonly franchiseId: string;
  readonly seed: number;
  readonly version: number;
  readonly members: Readonly<Record<string, TeamMember>>;
  readonly relationships: Readonly<Record<string, TeamRelationship>>;
  readonly teamMeetingUsed: boolean;
  readonly mediatedRelationshipIds: readonly string[];
  readonly events: readonly TeamDynamicsEvent[];
}
export type TeamDynamicsFailureCode =
  | "STALE_VERSION"
  | "NO_TEAM_MEMBERS"
  | "TEAM_MEETING_ALREADY_USED"
  | "UNKNOWN_RELATIONSHIP"
  | "RELATIONSHIP_ALREADY_MEDIATED"
  | "DUPLICATE_MEMBER"
  | "INVALID_MEMBER";
export type TeamDynamicsResult =
  | { readonly accepted: true; readonly state: TeamDynamicsState }
  | { readonly accepted: false; readonly state: TeamDynamicsState; readonly code: TeamDynamicsFailureCode; readonly message: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isSafeIntegerAtLeast = (value: unknown, minimum: number): value is number =>
  Number.isSafeInteger(value) && Number(value) >= minimum;
const isBps = (value: unknown): value is number =>
  isSafeIntegerAtLeast(value, 0) && Number(value) <= 10_000;

function relationshipId(memberAId: string, memberBId: string): string {
  return [memberAId, memberBId].sort().join("::");
}
function clampBps(value: number): number {
  return Math.max(0, Math.min(10_000, Math.round(value)));
}

export function isValidTeamDynamicsState(value: unknown): value is TeamDynamicsState {
  if (!isRecord(value) || typeof value.franchiseId !== "string" || !value.franchiseId.trim() ||
      !isSafeIntegerAtLeast(value.seed, 0) || Number(value.seed) > 0xffff_ffff ||
      !isSafeIntegerAtLeast(value.version, 0) || !isRecord(value.members) ||
      !isRecord(value.relationships) || typeof value.teamMeetingUsed !== "boolean" ||
      !Array.isArray(value.mediatedRelationshipIds) || !Array.isArray(value.events)) return false;

  const members = value.members as Record<string, unknown>;
  const relationships = value.relationships as Record<string, unknown>;
  for (const [id, raw] of Object.entries(members)) {
    if (!isRecord(raw) || raw.id !== id || typeof raw.displayName !== "string" || !raw.displayName.trim() ||
        (raw.kind !== "PLAYER" && raw.kind !== "STAFF") ||
        typeof raw.role !== "string" || !raw.role.trim() || !isBps(raw.moraleBps)) return false;
  }

  for (const [id, raw] of Object.entries(relationships)) {
    if (!isRecord(raw) || raw.id !== id || typeof raw.memberAId !== "string" ||
        typeof raw.memberBId !== "string" || raw.memberAId === raw.memberBId ||
        !Object.hasOwn(members, raw.memberAId) || !Object.hasOwn(members, raw.memberBId) ||
        id !== relationshipId(raw.memberAId, raw.memberBId) ||
        !isBps(raw.chemistryBps) || !isBps(raw.trustBps) || !isBps(raw.tensionBps)) return false;
  }

  const mediatedIds = value.mediatedRelationshipIds as unknown[];
  if (mediatedIds.some((id) => typeof id !== "string" || !Object.hasOwn(relationships, id)) ||
      new Set(mediatedIds).size !== mediatedIds.length) return false;

  let meetingCount = 0;
  const eventMediations = new Set<string>();
  for (let index = 0; index < value.events.length; index += 1) {
    const raw = value.events[index];
    if (!isRecord(raw) || raw.sequence !== index + 1 ||
        !["MEMBER_JOINED", "TEAM_MEETING", "MEDIATION"].includes(String(raw.type)) ||
        !Array.isArray(raw.memberIds) || raw.memberIds.length === 0 ||
        raw.memberIds.some((id) => typeof id !== "string" || !Object.hasOwn(members, id)) ||
        new Set(raw.memberIds).size !== raw.memberIds.length ||
        typeof raw.detail !== "string" || !raw.detail.trim()) return false;
    if (raw.type === "MEMBER_JOINED" && (raw.memberIds.length !== 1 || raw.relationshipId !== null)) return false;
    if (raw.type === "TEAM_MEETING") {
      meetingCount += 1;
      // Membership is a historical snapshot: players and staff may join after this meeting.
      if (raw.relationshipId !== null) return false;
    }
    if (raw.type === "MEDIATION") {
      if (typeof raw.relationshipId !== "string" || !Object.hasOwn(relationships, raw.relationshipId) ||
          raw.memberIds.length !== 2) return false;
      eventMediations.add(raw.relationshipId);
    }
  }
  if (meetingCount > 1 || value.teamMeetingUsed !== (meetingCount === 1)) return false;
  if (eventMediations.size !== mediatedIds.length || mediatedIds.some((id) => !eventMediations.has(String(id)))) return false;
  return true;
}

export function validateTeamDynamicsState(state: TeamDynamicsState): void {
  if (!isValidTeamDynamicsState(state)) throw new Error("Team dynamics state is invalid");
}

export function createTeamDynamicsState(seed: number, franchiseId: string): TeamDynamicsState {
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffff_ffff) {
    throw new Error("team dynamics seed must be an unsigned 32-bit integer");
  }
  if (typeof franchiseId !== "string" || !franchiseId.trim()) throw new Error("franchiseId is required");
  return {
    franchiseId, seed, version: 0,
    members: Object.create(null) as Record<string, TeamMember>,
    relationships: Object.create(null) as Record<string, TeamRelationship>,
    teamMeetingUsed: false, mediatedRelationshipIds: [], events: [],
  };
}

function reject(state: TeamDynamicsState, code: TeamDynamicsFailureCode, message: string): TeamDynamicsResult {
  return { accepted: false, state, code, message };
}

export function registerTeamMember(
  state: TeamDynamicsState,
  member: Omit<TeamMember, "moraleBps"> & { readonly initialMoraleBps: number },
): TeamDynamicsResult {
  validateTeamDynamicsState(state);
  if (typeof member.id !== "string" || !member.id.trim() ||
      typeof member.displayName !== "string" || !member.displayName.trim() ||
      (member.kind !== "PLAYER" && member.kind !== "STAFF") ||
      typeof member.role !== "string" || !member.role.trim() || !isBps(member.initialMoraleBps)) {
    return reject(state, "INVALID_MEMBER", "Team member identity, role, kind or starting morale is invalid");
  }
  if (Object.hasOwn(state.members, member.id)) return reject(state, "DUPLICATE_MEMBER", "Team member is already registered");
  const nextMembers = {
    ...state.members,
    [member.id]: {
      id: member.id, displayName: member.displayName, kind: member.kind,
      role: member.role, moraleBps: member.initialMoraleBps,
    },
  };
  const nextRelationships: Record<string, TeamRelationship> = { ...state.relationships };
  for (const existing of Object.values(state.members)) {
    const id = relationshipId(existing.id, member.id);
    const random = createRandomSource(deriveSeed(state.seed, "team-relationship", id));
    nextRelationships[id] = {
      id,
      memberAId: [existing.id, member.id].sort()[0]!,
      memberBId: [existing.id, member.id].sort()[1]!,
      chemistryBps: 4_500 + Math.floor(random.next() * 2_000),
      trustBps: 4_500 + Math.floor(random.next() * 2_000),
      tensionBps: 1_000 + Math.floor(random.next() * 2_000),
    };
  }
  const next: TeamDynamicsState = {
    ...state,
    version: state.version + 1,
    members: nextMembers,
    relationships: nextRelationships,
    events: [...state.events, {
      sequence: state.events.length + 1,
      type: "MEMBER_JOINED",
      memberIds: [member.id],
      relationshipId: null,
      detail: member.displayName + " joined the franchise as " + member.role + "; relationship baselines are simulated assumptions",
    }],
  };
  validateTeamDynamicsState(next);
  return { accepted: true, state: next };
}


export function hydrateTeamDynamicsState(
  seed: number,
  franchiseId: string,
  initialMembers: readonly (Omit<TeamMember, "moraleBps"> & { readonly initialMoraleBps: number })[],
): TeamDynamicsState {
  let state = createTeamDynamicsState(seed, franchiseId);
  for (const member of initialMembers) {
    const result = registerTeamMember(state, member);
    if (!result.accepted) throw new Error("Could not hydrate team dynamics member: " + result.message);
    state = result.state;
  }
  return state;
}

export function runTeamMeeting(state: TeamDynamicsState, expectedVersion: number): TeamDynamicsResult {
  validateTeamDynamicsState(state);
  if (!Number.isSafeInteger(expectedVersion) || expectedVersion !== state.version) {
    return reject(state, "STALE_VERSION", "Team dynamics changed; refresh before holding a meeting");
  }
  if (state.teamMeetingUsed) return reject(state, "TEAM_MEETING_ALREADY_USED", "The team meeting has already been held in this career state");
  const memberIds = Object.keys(state.members);
  if (memberIds.length === 0) return reject(state, "NO_TEAM_MEMBERS", "Add players or staff before holding a team meeting");
  const members = Object.fromEntries(Object.values(state.members).map((member) => [
    member.id, { ...member, moraleBps: clampBps(member.moraleBps + 300) },
  ]));
  const relationships = Object.fromEntries(Object.values(state.relationships).map((relationship) => [
    relationship.id, {
      ...relationship,
      trustBps: clampBps(relationship.trustBps + 200),
      tensionBps: clampBps(relationship.tensionBps - 200),
    },
  ]));
  const next: TeamDynamicsState = {
    ...state,
    version: state.version + 1,
    members,
    relationships,
    teamMeetingUsed: true,
    events: [...state.events, {
      sequence: state.events.length + 1,
      type: "TEAM_MEETING",
      memberIds,
      relationshipId: null,
      detail: "Team meeting improved morale and trust across the group",
    }],
  };
  validateTeamDynamicsState(next);
  return { accepted: true, state: next };
}

export function mediateRelationship(
  state: TeamDynamicsState,
  relationshipIdToMediate: string,
  expectedVersion: number,
): TeamDynamicsResult {
  validateTeamDynamicsState(state);
  if (!Number.isSafeInteger(expectedVersion) || expectedVersion !== state.version) {
    return reject(state, "STALE_VERSION", "Team dynamics changed; refresh before mediation");
  }
  const relationship = state.relationships[relationshipIdToMediate];
  if (!relationship) return reject(state, "UNKNOWN_RELATIONSHIP", "Team relationship does not exist");
  if (state.mediatedRelationshipIds.includes(relationshipIdToMediate)) {
    return reject(state, "RELATIONSHIP_ALREADY_MEDIATED", "This relationship has already received mediation this season");
  }
  const members = {
    ...state.members,
    [relationship.memberAId]: {
      ...state.members[relationship.memberAId]!,
      moraleBps: clampBps(state.members[relationship.memberAId]!.moraleBps + 150),
    },
    [relationship.memberBId]: {
      ...state.members[relationship.memberBId]!,
      moraleBps: clampBps(state.members[relationship.memberBId]!.moraleBps + 150),
    },
  };
  const relationships = {
    ...state.relationships,
    [relationship.id]: {
      ...relationship,
      chemistryBps: clampBps(relationship.chemistryBps + 100),
      trustBps: clampBps(relationship.trustBps + 500),
      tensionBps: clampBps(relationship.tensionBps - 600),
    },
  };
  const next: TeamDynamicsState = {
    ...state,
    version: state.version + 1,
    members,
    relationships,
    mediatedRelationshipIds: [...state.mediatedRelationshipIds, relationship.id],
    events: [...state.events, {
      sequence: state.events.length + 1,
      type: "MEDIATION",
      memberIds: [relationship.memberAId, relationship.memberBId],
      relationshipId: relationship.id,
      detail: "Mediation improved trust and reduced tension between " +
        members[relationship.memberAId]!.displayName + " and " + members[relationship.memberBId]!.displayName,
    }],
  };
  validateTeamDynamicsState(next);
  return { accepted: true, state: next };
}

export function getTeamDynamicsSummary(state: TeamDynamicsState): {
  readonly memberCount: number;
  readonly relationshipCount: number;
  readonly averageMoraleBps: number | null;
  readonly averageChemistryBps: number | null;
  readonly averageTrustBps: number | null;
  readonly averageTensionBps: number | null;
  readonly teamMeetingAvailable: boolean;
  readonly unmediatedRelationshipCount: number;
} {
  validateTeamDynamicsState(state);
  const average = (values: number[]): number | null =>
    values.length === 0 ? null : Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
  return {
    memberCount: Object.keys(state.members).length,
    relationshipCount: Object.keys(state.relationships).length,
    averageMoraleBps: average(Object.values(state.members).map((member) => member.moraleBps)),
    averageChemistryBps: average(Object.values(state.relationships).map((relationship) => relationship.chemistryBps)),
    averageTrustBps: average(Object.values(state.relationships).map((relationship) => relationship.trustBps)),
    averageTensionBps: average(Object.values(state.relationships).map((relationship) => relationship.tensionBps)),
    teamMeetingAvailable: !state.teamMeetingUsed && Object.keys(state.members).length > 0,
    unmediatedRelationshipCount: Object.keys(state.relationships).filter((id) => !state.mediatedRelationshipIds.includes(id)).length,
  };
}
