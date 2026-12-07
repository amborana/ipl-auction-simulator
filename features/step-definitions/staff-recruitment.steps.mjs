import assert from "node:assert/strict";
import { Given, When, Then } from "@cucumber/cucumber";
import { createLeadershipStructure } from "../../prototype/src/leadership-authority.ts";
import { createStaffMarket, hireStaffCandidate } from "../../prototype/src/staff-management.ts";

Given("a board oversight staff market", function () {
  this.staffMarket = createStaffMarket(2027, "bdd-franchise", 500);
  this.leadership = createLeadershipStructure("bdd-franchise", "BOARD_OVERSIGHT");
});
When("the Director of Cricket hires a batting coach on a two-season contract", function () {
  const candidate = Object.values(this.staffMarket.candidates).find((item) => item.role === "BATTING_COACH");
  assert.ok(candidate);
  this.hireResult = hireStaffCandidate(this.staffMarket, this.leadership, {
    candidateId: candidate.id,
    annualSalaryLakhs: candidate.askingSalaryLakhs,
    contractYears: 2,
    proposedByRole: "DIRECTOR_OF_CRICKET",
    expectedVersion: this.staffMarket.version,
  });
  if (this.hireResult.accepted) this.staffMarket = this.hireResult.state;
});
Then("the staff contract is active and the budget is committed", function () {
  assert.equal(this.hireResult.accepted, true);
  assert.equal(Object.values(this.staffMarket.contracts)[0]?.status, "ACTIVE");
  assert.ok(this.staffMarket.committedBudgetLakhs > 0);
});
When("the Head Coach attempts to hire an analyst", function () {
  const candidate = Object.values(this.staffMarket.candidates).find((item) => item.role === "ANALYST");
  assert.ok(candidate);
  this.unauthorizedHire = hireStaffCandidate(this.staffMarket, this.leadership, {
    candidateId: candidate.id,
    annualSalaryLakhs: candidate.askingSalaryLakhs,
    contractYears: 2,
    proposedByRole: "HEAD_COACH",
    expectedVersion: this.staffMarket.version,
  });
});
Then("staffing approval is required from the Board or Director of Cricket", function () {
  assert.equal(this.unauthorizedHire.accepted, false);
  assert.equal(this.unauthorizedHire.code, "APPROVAL_REQUIRED");
  assert.deepEqual(this.unauthorizedHire.authorizedRoles, ["BOARD", "DIRECTOR_OF_CRICKET"]);
});
