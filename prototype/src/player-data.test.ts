import { describe, expect, it } from "vitest";
import { getAvailablePlayerPoolSeasons, getRealPlayersForSeason } from "./player-data";

describe("real IPL player pool", () => {
  it("loads the sourced 2026 participant roster rather than demo identities", () => {
    const players = getRealPlayersForSeason(2026);
    expect(players.length).toBeGreaterThanOrEqual(204);
    expect(new Set(players.map((player) => player.id)).size).toBe(players.length);
    expect(players.every((player) => player.dataOrigin === "REAL")).toBe(true);
    expect(players.every((player) => player.seasonMatches !== undefined)).toBe(true);
    expect(players.every((player) => !player.id.startsWith("p-"))).toBe(true);
  });

  it("does not attach statistics from a different season", () => {
    for (const player of getRealPlayersForSeason(2026)) {
      if (player.seasonStats) expect(player.seasonStats.season).toBe(2026);
    }
  });

  it("reports only seasons that have an imported player pool", () => {
    expect(getAvailablePlayerPoolSeasons()).toContain(2026);
    expect(getAvailablePlayerPoolSeasons().every((year) => year >= 2008 && year <= 2026)).toBe(true);
  });
});
