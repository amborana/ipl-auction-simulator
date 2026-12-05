# Assumptions, Unknowns, Dependencies and Blockers

**Version:** 1.0  
**Last reviewed:** 2026-12-05

This document separates agreed direction from assumptions that must be tested. An assumption is not a fact. A blocker is something that prevents a safe or meaningful next step.

## 1. Working assumptions

| ID | Assumption | Confidence | How to validate | Owner |
|---|---|---:|---|---|
| A-01 | Core audience enjoys deep franchise management more than manual batting controls | Medium | 8–12 interviews and prototype tests | Product |
| A-02 | Auction strategy is the strongest initial hook | Medium | Compare auction-only prototype with career-loop prototype | Product |
| A-03 | Players value multi-season career continuity | Medium | Observe repeat-session behaviour | Product |
| A-04 | Nine autonomous rivals create meaningful differentiation | Medium | Blind rival-identification playtest | Game design |
| A-05 | Fictional player pool is acceptable for an early prototype | Medium | Test comprehension and preference | Product |
| A-06 | Offline-first matters enough to justify local architecture | Medium | Ask target users; measure offline use cases | Product/engineering |
| A-07 | Web-first is a useful development/distribution path | Medium | Test mobile browser usability and acquisition | Product |
| A-08 | Real IPL branding/data is not required to prove the core loop | High | Prototype with fictional clubs and players | Product/legal |
| A-09 | A deterministic TypeScript engine can handle target season/auction workload | Medium | Benchmark spike on low/mid-range devices | Engineering |
| A-10 | Optional cloud sync can be deferred | Medium | Validate single-device prototype use | Product |\n| A-11 | A complete free-to-play core can attract and retain users without paid gameplay advantages | Low | Prototype playtests, retention cohorts and player interviews | Product |\n| A-12 | Optional cosmetics/supporter funding could help sustain development without fragmenting the player base | Low | Concept tests and cost modelling; do not build before evidence | Product |

## 2. Decisions required before production scope is frozen
1. Exact first target platform: desktop web, mobile web, Android, or responsive web simultaneously.
2. First target player: hardcore IPL auction fan, cricket statistics enthusiast, sports-management player, or casual cricket fan.
3. Career scope: current-era fictionalised IPL-style universe vs historically selectable IPL seasons.
4. Real player names/statistics: permitted data sources and legal basis.
5. Team/franchise identity: licensed official clubs or fictional equivalents.
6. Role depth: are owner/manager/coach/captain all fully playable at first release, or is manager the first complete role?
7. Match scope for MVP: season outcomes only, simplified tactical match centre, or full match simulation.
8. Optional funding approach, if any, and the operating-cost ceiling compatible with a genuinely free core.
9. Whether cloud sync is a launch requirement.
10. Whether multiplayer is a real product requirement or a future possibility.

## 3. Hard blockers / high-risk dependencies

### B-01 — Data and intellectual-property rights
Real team marks, IPL branding, player images/likeness, official datasets and audio may require licences or legal review. Do not assume publicly viewable data is reusable. **Workaround:** use fictional teams, fictional prospects and independently authored rules while rights are investigated.

### B-02 — Cricket domain validation
Auction rules, player roles, squad construction, Impact Player and season rules change by season and format. A knowledgeable cricket rules reviewer is needed before claiming authenticity. **Workaround:** version a clearly labelled custom ruleset and test it against published rules.

### B-03 — Product differentiation
The market already contains cricket manager games with auctions, career, scouting, youth development and tactical matches. A broad feature list is not enough. **Workaround:** validate the specific combination of evolving franchise culture, leadership politics, independent rival memory and multi-role career as the unique promise.

### B-04 — Offline simulation architecture
The local game must simulate without a backend. Avoid maintaining two competing implementations. **Gate:** build a browser proof that creates a career, runs a seeded auction and persists results offline.

### B-05 — Scope and solo-development capacity
The full vision is closer to a multi-year game product than a small utility. 3D, voice commentary, official datasets, Android, cloud sync and deep match simulation multiply cost. **Workaround:** prototype one complete loop and cut deferred features aggressively.

### B-06 — Simulation balance and credibility
Player ratings, auction valuations, AI bidding and match probabilities can feel arbitrary. **Gate:** deterministic test fixtures, distribution tests, calibration against reference samples and human review.

### B-07 — Save compatibility
A multi-season game is only trustworthy if saves survive updates. **Gate:** versioned schema, migration tests, export/import and recovery before public beta.

### B-08 — Commercial and privacy compliance
Payments, user accounts, analytics, minors, privacy notices, consumer law, store policies and regional tax obligations require specialist review before launch.

## 4. Non-blockers for prototype
No official licences, no 3D, no commentary voice, no cloud backend, no multiplayer, no selected optional funding model, no full match engine, no complete historical database. Free-to-play itself is a product requirement, not a blocker. Do not let these stop a fictional vertical slice.

## 5. Dependency order
Product promise → ruleset scope → data/rights strategy → offline simulation spike → domain model → local save → auction vertical slice → playtest → rival culture/youth → season/match systems → cloud/platform → commercial launch.

## 6. Risk register
Review probability and impact at each milestone. Escalate any rights uncertainty, save corruption, non-deterministic simulation bug, unbounded infrastructure cost or inability to explain game outcomes.
