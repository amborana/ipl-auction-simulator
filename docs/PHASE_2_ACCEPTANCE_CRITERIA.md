# Phase 2 — Franchise identity and culture acceptance criteria

Every criterion below is required to have executable BDD, unit/property coverage and Selenium workflow coverage before this feature can merge.

| ID | Acceptance criterion | BDD scenario | Unit/property coverage | Selenium journey |
|---|---|---|---|---|
| AC-CULT-001 | A user can select a clearly labelled simulation culture archetype; the profile is saved/restored and affects player-market fit and rival bidding strategy. | `@AC-CULT-001` | `franchise-culture.test.ts` | `career-setup.smoke.mjs` |
| AC-LEAD-001 | A user can select a governance model; its role placeholders, domain decision rights and approval requirements are validated, saved/restored and visible in the career. | `@AC-LEAD-001` | `leadership-authority.test.ts` | `career-setup.smoke.mjs` |
| AC-STAFF-001 | A user can recruit fictional specialist staff on multi-season contracts; hiring obeys staffing authority, salary floors and the separate staff budget, and survives save/restore. | `@AC-STAFF-001` | `staff-management.test.ts` | `career-setup.smoke.mjs` |
| AC-DYN-001 | Player/staff morale and simulated relationships are explainable, respond to team meetings and mediation, and persist across save/restore. | `@AC-DYN-001` | `team-dynamics.test.ts` | `career-setup.smoke.mjs` |
| AC-DEV-001 | A signed player receives a simulated development profile; coached training improves the selected skill within potential, tracks fatigue/session limits and persists across save/restore. | `@AC-DEV-001` | `player-development.test.ts` | `career-setup.smoke.mjs` |
| AC-RIVAL-001 | Rival reports derive bid/pass tendencies, role activity and confidence ranges solely from public accepted auction events; reports rebuild after save/restore and never expose private strategy state. | `@AC-RIVAL-001` | `opponent-intelligence.test.ts` | `auction-room.smoke.mjs` |
| AC-VENUE-001 | A 2026 career can select a schedule-listed venue; sourced identity, city-only ambiguity, neutral pitch priors and seeded bounded conditions survive career save/restore without inventing venue-specific pitch ratings. | `@AC-VENUE-001` | `venue-context.test.ts` | `career-setup.smoke.mjs` |
| AC-SAVE-001 | Supported schema-3 saves migrate safely; current saves validate; invalid metadata is rejected; the setup screen shows a recovery notice; legacy and future-version records are preserved and never rewritten, including after starting a new career. | `@AC-SAVE-001` | `career-migrations.test.ts` | `career-save-recovery.smoke.mjs` |
| AC-SAVE-002 | Existing IndexedDB v1 career records survive upgrade to v2, with both career and auction object stores available after upgrade. | `@AC-SAVE-002` | `career-store.test.ts` | `career-store.smoke.mjs` |

## Product and evidence boundaries

- Culture archetypes are fictional simulation parameters, not factual descriptions of IPL franchise behaviour, owners, coaches or staff.
- Player age and experience affect fit only when those fields are available; missing evidence receives neutral fit.
- Existing explicit per-player culture-fit overrides take precedence over archetype-derived fit.
- Old career saves without a culture profile remain valid and use the neutral fallback.


## Leadership and evidence boundaries

- Governance models are simulation configurations, not claims about the actual governance structures of real IPL franchises.
- Leadership seats use generic role placeholders by default. No real owner, director, coach or captain is inferred or fabricated.
- A role outside the configured authority for a decision domain receives an explicit APPROVAL_REQUIRED result with the authorized roles listed.
- This slice establishes the domain authority model and career visibility; approval workflows and staff hiring/contract management are separate future slices.


## Staff recruitment boundaries

- Staff candidates are fictional generated profiles, not real-world IPL staff identities.
- The staff budget is a separate simulation budget and does not deduct from the player auction purse.
- Contracts reserve their full salary commitment for the selected term at signing; this slice does not yet implement renewals, release compensation or annual payroll progression.
- Hiring requires a role authorized for the franchise's STAFFING decision domain.


## Team dynamics boundaries

- Initial morale, chemistry, trust and tension are explicitly simulated baselines, not assessments of real people.
- Team meetings and mediation are management actions with deterministic, bounded effects and an event history.
- Match-performance-driven morale, personality inference and hidden real-person chemistry are not included until a reliable match and player-context model exists.


## Player development boundaries

- Skill attributes and potential are explicitly simulated; they are not official IPL ratings or claims about actual player ability.
- Training gains are deterministic, bounded and influenced by the assigned simulated coach's role and skill profile.
- Intensity trades skill growth against fatigue and morale. Five sessions are available per player in this initial slice.
- Match performance, age curves, injury risk, recovery schedules and long-term seasonal progression are not yet modelled.


## Public rival intelligence boundaries

- Opponent reports are reconstructed from accepted public bid/pass commands in the auction event log; the event log is the persisted source of truth.
- Bid participation uses a transparent Beta(1,1) prior and 95% Wilson interval. Confidence labels depend on the number of public observations.
- A lack of observations is reported as insufficient evidence with a full uncertainty interval; it is never converted into a confident behavioural claim.
- Reports do not read rival culture archetypes, private bidder parameters, hidden memory or internal franchise state.
- Public-event reports are descriptive only in this slice; they do not automatically train policies or mutate rival bidding strategies.


## Venue and pitch context boundaries

- The initial registry covers the 2026 IPL season only, using official IPL schedule releases and BCCI venue records. Other seasons intentionally have no registry until season-specific evidence is added.
- A city-only entry is retained where official schedule releases use differing ground-name variants; the system does not guess a stadium identity.
- Every venue starts with broad, neutral pitch priors (25–75 on a 0–100 scale), zero venue-specific observations and zero evidence confidence.
- Generated batting-ease, pace-assistance, spin-assistance and bounce values are deterministic seeded simulation samples, not observed pitch ratings or forecasts.
- Historical match observations, weather, curator reports, boundary dimensions and match-day deterioration are not inferred or fabricated in this slice.


## Career save compatibility boundaries

- The IndexedDB database version and each record's schema version are independent. The database upgrades from v1 to v2 to add the auction object store while preserving the existing career object store and records.
- Career record schema 3 migrates to schema 4 by recovering the initial purse from the selected franchise's saved purse. Schema 4 is validated as current.
- Schema 1 remains a legacy fictional demo save and is not auto-converted into a real IPL career.
- Unknown/future schema records and malformed records are preserved; they are not restored or rewritten by the current client.
- Migration is non-destructive and must never infer player identity, registration, nationality, or franchise membership.
