import { createPreAuctionState, type PreAuctionRules } from "./pre-auction";

export const DEMO_FRANCHISES = [
  { id: "harbour-hawks", displayName: "Harbour Hawks", prestigeBps: 7600, roleOpportunityBps: { BATTER: 7800, BOWLER: 6200, ALL_ROUNDER: 7000, WICKET_KEEPER: 8500 } },
  { id: "highland-forge", displayName: "Highland Forge", prestigeBps: 6800, roleOpportunityBps: { BATTER: 6200, BOWLER: 9000, ALL_ROUNDER: 7600, WICKET_KEEPER: 6000 } },
  { id: "coastal-comets", displayName: "Coastal Comets", prestigeBps: 8500, roleOpportunityBps: { BATTER: 9000, BOWLER: 6500, ALL_ROUNDER: 7000, WICKET_KEEPER: 7200 } },
  { id: "capital-guardians", displayName: "Capital Guardians", prestigeBps: 8000, roleOpportunityBps: { BATTER: 6800, BOWLER: 7200, ALL_ROUNDER: 9000, WICKET_KEEPER: 7600 } },
] as const;

export const DEMO_PLAYERS = [
  { id: "p-arya", displayName: "Arya Menon", role: "BATTER" as const, minimumSalaryLakhs: 90, expectedSalaryLakhs: 160, preferredContractYears: 2, salaryWeightBps: 4200, opportunityWeightBps: 3200, cultureWeightBps: 1500, prestigeWeightBps: 1100, acceptanceThresholdBps: 4300 },
  { id: "p-dev", displayName: "Dev Malhotra", role: "BOWLER" as const, minimumSalaryLakhs: 70, expectedSalaryLakhs: 130, preferredContractYears: 2, salaryWeightBps: 3500, opportunityWeightBps: 3900, cultureWeightBps: 1200, prestigeWeightBps: 1400, acceptanceThresholdBps: 4400 },
  { id: "p-kabir", displayName: "Kabir Rao", role: "ALL_ROUNDER" as const, minimumSalaryLakhs: 110, expectedSalaryLakhs: 210, preferredContractYears: 3, salaryWeightBps: 3800, opportunityWeightBps: 2800, cultureWeightBps: 1800, prestigeWeightBps: 1600, acceptanceThresholdBps: 4700 },
  { id: "p-meera", displayName: "Meera Iyer", role: "WICKET_KEEPER" as const, minimumSalaryLakhs: 55, expectedSalaryLakhs: 95, preferredContractYears: 2, salaryWeightBps: 3200, opportunityWeightBps: 4200, cultureWeightBps: 1600, prestigeWeightBps: 1000, acceptanceThresholdBps: 4200 },
  { id: "p-rudra", displayName: "Rudra Sethi", role: "BOWLER" as const, minimumSalaryLakhs: 140, expectedSalaryLakhs: 240, preferredContractYears: 2, salaryWeightBps: 4800, opportunityWeightBps: 2500, cultureWeightBps: 1000, prestigeWeightBps: 1700, acceptanceThresholdBps: 5000 },
] as const;

export function createDemoMarket(seed: number, rules: PreAuctionRules) {
  return createPreAuctionState({
    seed,
    rules,
    franchises: DEMO_FRANCHISES.map((franchise) => ({
      ...franchise,
      purseLakhs: 9000,
      rosterLimit: 25,
      signedPlayerIds: [],
    })),
    players: DEMO_PLAYERS,
  });
}
