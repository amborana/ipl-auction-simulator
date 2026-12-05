# Product Requirements Document

**Version:** 1.1  
**Status:** Product direction agreed; balancing and validation remain open  
**Last updated:** 2026-12-04

## Vision
Create a deep, replayable IPL franchise-management career in which the user builds an organisation, competes in auctions, develops people, manages relationships and responds to a living cricket world across many seasons.

## Experience
The player may act as owner, director/team manager, head coach or captain. Role changes authority, information access and responsibilities. A career can use an existing franchise or a custom club. Meaningful decisions and believable long-term stories take priority over visual spectacle.

## Design pillars
1. Organisational depth: ownership, leadership, staff, culture, finance and facilities.
2. Independent world: rival franchises pursue their own goals and evolve without centring every event on the user.
3. Recruitment mastery: auction planning, scouting, contracts and alternatives reward preparation.
4. Player development: potential is uncertain; growth has varied outcomes and trade-offs.
5. Explainable outcomes: major decisions expose contributing factors without pretending outcomes are certain.
6. Career continuity: events, records, relationships and world state persist across seasons.
7. Integrity: factual player history is distinguished from fictional and simulated content.

## Core career loop
1. Create career, choose role, franchise and ruleset.
2. Review objectives, squad, finances, leadership and world briefing.
3. Evaluate player pool, roster needs, retention and pre-auction signings.
4. Scout, shortlist and prepare multiple auction strategies.
5. Run unlimited mock auctions; the career auction uses a separate seed and live rival decisions.
6. Complete roster and staff, resolve contracts and roles.
7. Manage training, development, morale, fitness and selection.
8. Compete in a season; review standings, fixtures, match centre and results.
9. Handle reviews, offers, transfers, retirements, awards and progression.
10. Advance with persistent world memory.

## Auction requirements
- Configurable purse, roster, overseas limits, player sets, base prices, bid increments, accelerated/unsold rounds, retention/RTM and pre-auction rules.
- Current custom format includes three pre-auction signings per team.
- Planner includes squad-gap analysis, role filters, shortlist, valuation, maximum bid, fallback targets, budget buckets and saved strategies.
- Mock auctions use disposable seeds; career auction uses a separate seed.
- Enforce purse and roster invariants server-side and record an immutable event log.

## Rival franchise AI
Nine rival franchises each have owner/director/coach/captain personalities, authority, relationships, culture, purse, squad needs, valuations, alternatives, risk tolerance, urgency and recruitment memory. Culture spans youth preference, spending risk, loyalty/churn, cricket philosophy, leadership style, academy-vs-buying, versatility and data-vs-intuition. AI uses weighted priorities, hard constraints, persistent memory and bounded seeded randomness. It should be imperfect and explainable; LLM decisions are not required.

## People and culture
Leadership and staff may disagree. Authority, incentives, ambition and relationships shape decisions. Culture influences morale, mentoring, recruitment, retention and opportunity but never overrides player skill. Culture may evolve after ownership changes, poor seasons, new leadership or success.

## Player data and development
Support verified real players where sourcing and rights permit, plus generated fictional prospects. Identity and sourced facts are separate from career state. Factual fields require provenance, season/period and confidence; never fabricate historical statistics. Scouts reveal uncertain potential and role fit; trials improve information. Training includes batting technique, power, pace, spin, death bowling, fielding, fitness and mental conditioning. Workload trades off against fatigue/injury. Development depends on age, potential, coaching, learning traits, opportunity and morale. Late bloomers, stagnation, role changes and injuries are possible. AI teams develop players too.

## Match management
Early match experiences are text-first: preview, scorecard, event timeline, tactical options and report. No full broadcast or delivery physics simulator in early milestones. Later decisions show contextual estimate ranges shaped by skill, handedness, phase, pitch, dew, fatigue, confidence, pressure, field and tactics. Estimates are not guarantees. Use seeded randomness and calibration tests; explanations must be based on structured simulation data.

## Season and career
Support schedule, table, NRR, playoffs, awards, records, transfers/offers, contracts, captaincy, retirement, staff changes, job progression and legacy. Rulesets are versioned for historical/fantasy/custom careers.

## Free-to-play requirement and monetisation
The game must be genuinely free to play, not a timed trial or restricted demo. The complete core career loop—including auctions, squad management, seasons, progression, local saves and offline play—must remain accessible without payment. No gameplay advantage, player ratings, scouting certainty, auction priority, progression speed or match outcome may be sold. Any future revenue must be optional and non-pay-to-win (for example, voluntary supporter purchases or cosmetics). No monetisation model is approved yet. See [MONETISATION](MONETISATION.md).

## Non-functional requirements
Responsive UI; local saves and export; offline-first PWA; optional cloud sync; deterministic seeded simulation; tests for invariants/distributions/reproducibility; accessible navigation; privacy minimisation; no secrets committed; measurable performance and cost budgets.

## Success criteria
A new player can start without a tutorial wall; repeated auctions feel different; rivals are recognisable; prospects develop in varied ways; results are explainable; offline saves are reliable; the game is engaging before advanced match simulation.
