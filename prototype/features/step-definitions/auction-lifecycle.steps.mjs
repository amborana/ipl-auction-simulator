import assert from "node:assert/strict";
import { Given, When, Then } from "@cucumber/cucumber";
import { applyAuctionCommand, createAuctionState, getRequiredBidAmount, replayAuction } from "../../src/engine/auction/kernel.ts";
import "fake-indexeddb/auto";
import { AUCTION_SNAPSHOT_SCHEMA_VERSION, IndexedDbAuctionStore } from "../../src/career-store.ts";
import { runAgentAuction } from "../../src/agents/simulate-auction.ts";

const makeInput = (player) => ({
  auctionId: "bdd-auction",
  seed: 2027,
  ruleset: {
    id: "bdd-simulation-v1", season: 2027, format: "MINI",
    pursePerFranchiseLakhs: 13000, minimumSquadSize: 0,
    maximumSquadSize: 25, maximumOverseasSquadSize: 8, bidIncrementLakhs: 25,
    evidence: { status: "SIMULATION", effectiveSeason: 2027, note: "BDD simulation fixture." },
    allowSimulationAssumptions: true,
  },
  players: [player],
  franchises: [
    { id: "alpha", displayName: "Alpha", remainingPurseLakhs: 1000, initialSquadPlayerIds: [] },
    { id: "beta", displayName: "Beta", remainingPurseLakhs: 1000, initialSquadPlayerIds: [] },
  ],
});

Given("an auction with a registered batter priced at 100 lakh", function () {
  this.state = createAuctionState(makeInput({
    id: "player-1", displayName: "Test Batter", role: "BATTER", nationality: "INDIAN",
    registrationStatus: "REGISTERED", basePrice: { amountLakhs: 100, basis: "SIMULATED" },
  }));
});
Given("an auction with a registered player whose nationality is unknown", function () {
  this.state = createAuctionState(makeInput({
    id: "player-1", displayName: "Unverified Player", role: "UNCLASSIFIED", nationality: "UNKNOWN",
    registrationStatus: "REGISTERED", basePrice: { amountLakhs: 100, basis: "SIMULATED" },
  }));
});
When("franchise {word} nominates the player", function (franchiseId) {
  this.last = applyAuctionCommand(this.state, { type: "NOMINATE", playerId: "player-1", expectedVersion: this.state.version });
  if (this.last.accepted) this.state = this.last.state;
  this.lastActor = franchiseId;
});
When("franchise {word} passes this round", function (franchiseId) {
  this.last = applyAuctionCommand(this.state, { type: "PASS", franchiseId, expectedVersion: this.state.version });
  if (this.last.accepted) this.state = this.last.state;
});
Then("the pass is recorded and the lot remains open", function () {
  assert.equal(this.state.phase, "LOT_OPEN");
  assert.equal(this.state.events.at(-1)?.type, "PASS");
  assert.match(this.state.events.at(-1)?.detail ?? "", /passed/);
});
When("franchise {word} bids {int} lakh", function (franchiseId, amount) {
  this.last = applyAuctionCommand(this.state, { type: "BID", franchiseId, amountLakhs: amount, expectedVersion: this.state.version });
  if (this.last.accepted) this.state = this.last.state;
});
When("the lot closes", function () {
  this.last = applyAuctionCommand(this.state, { type: "CLOSE_LOT", expectedVersion: this.state.version });
  if (this.last.accepted) this.state = this.last.state;
});
When("franchise {word} submits a nomination against version {int}", function (franchiseId, version) {
  this.last = applyAuctionCommand(this.state, { type: "NOMINATE", playerId: "player-1", expectedVersion: version });
  this.lastActor = franchiseId;
});
Then("the lot opens at {int} lakh", function (amount) {
  assert.equal(this.state.currentLot?.openingPriceLakhs, amount);
  assert.equal(this.state.phase, "LOT_OPEN");
});
Then("the bid is accepted", function () {
  assert.equal(this.last?.accepted, true);
});
Then("franchise {word} owns the player for {int} lakh", function (franchiseId, amount) {
  assert.equal(this.state.soldTo["player-1"], franchiseId);
  assert.equal(this.state.lotResults.at(-1)?.soldPriceLakhs, amount);
});
Then("the lot is unsold", function () {
  assert.equal(this.state.lotResults.at(-1)?.status, "UNSOLD");
});
Then("the nomination is rejected with {word}", function (code) {
  assert.equal(this.last?.accepted, false);
  assert.equal(this.last?.code, code);
});
Then("the command is rejected with {word}", function (code) {
  assert.equal(this.last?.accepted, false);
  assert.equal(this.last?.code, code);
});
Then("the auction remains at version {int}", function (version) {
  assert.equal(this.state.version, version);
});

Given("an auction with progressive bid increments", function () {
  const input = makeInput({
    id: "player-1", displayName: "Test Batter", role: "BATTER", nationality: "INDIAN",
    registrationStatus: "REGISTERED", basePrice: { amountLakhs: 100, basis: "SIMULATED" },
  });
  input.ruleset.bidIncrementBands = [
    { upToLakhs: 200, incrementLakhs: 25 },
    { upToLakhs: null, incrementLakhs: 50 },
  ];
  this.state = createAuctionState(input);
});
Given("an auction with accelerated lots and withdrawals enabled", function () {
  const input = makeInput({
    id: "player-1", displayName: "Test Batter", role: "BATTER", nationality: "INDIAN",
    registrationStatus: "REGISTERED", basePrice: { amountLakhs: 100, basis: "SIMULATED" },
  });
  input.ruleset.allowAcceleratedLots = true;
  input.ruleset.allowLotWithdrawals = true;
  this.state = createAuctionState(input);
});
When("the auctioneer withdraws the lot", function () {
  this.last = applyAuctionCommand(this.state, { type: "WITHDRAW_LOT", expectedVersion: this.state.version });
  if (this.last.accepted) this.state = this.last.state;
});
When("franchise {word} nominates the player as an accelerated lot", function (franchiseId) {
  this.last = applyAuctionCommand(this.state, { type: "NOMINATE", playerId: "player-1", accelerated: true, expectedVersion: this.state.version });
  if (this.last.accepted) this.state = this.last.state;
});
Then("the lot is withdrawn", function () {
  assert.equal(this.state.lotResults.at(-1)?.status, "WITHDRAWN");
});
Then("the lot opens on attempt {int}", function (attempt) {
  assert.equal(this.state.currentLot?.attemptNumber, attempt);
});
Then("the next legal bid is {int} lakh", function (amount) {
  assert.equal(getRequiredBidAmount(this.state), amount);
});

Given("an auction with a matching right for franchise beta", function () {
  const input = makeInput({
    id: "player-1", displayName: "Test Batter", role: "BATTER", nationality: "INDIAN",
    registrationStatus: "REGISTERED", basePrice: { amountLakhs: 100, basis: "SIMULATED" },
  });
  input.ruleset.matchingRightsEnabled = true;
  input.franchises[1].matchingRightsPlayerIds = ["player-1"];
  this.state = createAuctionState(input);
});
When("franchise {word} exercises the matching right", function (franchiseId) {
  this.last = applyAuctionCommand(this.state, { type: "EXERCISE_RTM", franchiseId, expectedVersion: this.state.version });
  if (this.last.accepted) this.state = this.last.state;
});
When("franchise {word} declines the matching right", function (franchiseId) {
  this.last = applyAuctionCommand(this.state, { type: "DECLINE_RTM", franchiseId, expectedVersion: this.state.version });
  if (this.last.accepted) this.state = this.last.state;
});
Then("the matching-right decision is pending for {word}", function (franchiseId) {
  assert.equal(this.state.phase, "RTM_PENDING");
  assert.equal(this.state.currentLot?.pendingMatchingRightFranchiseId, franchiseId);
});

Given("an auction with one retained player and pre-auction commitments", function () {
  const input = makeInput({
    id: "player-1", displayName: "Retained Batter", role: "BATTER", nationality: "INDIAN",
    registrationStatus: "RETAINED", basePrice: { amountLakhs: 100, basis: "SIMULATED" },
  });
  input.ruleset.maximumRetentionsPerFranchise = 1;
  input.franchises[0].remainingPurseLakhs = 12700;
  input.franchises[0].initialSquadPlayerIds = ["player-1"];
  input.franchises[0].retainedPlayerIds = ["player-1"];
  input.franchises[0].retentionPricesByPlayerId = {
    "player-1": { amountLakhs: 200, basis: "SIMULATED" },
  };
  input.franchises[0].preAuctionCommitmentsLakhs = 100;
  this.state = createAuctionState(input);
});
Then("franchise {word} has {int} lakh remaining after retentions", function (franchiseId, amount) {
  assert.equal(this.state.franchises[franchiseId].remainingPurseLakhs, amount);
});
Then("franchise {word} has retention spend of {int} lakh", function (franchiseId, amount) {
  assert.equal(this.state.franchises[franchiseId].retentionSpendLakhs, amount);
});

Given("a seeded auction with one registered player", function () {
  this.input = makeInput({
    id: "player-1", displayName: "Test Batter", role: "BATTER", nationality: "INDIAN",
    registrationStatus: "REGISTERED", basePrice: { amountLakhs: 100, basis: "SIMULATED" },
  });
  this.state = createAuctionState(this.input);
});
Then("replaying the auction reproduces the same state", function () {
  const replayed = replayAuction(this.input, this.state.events.map((event) => event.command));
  assert.deepEqual(replayed, this.state);
});

When("the auction snapshot is saved and restored", async function () {
  const store = new IndexedDbAuctionStore();
  await store.delete("bdd-auction-snapshot");
  await store.save({
    id: "bdd-auction-snapshot",
    schemaVersion: AUCTION_SNAPSHOT_SCHEMA_VERSION,
    engineVersion: "0.1.0",
    updatedAt: "2026-12-06T12:00:00.000Z",
    state: { input: this.input, state: this.state, decisions: [], retentionEnabled: false, retentionPriceLakhs: 200 },
  });
  const snapshot = await store.load("bdd-auction-snapshot");
  assert.ok(snapshot);
  this.restoredAuctionState = snapshot.state.state;
});
Then("the restored auction matches the current state", function () {
  // IndexedDB structured cloning restores plain objects; the kernel deliberately
  // uses null-prototype dictionaries for keyed state. Compare persisted data,
  // not the in-memory dictionary prototypes.
  assert.deepEqual(JSON.parse(JSON.stringify(this.restoredAuctionState)), JSON.parse(JSON.stringify(this.state)));
});

Given("an auction with nine differentiated rival strategies", function () {
  this.matrixPlayers = [
    { id: "matrix-batter", displayName: "Matrix Batter", role: "BATTER", nationality: "INDIAN", registrationStatus: "REGISTERED", basePrice: { amountLakhs: 100, basis: "SIMULATED" } },
    { id: "matrix-bowler", displayName: "Matrix Bowler", role: "BOWLER", nationality: "INDIAN", registrationStatus: "REGISTERED", basePrice: { amountLakhs: 100, basis: "SIMULATED" } },
    { id: "matrix-allrounder", displayName: "Matrix All-rounder", role: "ALL_ROUNDER", nationality: "OVERSEAS", registrationStatus: "REGISTERED", basePrice: { amountLakhs: 100, basis: "SIMULATED" } },
  ];
  this.matrixFranchises = Array.from({ length: 10 }, (_, index) => ({
    id: "matrix-team-" + index, displayName: "Matrix Team " + index,
    remainingPurseLakhs: 1000, initialSquadPlayerIds: [],
  }));
  this.matrixStrategies = this.matrixFranchises.map((franchise, index) => ({
    version: "matrix-v1", franchiseId: franchise.id,
    targetRoleCounts: { BATTER: index % 3, BOWLER: (index + 1) % 3, ALL_ROUNDER: (index + 2) % 3, WICKET_KEEPER: index % 2 },
    riskToleranceBps: index * 1000, aggressionBps: (9 - index) * 1000,
    maximumNeedPremiumBps: 2000 + (index % 3) * 500,
    maximumRiskPremiumBps: 500 + (index % 4) * 250,
    maximumAggressionPremiumBps: 500 + (index % 5) * 250,
    purseReserveLakhs: 0,
  }));
  this.matrixEstimates = Object.fromEntries(this.matrixPlayers.map((player) => [player.id, {
    playerId: player.id, evaluationSeason: 2027, role: player.role,
    modelVersion: "bdd-matrix-v1", calibrationVersion: "bdd-matrix-v1",
    performanceIndexBps: 8000, confidenceBps: 9500, simulatedValueLakhs: 600,
    seasonsUsed: [], weightedMatches: 0, features: [], explanation: ["Deterministic BDD test estimate."],
  }]));
  this.matrixRuleset = {
    id: "nine-rival-matrix-v1", season: 2027, format: "MINI",
    pursePerFranchiseLakhs: 1000, minimumSquadSize: 0, maximumSquadSize: 3,
    maximumOverseasSquadSize: 1, bidIncrementLakhs: 25,
    evidence: { status: "SIMULATION", effectiveSeason: 2027, note: "Deterministic BDD simulation matrix." },
    allowSimulationAssumptions: true,
  };
});
When("the agents simulate the auction twice across three fixed seeds", function () {
  this.matrixRuns = [2027, 2028, 2029].map((seed) => {
    const initialState = createAuctionState({
      auctionId: "nine-rival-matrix-" + seed, seed, ruleset: this.matrixRuleset,
      players: this.matrixPlayers, franchises: this.matrixFranchises,
    });
    const input = {
      initialState, nominationOrder: this.matrixPlayers.map((player) => player.id),
      strategies: this.matrixStrategies, estimatesByPlayerId: this.matrixEstimates,
    };
    return { first: runAgentAuction(input), second: runAgentAuction(input) };
  });
});
Then("all nine rivals are distinct and each seeded result is deterministic", function () {
  assert.equal(this.matrixStrategies.length, 10, "one user strategy plus nine rival strategies");
  assert.equal(new Set(this.matrixStrategies.map((strategy) => JSON.stringify(strategy))).size, 10);
  for (const run of this.matrixRuns) {
    assert.deepEqual(run.first, run.second);
    for (const franchise of Object.values(run.first.state.franchises)) {
      assert.ok(franchise.remainingPurseLakhs >= 0);
      assert.ok(franchise.squadPlayerIds.length <= this.matrixRuleset.maximumSquadSize);
      assert.equal(new Set(franchise.squadPlayerIds).size, franchise.squadPlayerIds.length);
    }
  }
});
Given("a saved in-progress auction snapshot", async function () {
  this.recoveryStore = new IndexedDbAuctionStore();
  this.recoveryId = "bdd-recovery-missing-snapshot";
  await this.recoveryStore.delete(this.recoveryId);
  this.recoveryInput = makeInput({
    id: "player-recovery", displayName: "Recovery Batter", role: "BATTER", nationality: "INDIAN",
    registrationStatus: "REGISTERED", basePrice: { amountLakhs: 100, basis: "SIMULATED" },
  });
  this.recoveryState = createAuctionState(this.recoveryInput);
  await this.recoveryStore.save({
    id: this.recoveryId, schemaVersion: AUCTION_SNAPSHOT_SCHEMA_VERSION,
    engineVersion: "0.1.0", updatedAt: "2026-12-06T12:00:00.000Z",
    state: { input: this.recoveryInput, state: this.recoveryState, decisions: [], retentionEnabled: false, retentionPriceLakhs: 200 },
  });
});
When("the saved snapshot is removed before restore", async function () {
  await this.recoveryStore.delete(this.recoveryId);
  this.recoveryAfterDelete = await this.recoveryStore.load(this.recoveryId);
});
Then("restore reports a missing snapshot without changing active state", function () {
  assert.equal(this.recoveryAfterDelete, null);
  assert.equal(this.recoveryState.phase, "READY");
  assert.equal(this.recoveryState.version, 0);
  assert.deepEqual(this.recoveryState, createAuctionState(this.recoveryInput));
});

Given("IndexedDB is unavailable for auction persistence", function () {
  this.indexedDbDescriptor = Object.getOwnPropertyDescriptor(globalThis, "indexedDB");
  Object.defineProperty(globalThis, "indexedDB", { configurable: true, value: undefined });
  this.unavailableAuctionStore = new IndexedDbAuctionStore();
});
When("the auction store attempts to load a snapshot", async function () {
  try {
    await this.unavailableAuctionStore.load("unavailable-storage-snapshot");
    this.storageUnavailableError = null;
  } catch (error) {
    this.storageUnavailableError = error instanceof Error ? error.message : String(error);
  }
});
Then("the storage error is explicit and the environment is restored", function () {
  assert.match(this.storageUnavailableError ?? "", /IndexedDB is unavailable/);
  if (this.indexedDbDescriptor) Object.defineProperty(globalThis, "indexedDB", this.indexedDbDescriptor);
});
