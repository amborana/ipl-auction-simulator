# Player development and coaching

## Purpose

Provide a transparent training loop for players signed to a franchise. Skill, potential, fatigue and morale values are generated simulation attributes, not official IPL ratings or claims about actual player ability.

## Development profiles

- A profile is created when a player signs with a franchise.
- Batting, bowling, fielding, fitness and mental attributes are stored in basis points.
- Initial attributes and potential are generated deterministically from the career seed, player ID and broad role category.
- Every profile is labelled SIMULATED and is saved with the career.
- Older saves hydrate profiles from their existing signed-player roster.

## Training plans

- Focus: batting, bowling, fielding, fitness or mental skills.
- Intensity: low, balanced or high.
- A hired coach can be assigned. Matching coach roles receive the full skill bonus; other staff roles receive a reduced bonus.
- Training gains are deterministic for a given career seed, player, session number, focus, intensity and coach.
- Skill cannot exceed the profile's simulated potential.
- Each player has five sessions in this initial development plan. Higher intensity adds more fatigue and can reduce morale.

## Limitations and evidence boundaries

This slice does not model match-result effects, age curves, injuries, recovery schedules, player-specific real-world training needs or long-term seasonal progression. No generated attribute should be described as a factual rating. Real player identities do not imply real player skill or potential estimates.
