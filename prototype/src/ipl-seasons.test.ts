import { describe, expect, it } from "vitest";
import { createSeasonMarket, getDefaultAuctionPurseCr, getFranchisesForSeason, resolveCareerFranchises } from "./ipl-seasons";
import type { PreAuctionRules } from "./pre-auction";

const testRules: PreAuctionRules = {
  maxSigningsPerFranchise: 3, maxContractYears: 3, minimumOfferLakhs: 20,
  maximumOfferLakhs: 2000, offerLifetimeRounds: 2, maximumCounterRounds: 2,
  allowCustomPlayer: true, customPlayerAttributeBudget: 160, maximumPlayerAttribute: 100,
};

describe("season-aware IPL franchise catalogue", () => {
  it("keeps the historical league size and membership by era", () => {
    expect(getFranchisesForSeason(2008)).toHaveLength(8);
    expect(getFranchisesForSeason(2011)).toHaveLength(10);
    expect(getFranchisesForSeason(2012)).toHaveLength(9);
    expect(getFranchisesForSeason(2013)).toHaveLength(9);
    expect(getFranchisesForSeason(2013).some((team) => team.id === "sunrisers-hyderabad")).toBe(true);
    expect(getFranchisesForSeason(2013).some((team) => team.id === "deccan-chargers")).toBe(false);
    expect(getFranchisesForSeason(2016)).toHaveLength(8);
    expect(getFranchisesForSeason(2022)).toHaveLength(10);
  });

  it("has the expected franchise count and unique identities in every supported season", () => {
    const expectedCounts: Record<number, number> = {
      2008: 8, 2009: 8, 2010: 8, 2011: 10, 2012: 9, 2013: 9,
      2014: 8, 2015: 8, 2016: 8, 2017: 8, 2018: 8, 2019: 8,
      2020: 8, 2021: 8, 2022: 10, 2023: 10, 2024: 10, 2025: 10, 2026: 10,
    };
    for (const [yearText, count] of Object.entries(expectedCounts)) {
      const teams = getFranchisesForSeason(Number(yearText));
      expect(teams).toHaveLength(count);
      expect(new Set(teams.map((team) => team.id)).size).toBe(count);
      expect(new Set(teams.map((team) => team.name)).size).toBe(count);
    }
  });

  it("uses season-correct historical franchise names", () => {
    expect(getFranchisesForSeason(2008).find((team) => team.id === "delhi-daredevils")?.name).toBe("Delhi Daredevils");
    expect(getFranchisesForSeason(2019).find((team) => team.id === "delhi-capitals")?.name).toBe("Delhi Capitals");
    expect(getFranchisesForSeason(2021).find((team) => team.id === "punjab-kings")?.name).toBe("Punjab Kings");
    expect(getFranchisesForSeason(2023).find((team) => team.id === "royal-challengers-bangalore")?.name).toBe("Royal Challengers Bangalore");
    expect(getFranchisesForSeason(2024).find((team) => team.id === "royal-challengers-bangalore")?.name).toBe("Royal Challengers Bengaluru");
    expect(getFranchisesForSeason(2016).some((team) => team.id === "rising-pune-supergiant")).toBe(true);
    expect(getFranchisesForSeason(2016).some((team) => team.id === "chennai-super-kings")).toBe(false);
  });

  it("replaces exactly one eligible franchise without changing team count", () => {
    const before = getFranchisesForSeason(2011);
    const result = resolveCareerFranchises(2011, {
      mode: "CUSTOM",
      selectedFranchiseId: "kochi-tuskers-kerala",
      customName: "Bengaluru Blazers",
      customCity: "Bengaluru",
    });
    expect(result.franchises).toHaveLength(before.length);
    expect(result.replacedFranchiseId).toBe("kochi-tuskers-kerala");
    expect(result.franchises.filter((team) => team.name === "Bengaluru Blazers")).toHaveLength(1);
    expect(result.franchises.some((team) => team.id === "kochi-tuskers-kerala")).toBe(false);
  });

  it("rejects replacement of a franchise absent from the selected season", () => {
    expect(() => resolveCareerFranchises(2008, {
      mode: "CUSTOM",
      selectedFranchiseId: "gujarat-titans",
      customName: "Bengaluru Blazers",
      customCity: "Bengaluru",
    })).toThrow(/competed in the selected season/);
  });

  it("uses season-specific official purse baselines and accepts a custom whole-crore purse", () => {
    expect(getDefaultAuctionPurseCr(2025)).toBe(120);
    expect(getDefaultAuctionPurseCr(2026)).toBe(125);
    expect(getDefaultAuctionPurseCr(2027)).toBe(130);
    expect(createSeasonMarket(1, testRules, 2026, { mode: "REAL", selectedFranchiseId: "chennai-super-kings" }).franchises["chennai-super-kings"]?.purseLakhs).toBe(12_500);
    expect(createSeasonMarket(1, testRules, 2026, { mode: "REAL", selectedFranchiseId: "chennai-super-kings" }, 15_000).franchises["chennai-super-kings"]?.purseLakhs).toBe(15_000);
  });

  it("attaches an optional season venue context without changing older season defaults", () => {
    const defaultMarket = createSeasonMarket(41, testRules, 2026, {
      mode: "REAL", selectedFranchiseId: "chennai-super-kings",
    });
    expect(defaultMarket.venueContext).toBeUndefined();
    const venueMarket = createSeasonMarket(41, testRules, 2026, {
      mode: "REAL", selectedFranchiseId: "chennai-super-kings",
    }, 12_500, 500, "bengaluru-m-chinnaswamy");
    expect(venueMarket.venueContext).toMatchObject({
      seasonYear: 2026,
      venueId: "bengaluru-m-chinnaswamy",
      venueName: "M. Chinnaswamy Stadium",
    });
    expect(() => createSeasonMarket(41, testRules, 2025, {
      mode: "REAL", selectedFranchiseId: "chennai-super-kings",
    }, 12_500, 500, "bengaluru-m-chinnaswamy")).toThrow(/no verified venue registry/);
  });

  it("rejects invalid starting purse values", () => {
    expect(() => createSeasonMarket(1, testRules, 2026, { mode: "REAL", selectedFranchiseId: "chennai-super-kings" }, 0)).toThrow(/positive whole number/);
    expect(() => createSeasonMarket(1, testRules, 2026, { mode: "REAL", selectedFranchiseId: "chennai-super-kings" }, 120.5)).toThrow(/positive whole number/);
  });

  it("rejects an invalid selected franchise in real-franchise mode", () => {
    expect(() => resolveCareerFranchises(2026, {
      mode: "REAL",
      selectedFranchiseId: "deccan-chargers",
    })).toThrow(/competed in the selected season/);
  });

  it("rejects a custom name that duplicates another franchise", () => {
    expect(() => resolveCareerFranchises(2026, {
      mode: "CUSTOM",
      selectedFranchiseId: "chennai-super-kings",
      customName: "Mumbai Indians",
      customCity: "Chennai",
    })).toThrow(/different from the other IPL teams/);
  });

  it("requires a custom team name and city", () => {
    expect(() => resolveCareerFranchises(2026, {
      mode: "CUSTOM",
      selectedFranchiseId: "chennai-super-kings",
      customName: " ",
      customCity: "Bengaluru",
    })).toThrow(/name and home city/);
  });
});
