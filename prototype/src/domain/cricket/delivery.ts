import { assertNonNegativeSafeInteger, countsAsBallFaced, isLegalDelivery } from "./rulesets";

export type DismissalKind =
  | "bowled"
  | "caught"
  | "lbw"
  | "stumped"
  | "run out"
  | "hit wicket"
  | "retired hurt"
  | "retired out"
  | "obstructing the field"
  | "hit the ball twice"
  | "timed out"
;

export interface DeliveryExtras {
  readonly wides?: number;
  readonly noBalls?: number;
  readonly byes?: number;
  readonly legByes?: number;
  readonly penaltyRunsToBattingSide?: number;
  readonly penaltyRunsToFieldingSide?: number;
}

export interface DeliveryWicket {
  readonly kind: DismissalKind;
  readonly playerOut: string;
}

export interface DeliveryInput {
  readonly batterRuns: number;
  readonly extras?: DeliveryExtras;
  readonly wickets?: readonly DeliveryWicket[];
}

export interface DeliveryScore {
  readonly batterRuns: number;
  readonly extras: Required<DeliveryExtras>;
  readonly battingTeamRuns: number;
  readonly fieldingTeamPenaltyRuns: number;
  readonly legalBalls: number;
  readonly batterBallsFaced: number;
  readonly bowlerRunsConceded: number;
  readonly wicketsLost: number;
  readonly bowlerWickets: number;
  readonly wickets: readonly DeliveryWicket[];
}

const BOWLER_CREDITED_DISMISSALS: ReadonlySet<DismissalKind> = new Set([
  "bowled",
  "caught",
  "lbw",
  "stumped",
  "hit wicket",
]);

const NON_WICKET_RETIREMENTS: ReadonlySet<DismissalKind> = new Set(["retired hurt"]);
const KNOWN_DISMISSAL_KINDS: ReadonlySet<string> = new Set([
  "bowled", "caught", "lbw", "stumped", "run out", "hit wicket",
  "retired hurt", "retired out", "obstructing the field",
  "hit the ball twice", "timed out",
]);

function assertKnownDismissalKind(kind: unknown): asserts kind is DismissalKind {
  if (typeof kind !== "string" || !KNOWN_DISMISSAL_KINDS.has(kind)) {
    throw new Error("Unknown dismissal kind");
  }
}

function addSafeRuns(...values: readonly number[]): number {
  let total = 0;
  for (const value of values) {
    total += value;
    if (!Number.isSafeInteger(total)) throw new Error("delivery run total exceeds the safe integer range");
  }
  return total;
}

const ZERO_EXTRAS: Required<DeliveryExtras> = {
  wides: 0,
  noBalls: 0,
  byes: 0,
  legByes: 0,
  penaltyRunsToBattingSide: 0,
  penaltyRunsToFieldingSide: 0,
};

export function isBowlerCreditedDismissal(kind: DismissalKind): boolean {
  assertKnownDismissalKind(kind);
  return BOWLER_CREDITED_DISMISSALS.has(kind);
}

export function isDismissal(kind: DismissalKind): boolean {
  assertKnownDismissalKind(kind);
  return !NON_WICKET_RETIREMENTS.has(kind);
}

/**
 * Scores one adjudicated delivery. This function does not decide whether an
 * umpire should call no-ball, wide, dead ball, or a dismissal: those decisions
 * require contextual match state and are handled by later rules-engine layers.
 */
export function scoreDelivery(input: DeliveryInput): DeliveryScore {
  assertNonNegativeSafeInteger(input.batterRuns, "batterRuns");
  const extras: Required<DeliveryExtras> = { ...ZERO_EXTRAS, ...input.extras };

  for (const [field, value] of Object.entries(extras)) {
    assertNonNegativeSafeInteger(value, "extras." + field);
  }

  if (extras.wides > 0 && extras.noBalls > 0) {
    throw new Error("A delivery cannot be recorded as both a wide and a no-ball");
  }
  if (extras.wides > 0 && input.batterRuns > 0) {
    throw new Error("A wide cannot also be credited with batter runs");
  }
  if (extras.wides > 0 && (extras.byes > 0 || extras.legByes > 0)) {
    throw new Error("A wide cannot also be recorded with byes or leg-byes");
  }
  if (extras.byes > 0 && extras.legByes > 0) {
    throw new Error("A delivery cannot be recorded as both byes and leg-byes");
  }

  const wickets = input.wickets ?? [];
  for (const wicket of wickets) {
    if (!wicket || typeof wicket !== "object") throw new Error("wicket must be an object");
    assertKnownDismissalKind(wicket.kind);
    if (typeof wicket.playerOut !== "string" || !wicket.playerOut.trim()) {
      throw new Error("wicket.playerOut must be a non-empty string");
    }
  }

  const isNoBall = extras.noBalls > 0;
  const isWide = extras.wides > 0;
  const battingTeamRuns = addSafeRuns(
    input.batterRuns, extras.wides, extras.noBalls, extras.byes, extras.legByes, extras.penaltyRunsToBattingSide,
  );
  const bowlerRunsConceded = addSafeRuns(input.batterRuns, extras.wides, extras.noBalls);
  const wicketsLost = wickets.filter((wicket) => isDismissal(wicket.kind)).length;
  const bowlerWickets = wickets.filter((wicket) => isBowlerCreditedDismissal(wicket.kind)).length;

  return {
    batterRuns: input.batterRuns,
    extras,
    battingTeamRuns,
    fieldingTeamPenaltyRuns: extras.penaltyRunsToFieldingSide,
    legalBalls: isLegalDelivery({ isNoBall, isWide }) ? 1 : 0,
    batterBallsFaced: countsAsBallFaced({ isWide }) ? 1 : 0,
    bowlerRunsConceded,
    wicketsLost,
    bowlerWickets,
    wickets: wickets.map((wicket) => ({ ...wicket })),
  };
}
