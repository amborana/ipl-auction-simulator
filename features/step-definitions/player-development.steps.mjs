import assert from "node:assert/strict";
import { Given, When, Then } from "@cucumber/cucumber";
import {
  createPlayerDevelopmentState,
  getPlayerDevelopmentSummary,
  registerPlayerDevelopment,
  runTrainingSession,
} from "../../prototype/src/player-development.ts";

Given("a signed batter with a simulated development profile and a batting coach", function () {
  const empty = createPlayerDevelopmentState(2027, "bdd-franchise");
  const registered = registerPlayerDevelopment(empty, { id: "bdd-batter", role: "BATTER" });
  assert.equal(registered.accepted, true);
  if (!registered.accepted) return;
  this.development = registered.state;
  this.coach = { candidateId: "bdd-batting-coach", role: "BATTING_COACH", skillBps: 8_500 };
});
When("the player completes a balanced batting training session", function () {
  this.beforeTraining = getPlayerDevelopmentSummary(this.development, "bdd-batter");
  this.training = runTrainingSession(this.development, {
    playerId: "bdd-batter", focus: "BATTING", intensity: "BALANCED",
    coach: this.coach, expectedVersion: this.development.version,
  });
  if (this.training.accepted) this.development = this.training.state;
});
Then("batting skill improves and fatigue is recorded", function () {
  assert.equal(this.training.accepted, true);
  const after = getPlayerDevelopmentSummary(this.development, "bdd-batter");
  assert.ok((after?.profile.attributes.BATTING ?? 0) > (this.beforeTraining?.profile.attributes.BATTING ?? 0));
  assert.ok((after?.profile.fatigueBps ?? 0) > 0);
});
Then("the training session is stored in development history", function () {
  assert.equal(this.development.events.at(-1)?.type, "TRAINING_COMPLETED");
  assert.equal(this.development.events.at(-1)?.coachCandidateId, "bdd-batting-coach");
});
