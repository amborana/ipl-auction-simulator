# Development Roadmap

**Version:** 1.2  
**Planning style:** Milestone-based; dates only after estimates  
**Last updated:** 2026-12-05

## Discovery — Prototype 0
Validate target audience and differentiating promise; review one prototype ruleset; prepare fictional player/franchise content; prove offline TypeScript simulation and local persistence.

**Exit:** at least five observed prototype sessions, one documented target segment, reproducible seeded auction, offline save/reload, and a decision to proceed/revise/stop.

## M0 — Foundation (Alpha 0.1)
Repository conventions, CI, React/Vite shell, domain model, player identity/provenance, career creation, local save/load and import/export. Add Spring Boot only when cloud account/sync needs are validated.

**Exit:** clean local setup, app builds, tests run, career shell can be created and saved locally.

## M1 — Player registry and franchise data
Sourced player schema/import validation, provenance, franchise configuration, ruleset model, search/filter/profile.

**Exit:** verified sample data loads and queries without mixing factual and simulated fields.

## M2 — Auction vertical slice (Alpha 0.2)
Auction ruleset, purse/roster invariants, planner, shortlist, saved strategies, AI bidding and event log.

**Exit:** repeatable seeded mock auction; no invalid purse/roster state; agents behave differently.

## M3 — Rival intelligence and culture (Alpha 0.3)
Culture profiles, leadership personalities/authority, persistent memories, rival reports, staff recruitment and relationships.

**Exit:** rivals remain distinguishable across seasons and make explainable imperfect decisions.

## M4 — Youth and development (Alpha 0.4)
Generated prospects, uncertain scouting, academy, net training, workload, opportunities and progression.

**Exit:** players develop differently; training has trade-offs; potential is not a guarantee.

## M5 — Season and match management (Alpha 0.5)
Schedule, standings, NRR, playoffs, match preview, probabilistic engine, text timeline, tactical choices and report.

**Exit:** seeded seasons pass invariant/distribution checks; major outcomes are explainable.

## M6 — Offline sync and Android
Offline outbox, conflict handling, backup/export, optional cloud sync, Capacitor packaging and device tests.

## M7 — Presentation and commercial readiness
Original audio/commentary, selective 3D/animation, accessibility/performance polish, rights review, monetisation validation and store preparation.

## Deferred
Full broadcast-style cricket, physics-heavy ball-by-ball simulation, multiplayer, real commentator voice cloning and unlicensed likeness/branding.
