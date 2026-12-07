# Phase 2 — Franchise identity and culture acceptance criteria

Every criterion below is required to have executable BDD, unit/property coverage and Selenium workflow coverage before this feature can merge.

| ID | Acceptance criterion | BDD scenario | Unit/property coverage | Selenium journey |
|---|---|---|---|---|
| AC-CULT-001 | A user can select a clearly labelled simulation culture archetype; the profile is saved/restored and affects player-market fit and rival bidding strategy. | `@AC-CULT-001` | `franchise-culture.test.ts` | `career-setup.smoke.mjs` |

## Product and evidence boundaries

- Culture archetypes are fictional simulation parameters, not factual descriptions of IPL franchise behaviour, owners, coaches or staff.
- Player age and experience affect fit only when those fields are available; missing evidence receives neutral fit.
- Existing explicit per-player culture-fit overrides take precedence over archetype-derived fit.
- Old career saves without a culture profile remain valid and use the neutral fallback.
