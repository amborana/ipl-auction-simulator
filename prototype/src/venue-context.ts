import { createRandomSource, deriveSeed } from "./random";

export type VenueIdentityStatus = "VERIFIED_GROUND" | "CITY_ONLY";

export interface SeasonVenue {
  readonly id: string;
  readonly displayName: string;
  readonly city: string;
  readonly country: "India";
  readonly identityStatus: VenueIdentityStatus;
  readonly sourceUrls: readonly string[];
  readonly identityNote?: string;
}

export interface SeasonVenueRegistry {
  readonly seasonYear: 2026;
  readonly version: "ipl-2026-venue-registry-v1";
  readonly sourceUrls: readonly string[];
  readonly venues: readonly SeasonVenue[];
}

export interface PitchDimensionPrior {
  readonly meanBps: number;
  readonly lowerBps: number;
  readonly upperBps: number;
  readonly evidenceCount: 0;
  readonly confidenceBps: 0;
  readonly basis: "UNINFORMED_SIMULATION_PRIOR";
}

export interface PitchConditionPrior {
  readonly battingEase: PitchDimensionPrior;
  readonly paceAssistance: PitchDimensionPrior;
  readonly spinAssistance: PitchDimensionPrior;
  readonly bounce: PitchDimensionPrior;
}

export interface GeneratedPitchConditions {
  readonly battingEaseBps: number;
  readonly paceAssistanceBps: number;
  readonly spinAssistanceBps: number;
  readonly bounceBps: number;
  readonly seed: number;
  readonly basis: "SEEDED_SIMULATION_SAMPLE";
}

export interface SeasonVenueContext {
  readonly schemaVersion: 1;
  readonly seasonYear: number;
  readonly venueId: string;
  readonly venueName: string;
  readonly city: string;
  readonly identityStatus: VenueIdentityStatus;
  readonly registryVersion: string;
  readonly registrySourceUrls: readonly string[];
  readonly pitchPrior: PitchConditionPrior;
  readonly generatedConditions: GeneratedPitchConditions;
}

const IPL_2026_SCHEDULE_PART_ONE = "https://www.iplt20.com/news/article/bcci-announces-schedule-for-first-phase-of-tata-ipl-2026";
const IPL_2026_SCHEDULE_PART_TWO = "https://www.iplt20.com/news/article/bcci-announces-schedule-for-second-phase-of-tata-ipl-2026";
const IPL_2026_PLAYOFFS = "https://www.iplt20.com/news/article/schedule-for-tata-ipl-2026-playoffs-announced-ahmedabad-to-host-grand-finale";
const BCCI_VENUES = "https://www.bcci.tv/venues";
const IPL_2026_RAIPUR_MATCH = "https://www.iplt20.com/news/article/tata-ipl-2026-match-54-rcb-v-mi-match-report";
const BCCI_JAIPUR_MATCH = "https://www.bcci.tv/matches/239849/rajasthan-under-23s-vs-bihar-under-23s-col-c-k-nayudu-trophy-elite-3-6-nov-2026-239849";

export const IPL_2026_VENUE_REGISTRY: SeasonVenueRegistry = {
  seasonYear: 2026,
  version: "ipl-2026-venue-registry-v1",
  sourceUrls: [IPL_2026_SCHEDULE_PART_ONE, IPL_2026_SCHEDULE_PART_TWO, IPL_2026_PLAYOFFS, BCCI_VENUES],
  venues: [
    { id: "bengaluru-m-chinnaswamy", displayName: "M. Chinnaswamy Stadium", city: "Bengaluru", country: "India", identityStatus: "VERIFIED_GROUND", sourceUrls: [IPL_2026_SCHEDULE_PART_ONE, BCCI_VENUES] },
    { id: "mumbai-wankhede", displayName: "Wankhede Stadium", city: "Mumbai", country: "India", identityStatus: "VERIFIED_GROUND", sourceUrls: [IPL_2026_SCHEDULE_PART_ONE, BCCI_VENUES] },
    { id: "guwahati-barsapara", displayName: "Barsapara Cricket Stadium", city: "Guwahati", country: "India", identityStatus: "VERIFIED_GROUND", sourceUrls: [IPL_2026_SCHEDULE_PART_ONE, BCCI_VENUES] },
    { id: "new-chandigarh", displayName: "New Chandigarh", city: "New Chandigarh", country: "India", identityStatus: "CITY_ONLY", sourceUrls: [IPL_2026_SCHEDULE_PART_ONE, IPL_2026_PLAYOFFS], identityNote: "The schedule releases use differing stadium-name variants; the city-level venue identity is retained until reconciled." },
    { id: "lucknow-ekana", displayName: "Bharat Ratna Shri Atal Bihari Vajpayee Ekana Cricket Stadium", city: "Lucknow", country: "India", identityStatus: "VERIFIED_GROUND", sourceUrls: [IPL_2026_SCHEDULE_PART_ONE, BCCI_VENUES] },
    { id: "kolkata-eden-gardens", displayName: "Eden Gardens", city: "Kolkata", country: "India", identityStatus: "VERIFIED_GROUND", sourceUrls: [IPL_2026_SCHEDULE_PART_ONE, BCCI_VENUES] },
    { id: "chennai-ma-chidambaram", displayName: "M.A. Chidambaram Stadium", city: "Chennai", country: "India", identityStatus: "VERIFIED_GROUND", sourceUrls: [IPL_2026_SCHEDULE_PART_ONE, BCCI_VENUES] },
    { id: "delhi-arun-jaitley", displayName: "Arun Jaitley Stadium", city: "Delhi", country: "India", identityStatus: "VERIFIED_GROUND", sourceUrls: [IPL_2026_SCHEDULE_PART_ONE, BCCI_VENUES] },
    { id: "ahmedabad-narendra-modi", displayName: "Narendra Modi Stadium", city: "Ahmedabad", country: "India", identityStatus: "VERIFIED_GROUND", sourceUrls: [IPL_2026_SCHEDULE_PART_ONE, BCCI_VENUES] },
    { id: "hyderabad-rajiv-gandhi", displayName: "Rajiv Gandhi International Stadium", city: "Hyderabad", country: "India", identityStatus: "VERIFIED_GROUND", sourceUrls: [IPL_2026_SCHEDULE_PART_ONE, BCCI_VENUES] },
    { id: "jaipur-sawai-mansingh", displayName: "Sawai Mansingh Stadium", city: "Jaipur", country: "India", identityStatus: "VERIFIED_GROUND", sourceUrls: [IPL_2026_SCHEDULE_PART_TWO, BCCI_JAIPUR_MATCH] },
    { id: "dharamshala-hpca", displayName: "HPCA Stadium", city: "Dharamshala", country: "India", identityStatus: "VERIFIED_GROUND", sourceUrls: [IPL_2026_SCHEDULE_PART_TWO, BCCI_VENUES] },
    { id: "raipur-shaheed-veer-narayan-singh", displayName: "Shaheed Veer Narayan Singh International Stadium", city: "Raipur", country: "India", identityStatus: "VERIFIED_GROUND", sourceUrls: [IPL_2026_SCHEDULE_PART_TWO, IPL_2026_RAIPUR_MATCH] },
  ],
};

export function getVenueRegistryForSeason(seasonYear: number): SeasonVenueRegistry | null {
  return seasonYear === IPL_2026_VENUE_REGISTRY.seasonYear ? IPL_2026_VENUE_REGISTRY : null;
}

function createNeutralPitchPrior(): PitchConditionPrior {
  const dimension: PitchDimensionPrior = {
    meanBps: 5_000,
    lowerBps: 2_500,
    upperBps: 7_500,
    evidenceCount: 0,
    confidenceBps: 0,
    basis: "UNINFORMED_SIMULATION_PRIOR",
  };
  return {
    battingEase: { ...dimension },
    paceAssistance: { ...dimension },
    spinAssistance: { ...dimension },
    bounce: { ...dimension },
  };
}

function sampleDimension(seed: number, dimension: string, prior: PitchDimensionPrior): number {
  const random = createRandomSource(deriveSeed(seed, "venue-pitch", dimension));
  return prior.lowerBps + Math.round(random.next() * (prior.upperBps - prior.lowerBps));
}

export function createSeasonVenueContext(
  seed: number,
  seasonYear: number,
  venueId: string,
): SeasonVenueContext {
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffff_ffff) {
    throw new Error("venue context seed must be an unsigned 32-bit integer");
  }
  const registry = getVenueRegistryForSeason(seasonYear);
  if (!registry) throw new Error("no verified venue registry is available for this season");
  const venue = registry.venues.find((item) => item.id === venueId);
  if (!venue) throw new Error("venue is not registered for the selected season");

  const pitchPrior = createNeutralPitchPrior();
  const contextSeed = deriveSeed(seed, "venue-context", String(seasonYear), venueId);
  return {
    schemaVersion: 1,
    seasonYear,
    venueId: venue.id,
    venueName: venue.displayName,
    city: venue.city,
    identityStatus: venue.identityStatus,
    registryVersion: registry.version,
    registrySourceUrls: [...venue.sourceUrls],
    pitchPrior,
    generatedConditions: {
      battingEaseBps: sampleDimension(contextSeed, "battingEase", pitchPrior.battingEase),
      paceAssistanceBps: sampleDimension(contextSeed, "paceAssistance", pitchPrior.paceAssistance),
      spinAssistanceBps: sampleDimension(contextSeed, "spinAssistance", pitchPrior.spinAssistance),
      bounceBps: sampleDimension(contextSeed, "bounce", pitchPrior.bounce),
      seed: contextSeed,
      basis: "SEEDED_SIMULATION_SAMPLE",
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isBps(value: unknown): value is number {
  return Number.isSafeInteger(value) && Number(value) >= 0 && Number(value) <= 10_000;
}

function isPitchDimensionPrior(value: unknown): value is PitchDimensionPrior {
  if (!isRecord(value)) return false;
  return value.meanBps === 5_000 &&
    value.lowerBps === 2_500 &&
    value.upperBps === 7_500 &&
    value.evidenceCount === 0 &&
    value.confidenceBps === 0 &&
    value.basis === "UNINFORMED_SIMULATION_PRIOR";
}

export function isValidSeasonVenueContext(value: unknown): value is SeasonVenueContext {
  if (!isRecord(value) || value.schemaVersion !== 1 ||
      !Number.isSafeInteger(value.seasonYear) ||
      typeof value.venueId !== "string" || !value.venueId.trim() ||
      typeof value.venueName !== "string" || !value.venueName.trim() ||
      typeof value.city !== "string" || !value.city.trim() ||
      (value.identityStatus !== "VERIFIED_GROUND" && value.identityStatus !== "CITY_ONLY") ||
      typeof value.registryVersion !== "string" || !value.registryVersion.trim() ||
      !Array.isArray(value.registrySourceUrls) ||
      value.registrySourceUrls.length === 0 ||
      !value.registrySourceUrls.every((url) => typeof url === "string" && url.startsWith("https://")) ||
      !isRecord(value.pitchPrior) || !isRecord(value.generatedConditions)) return false;
  const registry = getVenueRegistryForSeason(Number(value.seasonYear));
  if (!registry || value.registryVersion !== registry.version) return false;
  const venue = registry.venues.find((item) => item.id === value.venueId);
  if (!venue || venue.displayName !== value.venueName || venue.city !== value.city ||
      venue.identityStatus !== value.identityStatus ||
      value.registrySourceUrls.length !== venue.sourceUrls.length ||
      value.registrySourceUrls.some((url, index) => url !== venue.sourceUrls[index])) return false;
  const prior = value.pitchPrior;
  if (!isPitchDimensionPrior(prior.battingEase) ||
      !isPitchDimensionPrior(prior.paceAssistance) ||
      !isPitchDimensionPrior(prior.spinAssistance) ||
      !isPitchDimensionPrior(prior.bounce)) return false;
  const generated = value.generatedConditions;
  return isBps(generated.battingEaseBps) &&
    generated.battingEaseBps >= prior.battingEase.lowerBps &&
    generated.battingEaseBps <= prior.battingEase.upperBps &&
    isBps(generated.paceAssistanceBps) &&
    generated.paceAssistanceBps >= prior.paceAssistance.lowerBps &&
    generated.paceAssistanceBps <= prior.paceAssistance.upperBps &&
    isBps(generated.spinAssistanceBps) &&
    generated.spinAssistanceBps >= prior.spinAssistance.lowerBps &&
    generated.spinAssistanceBps <= prior.spinAssistance.upperBps &&
    isBps(generated.bounceBps) &&
    generated.bounceBps >= prior.bounce.lowerBps &&
    generated.bounceBps <= prior.bounce.upperBps &&
    Number.isSafeInteger(generated.seed) && Number(generated.seed) >= 0 &&
    Number(generated.seed) <= 0xffff_ffff &&
    generated.basis === "SEEDED_SIMULATION_SAMPLE" &&
    generated.battingEaseBps === sampleDimension(Number(generated.seed), "battingEase", prior.battingEase) &&
    generated.paceAssistanceBps === sampleDimension(Number(generated.seed), "paceAssistance", prior.paceAssistance) &&
    generated.spinAssistanceBps === sampleDimension(Number(generated.seed), "spinAssistance", prior.spinAssistance) &&
    generated.bounceBps === sampleDimension(Number(generated.seed), "bounce", prior.bounce);
}
