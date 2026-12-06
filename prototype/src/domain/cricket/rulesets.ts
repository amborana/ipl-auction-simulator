/**
 * Competition rules are explicit data, not assumptions embedded in match logic.
 * The IPL 2026 profile records the competition conditions for that season.
 * It is intentionally not reused for other IPL seasons or ICC competitions.
 */
export type CricketFormat = "T20" | "ODI" | "TEST";

export interface CricketRuleset {
  readonly id: string;
  readonly competition: string;
  readonly season: number;
  readonly format: CricketFormat;
  readonly lawCode: string;
  readonly playingConditions: string;
  readonly scheduledOversPerInnings: number;
  readonly ballsPerOver: number;
  readonly maxOversPerBowler: number;
  readonly powerplayOvers: number;
  readonly maxFastShortPitchedDeliveriesPerOver: number;
  readonly sources: readonly string[];
}

export const IPL_MEN_2026: CricketRuleset = Object.freeze({
  id: "ipl-men-2026",
  competition: "Indian Premier League",
  season: 2026,
  format: "T20",
  // IPL 2026 was played before the MCC 4th edition took effect on 1 Oct 2026.
  lawCode: "MCC 2017 Code, 3rd Edition (2022)",
  playingConditions: "TATA IPL 2026 Match Playing Conditions",
  scheduledOversPerInnings: 20,
  ballsPerOver: 6,
  maxOversPerBowler: 4,
  powerplayOvers: 6,
  maxFastShortPitchedDeliveriesPerOver: 2,
  sources: Object.freeze([
    "https://documents.iplt20.com/bcci/documents/1774265031558_TATA_IPL_2026_Match_Playing_Conditions.pdf",
    "https://www.lords.org/mcc/about-the-laws-of-cricket",
  ]),
});

const RULESETS: Readonly<Record<string, CricketRuleset>> = Object.freeze({
  [IPL_MEN_2026.id]: IPL_MEN_2026,
});

export function getCricketRuleset(id: string): CricketRuleset {
  const ruleset = Object.hasOwn(RULESETS, id) ? RULESETS[id] : undefined;
  if (!ruleset) throw new Error("Unknown cricket ruleset: " + id);
  return ruleset;
}

export function formatCricketOvers(legalBalls: number, ruleset: CricketRuleset): string {
  assertNonNegativeSafeInteger(legalBalls, "legalBalls");
  assertPositiveSafeInteger(ruleset.ballsPerOver, "ruleset.ballsPerOver");
  return String(Math.floor(legalBalls / ruleset.ballsPerOver)) + "." + String(legalBalls % ruleset.ballsPerOver);
}

export function isLegalDelivery(delivery: { readonly isNoBall?: boolean; readonly isWide?: boolean }): boolean {
  return delivery.isNoBall !== true && delivery.isWide !== true;
}

export function countsAsBallFaced(delivery: { readonly isWide?: boolean }): boolean {
  // A no-ball counts as a ball faced; a wide does not.
  return delivery.isWide !== true;
}

export function assertNonNegativeSafeInteger(value: number, field: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(field + " must be a non-negative safe integer");
  }
}

function assertPositiveSafeInteger(value: number, field: string): void {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(field + " must be a positive safe integer");
  }
}
