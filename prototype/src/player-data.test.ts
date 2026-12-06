import { describe, expect, it } from "vitest";
import { getAvailablePlayerPoolSeasons, getPlayerSeasonHistory, getRealPlayersForSeason } from "./player-data";

describe("real IPL player pool", () => {
  it("loads the sourced 2026 participant roster rather than demo identities", () => {
    const players = getRealPlayersForSeason(2026);
    expect(players.length).toBeGreaterThan(200);
    expect(new Set(players.map((player) => player.id)).size).toBe(players.length);
    expect(players.every((player) => player.dataOrigin === "REAL")).toBe(true);
    expect(players.every((player) => player.seasonMatches !== undefined)).toBe(true);
    expect(players.filter((player) => (player.seasonMatches ?? 0) > 0 && !player.seasonStats)).toEqual([]);
    expect(players.every((player) => !player.id.startsWith("p-"))).toBe(true);
  });

  it("does not attach statistics from a different season", () => {
    for (const player of getRealPlayersForSeason(2026)) {
      if (player.seasonStats) expect(player.seasonStats.season).toBe(2026);
    }
  });

  it("loads historical season pools from the imported Cricsheet archive", () => {
    const expectedSeasons = Array.from({ length: 19 }, (_, index) => 2008 + index);
    expect(getAvailablePlayerPoolSeasons()).toEqual(expectedSeasons);
    for (const season of [2008, 2011, 2016, 2020, 2025]) {
      const players = getRealPlayersForSeason(season);
      expect(players.length).toBeGreaterThan(0);
      expect(players.every((player) => player.dataOrigin === "REAL")).toBe(true);
      expect(players.every((player) => player.seasonStats?.season === season)).toBe(true);
    }
  });

  it("reports only seasons that have an imported player pool", () => {
    expect(getAvailablePlayerPoolSeasons()).toContain(2026);
    expect(getAvailablePlayerPoolSeasons().every((year) => year >= 2008 && year <= 2026)).toBe(true);
  });
});


describe("player season history", () => {
  it("returns ordered history without future-season leakage", () => {
    const player = getRealPlayersForSeason(2025)[0];
    expect(player).toBeDefined();
    if (!player) return;
    const history = getPlayerSeasonHistory(player.id, 2025);
    expect(history.every((record) => record.season <= 2025)).toBe(true);
    expect(history.map((record) => record.season)).toEqual([...history.map((record) => record.season)].sort((a, b) => a - b));
  });
});
