/** Cricket scoring helpers shared by the Cricsheet importer and regression tests. */
export function isLegalBowlingDelivery(extras = {}) {
  return Number(extras.wides ?? 0) === 0 &&
    Number(extras.noballs ?? extras.no_balls ?? 0) === 0;
}

/** A batter is charged a ball faced for every delivery except a wide. */
export function countsAsBallFaced(extras = {}) {
  return Number(extras.wides ?? 0) === 0;
}

/** Cricket overs notation is completed overs plus remaining legal balls, not a decimal. */
export function formatCricketOvers(legalBalls) {
  if (!Number.isSafeInteger(legalBalls) || legalBalls < 0) {
    throw new RangeError("Legal balls must be a non-negative safe integer");
  }
  return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
}

const BOWLER_CREDIT_DISMISSALS = new Set([
  "bowled",
  "caught",
  "caught and bowled",
  "lbw",
  "stumped",
  "hit wicket",
]);

export function isBowlerCreditedDismissal(kind) {
  return BOWLER_CREDIT_DISMISSALS.has(String(kind ?? "").trim().toLowerCase());
}
