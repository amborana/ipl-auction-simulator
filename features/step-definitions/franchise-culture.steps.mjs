import assert from "node:assert/strict";
import { Given, When, Then } from "@cucumber/cucumber";
import {
  applyCultureToBidderStrategy,
  createFranchiseCultureProfile,
  scoreFranchiseCultureFit,
} from "../../prototype/src/franchise-culture.ts";

const baseline = {
  version: "bdd-v1", franchiseId: "user-franchise",
  targetRoleCounts: { BATTER: 2 }, riskToleranceBps: 5000, aggressionBps: 5000,
  maximumNeedPremiumBps: 2000, maximumRiskPremiumBps: 1000,
  maximumAggressionPremiumBps: 1000, purseReserveLakhs: 100,
};

Given("a youth development culture profile", function () {
  this.culture = createFranchiseCultureProfile("YOUTH_DEVELOPMENT", "USER_SELECTED");
});
When("the culture evaluates a young all-rounder and an experienced all-rounder", function () {
  this.youngFit = scoreFranchiseCultureFit(this.culture, { role: "ALL_ROUNDER", age: 20, seasonMatches: 2 });
  this.experiencedFit = scoreFranchiseCultureFit(this.culture, { role: "ALL_ROUNDER", age: 34, seasonMatches: 40 });
});
Then("the young all-rounder has the higher culture fit", function () {
  assert.ok(this.youngFit.scoreBps > this.experiencedFit.scoreBps);
});
Then("the culture profile is applied to the franchise bidding strategy", function () {
  const strategy = applyCultureToBidderStrategy(baseline, 13_000, this.culture);
  assert.equal(strategy.riskToleranceBps, this.culture.riskToleranceBps);
  assert.deepEqual(strategy.targetRoleCounts, this.culture.targetRoleCounts);
  assert.equal(strategy.purseReserveLakhs, Math.floor(13_000 * this.culture.purseReserveBps / 10_000));
});
