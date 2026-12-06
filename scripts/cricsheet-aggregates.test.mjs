import test from "node:test";
import assert from "node:assert/strict";
import {
  countsAsBallFaced,
  formatCricketOvers,
  isBowlerCreditedDismissal,
  isLegalBowlingDelivery,
} from "./cricsheet-aggregates.mjs";

test("formats partial and completed overs using cricket notation", () => {
  assert.equal(formatCricketOvers(0), "0.0");
  assert.equal(formatCricketOvers(3), "0.3");
  assert.equal(formatCricketOvers(5), "0.5");
  assert.equal(formatCricketOvers(6), "1.0");
  assert.equal(formatCricketOvers(11), "1.5");
  assert.equal(formatCricketOvers(17), "2.5");
  assert.equal(formatCricketOvers(125), "20.5");
});

test("rejects invalid legal-ball totals", () => {
  assert.throws(() => formatCricketOvers(-1), RangeError);
  assert.throws(() => formatCricketOvers(2.5), RangeError);
});

test("no-balls and wides do not count as legal bowling deliveries", () => {
  assert.equal(isLegalBowlingDelivery({}), true);
  assert.equal(isLegalBowlingDelivery({ noballs: 1 }), false);
  assert.equal(isLegalBowlingDelivery({ no_balls: 1 }), false);
  assert.equal(isLegalBowlingDelivery({ wides: 1 }), false);
  assert.equal(isLegalBowlingDelivery({ byes: 1 }), true);
  assert.equal(isLegalBowlingDelivery({ legbyes: 1 }), true);
});

test("batter balls-faced excludes wides but includes no-balls", () => {
  assert.equal(countsAsBallFaced({}), true);
  assert.equal(countsAsBallFaced({ noballs: 1 }), true);
  assert.equal(countsAsBallFaced({ wides: 1 }), false);
});

test("only dismissals credited to the bowler increase bowler wickets", () => {
  for (const kind of ["run out", "retired hurt", "obstructing the field", "retired out", "handled the ball", "hit the ball twice", "timed out"]) {
    assert.equal(isBowlerCreditedDismissal(kind), false, kind);
  }
  for (const kind of ["bowled", "caught", "caught and bowled", "lbw", "stumped", "hit wicket"]) {
    assert.equal(isBowlerCreditedDismissal(kind), true, kind);
  }
  assert.equal(isBowlerCreditedDismissal("future unknown dismissal"), false);
  assert.equal(isBowlerCreditedDismissal(""), false);
});
