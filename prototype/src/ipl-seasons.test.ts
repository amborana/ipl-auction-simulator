import { describe, expect, it } from "vitest";
import { getFranchisesForSeason, resolveCareerFranchises } from "./ipl-seasons";

describe("season-aware IPL franchise catalogue", () => {
  it("keeps the historical league size and membership by era", () => {
    expect(getFranchisesForSeason(2008)).toHaveLength(8);
    expect(getFranchisesForSeason(2011)).toHaveLength(10);
    expect(getFranchisesForSeason(2012)).toHaveLength(9);
    expect(getFranchisesForSeason(2016)).toHaveLength(8);
    expect(getFranchisesForSeason(2022)).toHaveLength(10);
  });

  it("uses season-correct historical franchise names", () => {
    expect(getFranchisesForSeason(2008).find((team) => team.id === "delhi-daredevils")?.name).toBe("Delhi Daredevils");
    expect(getFranchisesForSeason(2019).find((team) => team.id === "delhi-capitals")?.name).toBe("Delhi Capitals");\n    expect(getFranchisesForSeason(2021).find((team) => team.id === "punjab-kings")?.name).toBe("Punjab Kings");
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

  it("requires a custom team name and city", () => {
    expect(() => resolveCareerFranchises(2026, {
      mode: "CUSTOM",
      selectedFranchiseId: "chennai-super-kings",
      customName: " ",
      customCity: "Bengaluru",
    })).toThrow(/name and home city/);
  });
});
