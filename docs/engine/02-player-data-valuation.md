# Component 02 — Player data and valuation

**Implementation status:** Implemented baseline across PR #28, #34 and #35; identity review remains incomplete.  
**Priority:** P0/P1 — required for credible recruitment decisions  
**Primary language:** TypeScript for ingestion contracts and runtime features; optional Python for later offline model training.

## 1. Purpose

Provide an auditable, season-aware player information layer and estimate player contribution without confusing official auction reserve price with player ability or a franchise's willingness to pay.

## 2. Responsibilities

- Import official auction-register fields for supported seasons.
- Import and aggregate match performance from approved sources such as Cricsheet.
- Resolve identities across source systems and report ambiguous matches.
- Preserve source, retrieval date, effective season, licence/attribution and raw values.
- Derive role-aware performance features and sample-size measures.
- Produce a global performance estimate with uncertainty and explanation.
- Expose data completeness so agents can avoid false precision.

## 3. Non-responsibilities

- Choosing whether a franchise should bid.
- Applying franchise squad need to the global player-performance estimate.
- Making up nationality, age, capped status, injury status, reserve price or registration.
- Treating a simulated match result as real-world evidence.
- Guaranteeing future player performance.

## 4. Data layers

Keep four layers separate:

1. **Source records:** immutable source payloads and provenance.
2. **Canonical identity:** stable internal player ID and reviewed source aliases.
3. **Season statistics/features:** derived aggregates with exact source window and calculation version.
4. **Estimates:** model output, confidence/uncertainty, model version and explanation.

Suggested conceptual structures:

```ts
interface PlayerIdentity {
  playerId: string;
  displayName: string;
  aliases: string[];
}

interface PlayerAuctionRegistration {
  playerId: string;
  season: number;
  country?: string;
  role?: string;
  cappedStatus?: "capped" | "uncapped" | "unknown";
  registered: boolean;
  officialBasePriceLakhs?: number;
  auctionSet?: string;
  source: DataProvenance[];
}

interface PlayerEstimate {
  playerId: string;
  season: number;
  expectedContribution: number;
  uncertainty: number;
  confidence: "low" | "medium" | "high";
  featureVersion: string;
  explanation: string[];
}
```

Unknown fields remain optional/unknown; never coerce unknown to Indian, uncapped or a default official price.

## 5. Valuation layers

### Global player estimate

Use role-normalised and recency-weighted evidence:
- batting: runs, average, strike rate, boundary rate, consistency, innings and balls faced;
- bowling: wickets, economy, average, strike rate, overs and role/phase where available;
- all-round contribution: combine batting and bowling without double-counting;
- fielding: include only where data is reliable and consistently available;
- context: competition, innings role, opposition/venue where trustworthy;
- uncertainty: sample size, missingness, recency and data quality.

Shrink sparse samples toward a conservative role/competition prior and widen uncertainty. A player with no usable statistics should receive an explicitly low-confidence prior or no estimate, not a fabricated precise rupee value.

### Market-price calibration

Historical auction prices can help calibrate the relationship between expected contribution and market demand, but only when player identity, season, auction type and actual sale price are verified. Reserve price is not a training label for player ability. Unsold players and incomplete records need explicit treatment.

### Franchise-specific value boundary

This component outputs global evidence and an estimate. Franchise-specific fit and willingness-to-pay belong to the agent layer. Do not bake a team's role gap into a supposedly universal player rating.

## 6. Implementation plan

1. Define provenance schema, source registry and canonical player identity model.
2. Implement official auction-register importer for one supported season; validate counts, required fields and reserve-price slabs.
3. Build identity matching against existing player IDs and Cricsheet aliases; produce unmatched/ambiguous review reports.
4. Implement season-stat repository and role-aware feature calculation with tests.
5. Implement transparent baseline estimate and uncertainty.
6. Add historical back-test tooling and calibration report before considering ML models.
7. Version every importer, feature definition and estimate model.

## 7. Data quality and test strategy

- Required-field and schema validation for each official register.
- Duplicate and alias collision detection.
- Referential integrity from statistics to canonical player IDs.
- Reconciliation reports: imported rows, matched, unmatched, ambiguous, duplicate, missing.
- No future-season statistics in historical decision contexts.
- Hand-calculated fixtures for batting, bowling and all-round features.
- Tests for sparse sample, zero denominator, missing innings and outlier performance.
- Calibration/error metrics split by role, season and sample-size bucket.
- Licence/attribution metadata retained for every source.

## 8. Risks and open questions

- Official PDF extraction may require manual QA and a versioned correction file.
- Cricsheet player names and auction-register names may not match exactly.
- Domestic competitions and non-IPL T20 data may be incomplete or unavailable.
- Player roles are not always stable or consistently defined.
- Age, injury and availability are sensitive to source quality and date.
- Model value must not be presented as actual market value or guaranteed salary.

## 9. Exit criteria

One season's official player register is imported and audited; identity coverage is measured; feature calculations are reproducible; estimates carry uncertainty and explanations; all player facts have provenance; no missing field is silently invented.


## Current implementation evidence (6 December 2026)

PR #28 supplies season-aware IPL player-season records and Cricsheet-derived aggregates. PR #34 adds a deterministic role-aware valuation with recency, confidence and explicit simulated-value output; malformed statistics and unsafe value arithmetic are rejected. PR #35 imports the official 2027 final auction list separately from performance data. Its current identity reconciliation has 23 unique exact matches and 259 records requiring manual review. Do not fuzzy-match unresolved identities or infer registration from Cricsheet participation.