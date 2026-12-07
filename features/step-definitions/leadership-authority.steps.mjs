import assert from "node:assert/strict";
import { Given, When, Then } from "@cucumber/cucumber";
import { authorizeLeadershipDecision, createLeadershipStructure } from "../../prototype/src/leadership-authority.ts";

Given("a board oversight leadership structure", function () {
  this.leadership = createLeadershipStructure("bdd-franchise", "BOARD_OVERSIGHT");
});
When("the Director of Cricket proposes a recruitment decision", function () {
  this.directorDecision = authorizeLeadershipDecision(this.leadership, "RECRUITMENT", "DIRECTOR_OF_CRICKET");
});
Then("the recruitment decision is approved", function () {
  assert.equal(this.directorDecision.status, "APPROVED");
});
When("the Head Coach proposes a recruitment decision", function () {
  this.coachDecision = authorizeLeadershipDecision(this.leadership, "RECRUITMENT", "HEAD_COACH");
});
Then("the proposal requires approval from the Director of Cricket", function () {
  assert.equal(this.coachDecision.status, "APPROVAL_REQUIRED");
  assert.deepEqual(this.coachDecision.authorizedRoles, ["DIRECTOR_OF_CRICKET"]);
});
Then("the Head Coach retains tactical authority", function () {
  assert.equal(authorizeLeadershipDecision(this.leadership, "TACTICS", "HEAD_COACH").status, "APPROVED");
});
