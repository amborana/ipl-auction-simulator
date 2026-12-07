import { createPreAuctionState, type PreAuctionRules } from "./pre-auction";
import { generateFranchiseCultureProfile } from "./franchise-culture";
import { generateLeadershipStructure } from "./leadership-authority";
import { createStaffMarket } from "./staff-management";
import { createTeamDynamicsState } from "./team-dynamics";
import { createPlayerDevelopmentState } from "./player-development";
import type { PlayerRole } from "./auction";
import { getRealPlayersForSeason } from "./player-data";
import { createSeasonVenueContext } from "./venue-context";

export interface IplFranchiseRecord {
  readonly id: string;
  readonly name: string;
  readonly city: string;
  readonly prestigeBps: number;
  readonly roleOpportunityBps: Readonly<Partial<Record<PlayerRole, number>>>;
}

const franchise = (id: string, name: string, city: string, prestigeBps: number): IplFranchiseRecord => ({
  id, name, city, prestigeBps,
  roleOpportunityBps: { BATTER: 7000, BOWLER: 7000, ALL_ROUNDER: 7000, WICKET_KEEPER: 7000 },
});

const originalEight = [
  franchise("chennai-super-kings", "Chennai Super Kings", "Chennai", 9300),
  franchise("delhi-daredevils", "Delhi Daredevils", "Delhi", 7600),
  franchise("kings-xi-punjab", "Kings XI Punjab", "Mohali", 7200),
  franchise("kolkata-knight-riders", "Kolkata Knight Riders", "Kolkata", 8500),
  franchise("mumbai-indians", "Mumbai Indians", "Mumbai", 9600),
  franchise("rajasthan-royals", "Rajasthan Royals", "Jaipur", 8200),
  franchise("royal-challengers-bangalore", "Royal Challengers Bangalore", "Bengaluru", 8400),
  franchise("deccan-chargers", "Deccan Chargers", "Hyderabad", 7600),
];
const delhiCapitals = franchise("delhi-capitals", "Delhi Capitals", "Delhi", 7900);
const punjabKings = franchise("punjab-kings", "Punjab Kings", "Mohali", 7400);
const sunrisers = franchise("sunrisers-hyderabad", "Sunrisers Hyderabad", "Hyderabad", 8200);
const gujaratLions = franchise("gujarat-lions", "Gujarat Lions", "Rajkot", 7000);
const risingPune = franchise("rising-pune-supergiant", "Rising Pune Supergiant", "Pune", 7600);
const gujaratTitans = franchise("gujarat-titans", "Gujarat Titans", "Ahmedabad", 8500);
const lucknow = franchise("lucknow-super-giants", "Lucknow Super Giants", "Lucknow", 8000);
const kochi = franchise("kochi-tuskers-kerala", "Kochi Tuskers Kerala", "Kochi", 7000);
const pune = franchise("pune-warriors-india", "Pune Warriors India", "Pune", 6900);

function withRenamedFranchises(year: number): IplFranchiseRecord[] {
  const teams = originalEight.map((team) => team.id === "royal-challengers-bangalore" && year >= 2024
    ? { ...team, name: "Royal Challengers Bengaluru", city: "Bengaluru" }
    : { ...team });
  if (year >= 2011 && year <= 2013) {
    teams.push(year === 2011 ? kochi : franchise("kochi-tuskers-kerala", "Kochi Tuskers Kerala", "Kochi", 7000));
    teams.push(pune);
    if (year >= 2012) teams.splice(teams.findIndex((team) => team.id === "kochi-tuskers-kerala"), 1);
  }
  if (year >= 2013 && year <= 2015) {
    teams.splice(teams.findIndex((team) => team.id === "deccan-chargers"), 1, sunrisers);
  }
  if (year === 2016 || year === 2017) {
    const excluded = new Set(["chennai-super-kings", "rajasthan-royals", "deccan-chargers"]);
    const active = teams.filter((team) => !excluded.has(team.id) && team.id !== "deccan-chargers");
    const risingPuneSeason = year === 2016
      ? { ...risingPune, name: "Rising Pune Supergiants" }
      : risingPune;
    return [...active, sunrisers, gujaratLions, risingPuneSeason];
  }
  if (year >= 2018) {
    teams.splice(teams.findIndex((team) => team.id === "deccan-chargers"), 1, sunrisers);
  }
  if (year >= 2019) {
    teams.splice(teams.findIndex((team) => team.id === "delhi-daredevils"), 1, delhiCapitals);
  }
  if (year >= 2021) {
    teams.splice(teams.findIndex((team) => team.id === "kings-xi-punjab"), 1, punjabKings);
  }
  if (year >= 2022) teams.push(gujaratTitans, lucknow);
  return teams;
}

export const IPL_SEASONS = Array.from({ length: 19 }, (_, index) => 2008 + index);
export const DEFAULT_IPL_SEASON = 2026;

/** Verified franchise auction-purse baselines for the current regulation cycle.
 * Older seasons retain an editable simulation default until season-specific purse data is sourced.
 */
export function getDefaultAuctionPurseCr(year: number): number {
  if (year === 2025) return 120;
  if (year === 2026) return 125;
  if (year === 2027) return 130;
  return 120;
}

export function getFranchisesForSeason(year: number): readonly IplFranchiseRecord[] {
  if (!IPL_SEASONS.includes(year)) throw new Error(`Unsupported IPL season: ${year}`);
  return withRenamedFranchises(year);
}

export interface CareerFranchiseChoice {
  readonly mode: "REAL" | "CUSTOM";
  readonly selectedFranchiseId: string;
  readonly customName?: string;
  readonly customCity?: string;
}

export function resolveCareerFranchises(year: number, choice: CareerFranchiseChoice): {
  readonly franchises: readonly IplFranchiseRecord[];
  readonly replacedFranchiseId: string | null;
} {
  const historical = getFranchisesForSeason(year);
  const replaced = historical.find((team) => team.id === choice.selectedFranchiseId);
  if (!replaced) throw new Error("Choose a franchise that competed in the selected season");
  if (choice.mode === "REAL") return { franchises: historical, replacedFranchiseId: null };
  const name = choice.customName?.trim();
  const city = choice.customCity?.trim();
  if (!name || !city) throw new Error("Enter a name and home city for your custom franchise");
  if (historical.some((team) => team.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
    throw new Error("Choose a custom franchise name that is different from the other IPL teams");
  }
  const custom: IplFranchiseRecord = {
    ...replaced,
    id: `custom-replacement-${replaced.id}`,
    name,
    city,
  };
  return {
    franchises: historical.map((team) => team.id === replaced.id ? custom : team),
    replacedFranchiseId: replaced.id,
  };
}

export function createSeasonMarket(
  seed: number,
  rules: PreAuctionRules,
  year: number,
  choice: CareerFranchiseChoice,
  purseLakhs = getDefaultAuctionPurseCr(year) * 100,
  staffBudgetLakhs = 500,
  venueId?: string,
) {
  if (!Number.isSafeInteger(purseLakhs) || purseLakhs <= 0) throw new Error("Starting purse must be a positive whole number of lakh");
  if (!Number.isSafeInteger(staffBudgetLakhs) || staffBudgetLakhs <= 0) throw new Error("Staff budget must be a positive whole number of lakh");
  const resolved = resolveCareerFranchises(year, choice);
  return {
    ...createPreAuctionState({
      seed,
      rules,
      franchises: resolved.franchises.map((team) => ({
        id: team.id,
        displayName: team.name,
        purseLakhs,
        rosterLimit: 25,
        signedPlayerIds: [],
        prestigeBps: team.prestigeBps,
        roleOpportunityBps: team.roleOpportunityBps,
        cultureProfile: generateFranchiseCultureProfile(seed, team.id),
        leadershipStructure: generateLeadershipStructure(seed, team.id),
        staffMarket: createStaffMarket(seed, team.id, staffBudgetLakhs),
        teamDynamics: createTeamDynamicsState(seed, team.id),
        development: createPlayerDevelopmentState(seed, team.id),
      })),
      players: getRealPlayersForSeason(year),
    }),
    seasonYear: year,
    franchiseMode: choice.mode,
    replacedFranchiseId: resolved.replacedFranchiseId,
    playerPoolKind: "REAL_SEASON_DATA" as const,
    ...(venueId ? { venueContext: createSeasonVenueContext(seed, year, venueId) } : {}),
  };
}
