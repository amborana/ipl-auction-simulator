import assert from "node:assert/strict";
import { Given, When, Then } from "@cucumber/cucumber";
import {
  createTeamDynamicsState,
  getTeamDynamicsSummary,
  mediateRelationship,
  registerTeamMember,
  runTeamMeeting,
} from "../../prototype/src/team-dynamics.ts";

Given("a franchise with two registered team members", function () {
  let state = createTeamDynamicsState(2027, "bdd-dynamics");
  const first = registerTeamMember(state, {
    id: "player", displayName: "Simulation Player", kind: "PLAYER",
    role: "BATTER", initialMoraleBps: 7_000,
  });
  assert.equal(first.accepted, true);
  if (!first.accepted) return;
  state = first.state;
  const second = registerTeamMember(state, {
    id: "coach", displayName: "Simulation Coach", kind: "STAFF",
    role: "BATTING_COACH", initialMoraleBps: 7_000,
  });
  assert.equal(second.accepted, true);
  if (second.accepted) state = second.state;
  this.dynamics = state;
});
When("the franchise holds its seasonal team meeting", function () {
  this.beforeMeeting = getTeamDynamicsSummary(this.dynamics);
  this.meeting = runTeamMeeting(this.dynamics, this.dynamics.version);
  if (this.meeting.accepted) this.dynamics = this.meeting.state;
});
Then("average morale and relationship trust increase", function () {
  assert.equal(this.meeting.accepted, true);
  const after = getTeamDynamicsSummary(this.dynamics);
  assert.ok((after.averageMoraleBps ?? 0) > (this.beforeMeeting.averageMoraleBps ?? 0));
  assert.ok((after.averageTrustBps ?? 0) > (this.beforeMeeting.averageTrustBps ?? 0));
});
When("leadership mediates the relationship", function () {
  const relationshipId = Object.keys(this.dynamics.relationships)[0];
  this.beforeMediation = getTeamDynamicsSummary(this.dynamics);
  this.mediation = mediateRelationship(this.dynamics, relationshipId, this.dynamics.version);
  if (this.mediation.accepted) this.dynamics = this.mediation.state;
});
Then("relationship tension decreases and the mediation is recorded", function () {
  assert.equal(this.mediation.accepted, true);
  const after = getTeamDynamicsSummary(this.dynamics);
  assert.ok((after.averageTensionBps ?? 10_000) < (this.beforeMediation.averageTensionBps ?? 0));
  assert.equal(after.unmediatedRelationshipCount, 0);
});
