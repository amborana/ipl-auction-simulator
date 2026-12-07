import { describe, expect, it } from "vitest";
import {
  createSeasonVenueContext,
  getVenueRegistryForSeason,
  isValidSeasonVenueContext,
} from "../src/venue-context";

describe("season-aware venue context", () => {
  it("loads only the season registry that has verified schedule provenance", () => {
    const registry = getVenueRegistryForSeason(2026);
    expect(registry).not.toBeNull();
    expect(registry?.venues).toHaveLength(13);
    expect(registry?.sourceUrls.every((url) => url.startsWith("https://"))).toBe(true);
    expect(getVenueRegistryForSeason(2025)).toBeNull();
    expect(registry?.venues.find((venue) => venue.id === "new-chandigarh")).toMatchObject({
      identityStatus: "VERIFIED_GROUND",
      displayName: "New International Cricket Stadium",
      city: "New Chandigarh",
    });
    expect(registry?.venues.find((venue) => venue.id === "raipur-shaheed-veer-narayan-singh")).toMatchObject({
      identityStatus: "VERIFIED_GROUND",
      displayName: "Shaheed Veer Narayan Singh International Stadium",
    });
  });

  it("generates deterministic bounded conditions from neutral, evidence-free priors", () => {
    const first = createSeasonVenueContext(20261207, 2026, "bengaluru-m-chinnaswamy");
    const replay = createSeasonVenueContext(20261207, 2026, "bengaluru-m-chinnaswamy");
    const differentSeed = createSeasonVenueContext(20261208, 2026, "bengaluru-m-chinnaswamy");
    expect(replay).toEqual(first);
    expect(differentSeed.generatedConditions).not.toEqual(first.generatedConditions);
    expect(first.pitchPrior.battingEase).toMatchObject({
      meanBps: 5_000, lowerBps: 2_500, upperBps: 7_500,
      evidenceCount: 0, confidenceBps: 0, basis: "UNINFORMED_SIMULATION_PRIOR",
    });
    for (const value of Object.values(first.generatedConditions).filter((item) => typeof item === "number")) {
      if (value === first.generatedConditions.seed) continue;
      expect(value).toBeGreaterThanOrEqual(2_500);
      expect(value).toBeLessThanOrEqual(7_500);
    }
    expect(first.generatedConditions.basis).toBe("SEEDED_SIMULATION_SAMPLE");
    expect(first.registrySourceUrls.length).toBeGreaterThan(0);
  });

  it("rejects invalid seeds, unsupported seasons and unregistered venues", () => {
    expect(() => createSeasonVenueContext(-1, 2026, "bengaluru-m-chinnaswamy")).toThrow(/unsigned 32-bit/);
    expect(() => createSeasonVenueContext(1.5, 2026, "bengaluru-m-chinnaswamy")).toThrow(/unsigned 32-bit/);
    expect(() => createSeasonVenueContext(0x1_0000_0000, 2026, "bengaluru-m-chinnaswamy")).toThrow(/unsigned 32-bit/);
    expect(() => createSeasonVenueContext(1, 2025, "bengaluru-m-chinnaswamy")).toThrow(/no verified venue registry/);
    expect(() => createSeasonVenueContext(1, 2026, "unknown-venue")).toThrow(/not registered/);
  });

  it("validates a generated context and rejects malformed or fabricated context fields", () => {
    const valid = createSeasonVenueContext(41, 2026, "new-chandigarh");
    expect(isValidSeasonVenueContext(valid)).toBe(true);
    expect(isValidSeasonVenueContext(null)).toBe(false);
    expect(isValidSeasonVenueContext([])).toBe(false);
    const invalidCases: unknown[] = [
      { ...valid, schemaVersion: 2 },
      { ...valid, seasonYear: "2026" },
      { ...valid, venueId: "" },
      { ...valid, venueName: "" },
      { ...valid, city: "" },
      { ...valid, identityStatus: "UNVERIFIED" },
      { ...valid, registryVersion: "" },
      { ...valid, registrySourceUrls: "not-an-array" },
      { ...valid, registrySourceUrls: [] },
      { ...valid, registrySourceUrls: ["http://insecure.example"] },
      { ...valid, registrySourceUrls: ["https://untrusted.example/source"] },
      { ...valid, registrySourceUrls: ["https://untrusted.example/source", valid.registrySourceUrls[1]] },
      { ...valid, seasonYear: 2025 },
      { ...valid, registryVersion: "future-version" },
      { ...valid, venueId: "invented-ground" },
      { ...valid, venueName: "Invented Stadium" },
      { ...valid, city: "Invented City" },
      { ...valid, identityStatus: "VERIFIED_GROUND" },
      { ...valid, pitchPrior: null },
      { ...valid, generatedConditions: null },
      { ...valid, pitchPrior: { ...valid.pitchPrior, battingEase: null } },
      { ...valid, pitchPrior: { ...valid.pitchPrior, paceAssistance: { ...valid.pitchPrior.paceAssistance, meanBps: 8_000 } } },
      { ...valid, pitchPrior: { ...valid.pitchPrior, paceAssistance: { ...valid.pitchPrior.paceAssistance, lowerBps: 2_000 } } },
      { ...valid, pitchPrior: { ...valid.pitchPrior, paceAssistance: { ...valid.pitchPrior.paceAssistance, upperBps: 8_000 } } },
      { ...valid, pitchPrior: { ...valid.pitchPrior, paceAssistance: { ...valid.pitchPrior.paceAssistance, confidenceBps: 100 } } },
      { ...valid, pitchPrior: { ...valid.pitchPrior, spinAssistance: { ...valid.pitchPrior.spinAssistance, evidenceCount: 1 } } },
      { ...valid, pitchPrior: { ...valid.pitchPrior, bounce: { ...valid.pitchPrior.bounce, basis: "OBSERVED" } } },
      { ...valid, generatedConditions: { ...valid.generatedConditions, battingEaseBps: -1 } },
      { ...valid, generatedConditions: { ...valid.generatedConditions, battingEaseBps: 2_000 } },
      { ...valid, generatedConditions: { ...valid.generatedConditions, paceAssistanceBps: 8_000 } },
      { ...valid, generatedConditions: { ...valid.generatedConditions, paceAssistanceBps: 10_001 } },
      { ...valid, generatedConditions: { ...valid.generatedConditions, spinAssistanceBps: 1.5 } },
      { ...valid, generatedConditions: { ...valid.generatedConditions, bounceBps: 10_001 } },
      { ...valid, generatedConditions: { ...valid.generatedConditions, seed: -1 } },
      { ...valid, generatedConditions: { ...valid.generatedConditions, seed: 1.5 } },
      { ...valid, generatedConditions: { ...valid.generatedConditions, seed: valid.generatedConditions.seed + 1 } },
      { ...valid, generatedConditions: { ...valid.generatedConditions, seed: 0x1_0000_0000 } },
      { ...valid, generatedConditions: { ...valid.generatedConditions, basis: "MEASURED" } },
    ];
    for (const candidate of invalidCases) expect(isValidSeasonVenueContext(candidate)).toBe(false);
  });
});
