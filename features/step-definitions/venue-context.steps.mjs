import assert from "node:assert/strict";
import { Given, When, Then } from "@cucumber/cucumber";
import {
  createSeasonVenueContext,
  isValidSeasonVenueContext,
} from "../../prototype/src/venue-context.ts";

Given("a registered 2026 season venue with a neutral pitch prior", function () {
  this.venueId = "bengaluru-m-chinnaswamy";
});
When("a seeded match-day venue context is generated", function () {
  this.venueContext = createSeasonVenueContext(20261207, 2026, this.venueId);
  this.replayedVenueContext = createSeasonVenueContext(20261207, 2026, this.venueId);
});
Then("the venue identity and source provenance are retained", function () {
  assert.equal(isValidSeasonVenueContext(this.venueContext), true);
  assert.equal(this.venueContext.venueName, "M. Chinnaswamy Stadium");
  assert.ok(this.venueContext.registrySourceUrls.some((url) => url.includes("iplt20.com")));
  assert.equal(this.venueContext.pitchPrior.battingEase.evidenceCount, 0);
  assert.equal(this.venueContext.pitchPrior.battingEase.confidenceBps, 0);
});
Then("the pitch sample is reproducible and bounded by broad uncertainty", function () {
  assert.deepEqual(this.replayedVenueContext.generatedConditions, this.venueContext.generatedConditions);
  for (const key of ["battingEaseBps", "paceAssistanceBps", "spinAssistanceBps", "bounceBps"]) {
    assert.ok(this.venueContext.generatedConditions[key] >= 2500);
    assert.ok(this.venueContext.generatedConditions[key] <= 7500);
  }
});
