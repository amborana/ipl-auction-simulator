import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { scoreDelivery } from "../src/domain/cricket/delivery";
import { formatCricketOvers, getCricketRuleset, IPL_MEN_2026, isLegalDelivery } from "../src/domain/cricket/rulesets";

describe("versioned cricket rulesets", () => {
  it("loads the explicitly versioned IPL 2026 profile", () => {
    expect(getCricketRuleset("ipl-men-2026")).toEqual(IPL_MEN_2026);
    expect(IPL_MEN_2026.scheduledOversPerInnings).toBe(20);
    expect(IPL_MEN_2026.maxOversPerBowler).toBe(4);
    expect(IPL_MEN_2026.powerplayOvers).toBe(6);
    expect(IPL_MEN_2026.maxFastShortPitchedDeliveriesPerOver).toBe(2);
  });

  it("does not silently fall back to a different competition ruleset", () => {
    expect(() => getCricketRuleset("ipl-2027")).toThrow(/Unknown cricket ruleset/);
  });

  it("formats legal-ball counts using cricket notation", () => {
    expect([0, 3, 5, 6, 11, 17, 125].map((balls) => formatCricketOvers(balls, IPL_MEN_2026)))
      .toEqual(["0.0", "0.3", "0.5", "1.0", "1.5", "2.5", "20.5"]);
  });

  it("rejects invalid legal-ball counts", () => {
    expect(() => formatCricketOvers(-1, IPL_MEN_2026)).toThrow();
    expect(() => formatCricketOvers(1.5, IPL_MEN_2026)).toThrow();
  });

  it("counts only valid deliveries towards an over", () => {
    expect(isLegalDelivery({})).toBe(true);
    expect(isLegalDelivery({ isNoBall: true })).toBe(false);
    expect(isLegalDelivery({ isWide: true })).toBe(false);
  });
});

describe("scoreDelivery", () => {
  it("counts a no-ball as a batter ball faced but not a legal bowling ball", () => {
    const score = scoreDelivery({ batterRuns: 2, extras: { noBalls: 1 } });
    expect(score).toMatchObject({
      battingTeamRuns: 3,
      legalBalls: 0,
      batterBallsFaced: 1,
      bowlerRunsConceded: 3,
    });
  });

  it("does not count a wide as a batter ball faced or legal bowling ball", () => {
    const score = scoreDelivery({ batterRuns: 0, extras: { wides: 1 } });
    expect(score).toMatchObject({
      battingTeamRuns: 1,
      legalBalls: 0,
      batterBallsFaced: 0,
      bowlerRunsConceded: 1,
    });
  });

  it("counts byes and leg-byes as legal balls and not bowler-conceded runs", () => {
    expect(scoreDelivery({ batterRuns: 0, extras: { byes: 3 } })).toMatchObject({
      battingTeamRuns: 3, legalBalls: 1, bowlerRunsConceded: 0,
    });
    expect(scoreDelivery({ batterRuns: 0, extras: { legByes: 2 } })).toMatchObject({
      battingTeamRuns: 2, legalBalls: 1, bowlerRunsConceded: 0,
    });
  });

  it("keeps penalty runs awarded to either side separate from bowler figures", () => {
    expect(scoreDelivery({
      batterRuns: 1,
      extras: { penaltyRunsToBattingSide: 5, penaltyRunsToFieldingSide: 5 },
    })).toMatchObject({
      battingTeamRuns: 6, fieldingTeamPenaltyRuns: 5, bowlerRunsConceded: 1, legalBalls: 1,
    });
  });

  it("credits only the dismissal types that count against the bowler", () => {
    const score = scoreDelivery({
      batterRuns: 0,
      wickets: [
        { kind: "bowled", playerOut: "Batter A" },
        { kind: "run out", playerOut: "Batter B" },
        { kind: "retired hurt", playerOut: "Batter C" },
        { kind: "obstructing the field", playerOut: "Batter D" },
      ],
    });
    expect(score.wicketsLost).toBe(3);
    expect(score.bowlerWickets).toBe(1);
  });

  it("rejects ambiguous or invalid extras instead of silently scoring them", () => {
    expect(() => scoreDelivery({ batterRuns: -1 })).toThrow();
    expect(() => scoreDelivery({ batterRuns: 0, extras: { wides: 1, noBalls: 1 } })).toThrow();
    expect(() => scoreDelivery({ batterRuns: 1, extras: { wides: 1 } })).toThrow(/wide cannot also be credited/);
    expect(() => scoreDelivery({ batterRuns: 0, extras: { wides: 1, byes: 1 } })).toThrow();
    expect(() => scoreDelivery({ batterRuns: 0, extras: { byes: 1, legByes: 1 } })).toThrow();
    expect(() => scoreDelivery({ batterRuns: 0, extras: { wides: -1 } })).toThrow();
  });

  it("defensively copies wicket records in the returned score", () => {
    const wicket = { kind: "bowled" as const, playerOut: "Batter A" };
    const score = scoreDelivery({ batterRuns: 0, wickets: [wicket] });
    wicket.playerOut = "Mutated after scoring";
    expect(score.wickets[0]?.playerOut).toBe("Batter A");
  });

  it("rejects delivery totals that exceed the safe integer range", () => {
    expect(() => scoreDelivery({ batterRuns: Number.MAX_SAFE_INTEGER, extras: { noBalls: 1 } }))
      .toThrow(/safe integer range/);
  });

  it("rejects unknown dismissal kinds and malformed player identities at runtime", () => {
    expect(() => scoreDelivery({
      batterRuns: 0,
      wickets: [{ kind: "not-a-dismissal" as never, playerOut: "Batter A" }],
    })).toThrow(/Unknown dismissal kind/);
    expect(() => scoreDelivery({
      batterRuns: 0,
      wickets: [{ kind: "bowled", playerOut: 7 as never }],
    })).toThrow(/non-empty string/);
  });

  it("preserves score invariants across arbitrary valid deliveries", () => {
    fc.assert(fc.property(
      fc.nat({ max: 6 }),
      fc.nat({ max: 1 }),
      fc.nat({ max: 1 }),
      (batterRuns, noBall, wide) => {
        fc.pre(!(noBall === 1 && wide === 1));
        fc.pre(!(wide === 1 && batterRuns > 0));
        const score = scoreDelivery({
          batterRuns,
          extras: noBall ? { noBalls: 1 } : wide ? { wides: 1 } : {},
        });
        expect(score.battingTeamRuns).toBe(batterRuns + noBall + wide);
        expect(score.legalBalls).toBe(noBall || wide ? 0 : 1);
        expect(score.batterBallsFaced).toBe(wide ? 0 : 1);
        expect(score.bowlerRunsConceded).toBe(batterRuns + noBall + wide);
      },
    ));
  });
});
