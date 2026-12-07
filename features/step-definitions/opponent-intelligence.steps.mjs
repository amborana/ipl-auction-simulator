import assert from "node:assert/strict";
import { Given, When, Then } from "@cucumber/cucumber";
import {
  applyAuctionCommand,
  createAuctionState,
  type AuctionState,
} from "../../prototype/src/engine/auction/kernel.ts";
import { getOpponentIntelligenceReports } from "../../prototype/src/agents/opponent-intelligence.ts";

Given("a seeded auction with a rival public bid and pass", function () {
  let state = createAuctionState({
    auctionId: "bdd-public-rival-intelligence", seed: 41,
    ruleset: {
      id: "bdd-public-intelligence-v1", season: 2027, format: "CUSTOM",
      pursePerFranchiseLakhs: 10_000, minimumSquadSize: 0,
      maximumSquadSize: 25, maximumOverseasSquadSize: 8, bidIncrementLakhs: 25,
      evidence: { status: "SIMULATION", effectiveSeason: 2027, note: "BDD simulation fixture." },
      allowSimulationAssumptions: true,
    },
    players: [{
      id: "bdd-batter", displayName: "Fictional BDD Batter", role: "BATTER",
      nationality: "INDIAN", registrationStatus: "REGISTERED",
      basePrice: { amountLakhs: 100, basis: "SIMULATED" },
    }],
    franchises: [
      { id: "user", displayName: "User Franchise", remainingPurseLakhs: 10_000, initialSquadPlayerIds: [] },
      { id: "rival", displayName: "Rival Franchise", remainingPurseLakhs: 10_000, initialSquadPlayerIds: [] },
    ],
  });
  for (const command of [
    { type: "NOMINATE", playerId: "bdd-batter" },
    { type: "PASS", franchiseId: "rival" },
    { type: "BID", franchiseId: "rival", amountLakhs: 100 },
  ]) {
    const result = applyAuctionCommand(state, { ...command, expectedVersion: state.version } as never);
    assert.equal(result.accepted, true);
    if (result.accepted) state = result.state;
  }
  this.auction = state;
});
When("public opponent intelligence is generated for the user's franchise", function () {
  this.reports = getOpponentIntelligenceReports(this.auction as AuctionState, "user");
});
Then("the rival report includes public bid and pass counts", function () {
  assert.equal(this.reports.length, 1);
  assert.equal(this.reports[0].observedBids, 1);
  assert.equal(this.reports[0].observedPasses, 1);
  assert.equal(this.reports[0].observationCount, 2);
  assert.equal(this.reports[0].source, "PUBLIC_AUCTION_EVENTS");
});
Then("the report includes a confidence range and no private strategy fields", function () {
  const report = this.reports[0];
  assert.ok(report.bidParticipationLowerBps <= report.bidParticipationBps);
  assert.ok(report.bidParticipationBps <= report.bidParticipationUpperBps);
  assert.equal(report.confidence, "LOW");
  assert.equal(Object.hasOwn(report, "strategy"), false);
  assert.equal(Object.hasOwn(report, "privateMemory"), false);
});
