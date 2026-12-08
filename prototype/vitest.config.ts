import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    exclude: ["e2e/**", "features/**", "node_modules/**", "dist/**"],
    testTimeout: 10_000,
    coverage: {
      provider: "v8",
      include: [
        "src/engine/auction/kernel.ts",
        "src/agents/franchise-bidder.ts",
        "src/agents/simulate-auction.ts",
        "src/agents/opponent-intelligence.ts",
        "src/venue-context.ts",
        "src/franchise-culture.ts",
        "src/leadership-authority.ts",
        "src/staff-management.ts",
        "src/team-dynamics.ts",
        "src/player-development.ts",
        "src/career-migrations.ts",
        "src/career-store.ts",
      ],
      reporter: ["text", "json", "json-summary", "lcov"],
      thresholds: { statements: 100, branches: 100, functions: 100, lines: 100 },
    },
  },
});
