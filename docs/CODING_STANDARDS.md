# Engineering Principles and Coding Standards

**Version:** 1.0  
**Status:** Required project standard  
**Last reviewed:** 2026-12-05

This document defines how the project should be designed, implemented, reviewed and tested. The repository-level [AGENTS.md](../AGENTS.md) is the concise instruction set for coding agents and contributors.

## 1. Design principles

### SOLID, applied pragmatically
- **Single Responsibility:** a module should have one coherent reason to change. Separate delivery resolution from plan selection, pitch modelling, form updates, event formatting and persistence.
- **Open/Closed:** add new delivery tactics, pitch archetypes or AI policies through explicit strategy/policy boundaries where variation is expected; avoid giant switch statements spread across the codebase.
- **Liskov Substitution:** implementations of an interface must preserve its documented contract. Prefer composition and small policy interfaces over deep class hierarchies.
- **Interface Segregation:** expose narrow ports such as `CareerReader`, `CareerWriter`, `RandomSource`, `MatchEventSink`; do not force consumers to depend on unrelated operations.
- **Dependency Inversion:** domain and simulation modules own their abstractions; browser storage, HTTP, analytics and UI depend on those abstractions, never the reverse.

SOLID is a tool for reducing change cost, not a requirement to create an interface for every class.

### Other principles
- **Separation of concerns:** presentation, orchestration, rules, simulation, data access and external integrations remain separate.
- **High cohesion / low coupling:** group code around a single domain capability and keep dependencies explicit.
- **Composition over inheritance:** assemble tactics, traits, conditions and policies as data and small collaborators.
- **KISS:** choose the simplest design that can support the confirmed requirements.
- **YAGNI:** do not build multiplayer, cloud services, 3D, microservices or generic plugin frameworks before there is a validated need.
- **DRY with judgement:** remove duplicated business rules, but do not force unrelated concepts into a generic abstraction merely because their code looks similar.
- **Explicit over implicit:** make seeds, ruleset versions, tactical choices, units, state transitions and side effects visible in function signatures.
- **Fail safely:** validate save imports, reject invalid state transitions and preserve the last known-good career save.
- **Explainability:** important simulation outputs must retain the factors that contributed to them.

## 2. Layering and module boundaries

Recommended dependency direction:

```text
React screens / components
        |
        v
Application use cases and view models
        |
        v
Domain model + pure simulation policies
        |
        v
Ports/interfaces owned by the domain/application
        ^
        |
Infrastructure adapters (IndexedDB, PWA, optional HTTP)
```

The domain must not import React, IndexedDB, fetch, localStorage or cloud SDKs. Application use cases coordinate transactions and commands but should not reimplement cricket rules. Infrastructure performs I/O and maps external formats into validated domain types.

Suggested capability boundaries:
- career and franchise
- player identity and scouting
- auction and recruitment
- match state and ruleset
- batting tactics
- bowling and field tactics
- delivery resolution
- pitch and environment
- player condition/form
- match plan and plan execution
- event log and replay
- persistence and migrations

Avoid creating one enormous `MatchEngine` class that owns all these concerns.

## 3. TypeScript conventions
- Strict mode; no implicit `any`; avoid type assertions unless validation proves the boundary.
- Use discriminated unions for match phases, delivery outcomes, innings states and commands.
- Use readonly data where practical; return new state rather than mutating objects shared across screens.
- Use integer units for money and score components where possible; document units in names.
- Inject RNG and clock dependencies. Give independent named RNG streams to auction, batting, bowling, fielding and development where appropriate.
- Keep deterministic domain packages browser-independent.
- Validate data at every external boundary: imported files, IndexedDB records, API payloads and content packs.
- Prefer explicit error/result types for expected domain failures; reserve exceptions for exceptional or invalid execution conditions.

## 4. Match simulation quality bar
- Separate persistent skill, known weakness, pre-match form/readiness and in-match rhythm/confidence.
- A delivery outcome must be explainable from recorded inputs: batter/bowler attributes, chosen intent, line/length/variation, field, pitch zone/condition, ball age, weather/dew, fatigue, pressure, matchup and seeded randomness.
- Do not let one random roll decide a whole match. Resolve each delivery and update state between deliveries.
- Use bounded probabilities and calibration fixtures. Ratings matter, but no outcome is guaranteed.
- Represent uncertainty in scouting and tactical estimates; never reveal hidden attributes as perfect information unless the game design explicitly grants it.
- Keep plan execution as a policy that submits ordinary delivery/shot decisions to the same delivery resolver used by manual play. Manual and plan modes must not have separate physics/rules.
- Save enough state to resume at any legal pause point, including mid-over.

## 5. Testing and review
- Unit tests for pure policies, formulas and transitions.
- Property tests for invariants and valid match progression.
- Golden seeded event streams for reproducibility.
- Statistical tests across many seeds for balance and calibration.
- Browser tests for real IndexedDB and offline behaviour.
- Playtest observation for decision clarity and perceived agency; automated tests cannot prove fun.
- PR review checks architecture boundaries, readability, test quality, save compatibility, accessibility and free-to-play integrity.

## 6. Definition of done
A change is done only when its acceptance criteria are implemented, automated tests pass, relevant browser/manual checks are recorded, persisted-state changes have migrations, docs are updated, accessibility has been considered, and known limitations are disclosed.
