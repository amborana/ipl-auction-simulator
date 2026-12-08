import "fake-indexeddb/auto";
import assert from "node:assert/strict";
import { Given, When, Then } from "@cucumber/cucumber";
import { classifyCareerSave } from "../../src/career-migrations.ts";

function validCareerSave(schemaVersion = 3) {
  return {
    id: "bdd-career", schemaVersion, engineVersion: "0.1.0", updatedAt: "2026-12-08T00:00:00.000Z",
    state: {
      market: {
        seed: 7, round: 0, phase: "OPEN", customPlayerCreated: false,
        rules: { maxSigningsPerFranchise: 2, maxContractYears: 3, minimumOfferLakhs: 20, maximumOfferLakhs: 2000,
          offerLifetimeRounds: 2, maximumCounterRounds: 2, customPlayerAttributeBudget: 160, maximumPlayerAttribute: 100, allowCustomPlayer: true },
        franchises: { "chennai-super-kings": { id: "chennai-super-kings", displayName: "Chennai Super Kings",
          purseLakhs: 12500, rosterLimit: 25, signedPlayerIds: [], prestigeBps: 9000, roleOpportunityBps: {} } },
        players: { "player-1": { id: "player-1", displayName: "Test Player", role: "BATTER", minimumSalaryLakhs: 20,
          expectedSalaryLakhs: 100, preferredContractYears: 2, salaryWeightBps: 4000, opportunityWeightBps: 3000,
          cultureWeightBps: 1500, prestigeWeightBps: 1500, acceptanceThresholdBps: 4500 } },
        offers: {}, events: [],
      },
      userFranchiseId: "chennai-super-kings", selectedPlayerId: "player-1", seasonYear: 2026,
      franchiseMode: "REAL", replacedFranchiseId: null,
    },
  };
}
Given("a valid schema 3 career save without an initial purse", function () { this.legacyCareer = validCareerSave(3); });
When("the career save is classified for loading", function () { this.migrationResult = classifyCareerSave(this.legacyCareer); });
Then("it is migrated to schema 4 with the saved franchise purse", function () {
  assert.equal(this.migrationResult.kind, "MIGRATED");
  assert.equal(this.migrationResult.save.schemaVersion, 4);
  assert.equal(this.migrationResult.save.state.initialPurseLakhs, 12500);
});
When("a future schema career save is classified", function () {
  this.futureCareer = validCareerSave(5);
  this.futureCareer.state = { futurePayload: { preserve: true } };
  this.futureBefore = structuredClone(this.futureCareer);
  this.futureResult = classifyCareerSave(this.futureCareer);
});
Then("it is reported as unsupported without changing its contents", function () {
  assert.equal(this.futureResult.kind, "UNSUPPORTED");
  assert.deepEqual(this.futureCareer, this.futureBefore);
});
import { IndexedDbCareerStore } from "../../src/career-store.ts";
Given("an IndexedDB version 1 database containing a career", async function () {
  await new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase("ipl-franchise-manager");
    request.onsuccess = resolve;
    request.onerror = () => reject(request.error ?? new Error("Could not reset test database"));
  });
  const legacy = await new Promise((resolve, reject) => {
    const request = indexedDB.open("ipl-franchise-manager", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("careers", { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not create v1 database"));
  });
  await new Promise((resolve, reject) => {
    const transaction = legacy.transaction("careers", "readwrite");
    transaction.objectStore("careers").put({
      id: "legacy-v1-career", schemaVersion: 1, engineVersion: "0.1.0",
      updatedAt: "2025-01-01T00:00:00.000Z", state: { legacy: true },
    });
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error ?? new Error("Could not seed legacy record"));
  });
  legacy.close();
  this.legacyCareerStore = new IndexedDbCareerStore();
});
When("the current career store opens the database", async function () {
  this.legacyCareerRecord = await this.legacyCareerStore.load("legacy-v1-career");
  this.upgradedDatabase = await new Promise((resolve, reject) => {
    const request = indexedDB.open("ipl-franchise-manager");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not inspect upgraded database"));
  });
});
Then("the database upgrades to version 2", function () {
  assert.equal(this.upgradedDatabase.version, 2);
});
Then("the existing career and both object stores are preserved", function () {
  assert.equal(this.legacyCareerRecord.state.legacy, true);
  assert.equal(this.upgradedDatabase.objectStoreNames.contains("careers"), true);
  assert.equal(this.upgradedDatabase.objectStoreNames.contains("auctions"), true);
  this.upgradedDatabase.close();
});
