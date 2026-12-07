# Component 04 — Franchise identity, coaching and pitch context

**Implementation status:** Partial in PR #43; season venue registry and neutral pitch-prior scaffold only. Full franchise identity/coaching context remains future work.  
**Priority:** P1 — supports agent differentiation  
**Primary language:** TypeScript configuration and domain models.

## 1. Purpose

Describe what makes each franchise's simulated cricket operation distinctive: recruitment philosophy, coaching preferences, home venues, pitch-condition beliefs, tactical priorities and development horizon. This component supplies context to agents; it does not make auction decisions.

## 2. Responsibilities

- Store configurable franchise identity and strategy archetypes.
- Represent home venues and season-specific pitch-condition distributions.
- Represent coaching preferences as explicit simulation parameters.
- Define team philosophy and recruitment preferences.
- Track confidence and provenance for factual venue/context inputs.
- Allow user edits and career-specific overrides.

## 3. Evidence policy

Do not hardcode unverified claims such as "this franchise always prefers spin" or assign private coaching philosophies to real staff. Use clearly labelled fictional/simulation archetypes by default. If public evidence is used, store the source, date, scope and confidence. A venue does not have one permanent pitch: conditions vary by match, curator, season, weather and preparation.

## 4. Conceptual model

```ts
interface FranchiseIdentity {
  franchiseId: string;
  displayName: string;
  homeVenues: VenueReference[];
  strategyProfileId: string;
  coachingProfileId: string;
}

interface StrategyProfile {
  id: string;
  preferences: Record<string, number>;
  riskTolerance: number;
  developmentHorizon: "win-now" | "balanced" | "rebuild";
  provenance: "simulation-archetype" | "public-evidence" | "user-custom";
}

interface PitchConditionModel {
  venueId: string;
  season: number;
  spinAssistance: Distribution;
  paceAssistance: Distribution;
  bounce: Distribution;
  battingEase: Distribution;
  evidence: DataProvenance[];
}
```

Use distributions/ranges rather than single absolute ratings. Keep observed venue history separate from generated match-day conditions.

## 5. Context dimensions

- Pitch: pace assistance, spin assistance, bounce, grip, batting ease and deterioration.
- Venue: boundary dimensions, altitude/weather where sourced, typical scoring distribution with sample size.
- Coaching: tactical emphasis, player development focus, role flexibility and selection tendencies.
- Team philosophy: aggression, stability, adaptability, youth/proven-player balance and resource allocation.
- Development environment: training focus and opportunity allocation, initially simulated rather than presented as factual.

## 6. Implementation plan

1. Define neutral strategy and coaching profile schemas.
2. Create editable simulation archetypes with explicit parameter ranges.
3. Add venue registry and season-specific evidence model.
4. Add match-day pitch generation as a separate simulation input, seeded and bounded by venue priors.
5. Pass only relevant derived context into franchise agents and match simulation.
6. Add user overrides and save versioning.
7. Add source/provenance review workflow for any real-world franchise-specific data.

## 7. Test strategy

- Profile validation and parameter bounds.
- Unknown venue/pitch data falls back to broad uncertainty, not fabricated certainty.
- Same seed and venue prior reproduce the same generated conditions.
- User overrides do not mutate shared default profiles.
- Strategy changes influence agent preference in controlled scenarios.
- Historical pitch observations are not leaked into seasons before the observation date.

## 8. Exit criteria

All ten franchises can load editable, clearly labelled profiles; venue conditions are represented as uncertain and season-specific; agent behaviour changes from profile inputs; no unsupported real-world coaching or pitch claims are presented as facts.


## Current implementation evidence (6 December 2026)

PR #34 has franchise-specific bidding strategy parameters, but those are auction decision settings, not a complete franchise identity/coaching/context model. Venue distributions, coaching preferences, home-condition evidence and franchise-culture systems remain unimplemented. Keep all archetypes explicitly simulated unless supported by cited public evidence.

## Current implementation evidence (7 December 2026)

PR #43 adds an official-source-backed IPL 2026 venue registry, preserving New Chandigarh as a city-level identity while schedule releases use differing ground-name variants. All venues use neutral broad pitch priors with zero venue-specific observations; match-day condition samples are deterministic simulation values and are not historical ratings. Older seasons remain unsupported until season-specific venue evidence is reconciled. Sources: [IPL 2026 first-phase schedule](https://www.iplt20.com/news/article/bcci-announces-schedule-for-first-phase-of-tata-ipl-2026), [IPL 2026 second-phase schedule](https://www.iplt20.com/news/article/bcci-announces-schedule-for-second-phase-of-tata-ipl-2026), [BCCI venue directory](https://www.bcci.tv/venues), [IPL 2026 playoffs venue announcement](https://www.iplt20.com/news/article/schedule-for-tata-ipl-2026-playoffs-announced-ahmedabad-to-host-grand-finale).
