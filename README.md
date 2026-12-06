# IPL Franchise Manager

**Working title:** IPL: Beyond the Boundary  
**Repository:** https://github.com/amborana/ipl-auction-simulator  
**Status:** Prototype implementation in progress — engine-first architecture planning

A long-term IPL franchise-management simulator focused on recruitment, auctions, squad construction, team culture, player development and tactical match management.

## Product direction

This is a management game, not a manual cricket game. The long-term goal is a multi-season franchise simulation with independent AI teams, strategy-led auctions, player development and tactical match management.

## Project documents

- [Product requirements](docs/PRD.md)
- [Game design](docs/GAME_DESIGN.md)
- [Interactive ball-by-ball match engine](docs/MATCH_ENGINE_DESIGN.md)
- [Pre-auction signing window](docs/PRE_AUCTION_SIGNING_WINDOW.md)
- [Coding standards and engineering principles](docs/CODING_STANDARDS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Detailed implementation plan](docs/IMPLEMENTATION_PLAN.md)
- [AI auction engine implementation plan](docs/AI_AUCTION_ENGINE_PLAN.md)
- [AI auction engine status tracker](docs/AI_AUCTION_ENGINE_STATUS.md)
- [Engine component design documents](docs/engine/README.md)
- [Engine component status tracker](docs/engine/STATUS.md)
- [Technology and languages](docs/TECH_STACK_AND_LANGUAGES.md)
- [Assumptions, unknowns and blockers](docs/ASSUMPTIONS_AND_BLOCKERS.md)
- [Non-technical requirements](docs/NON_TECHNICAL_REQUIREMENTS.md)
- [Ten-perspective idea assessment](docs/IDEA_VALIDATION_10_PERSPECTIVES.md)
- [Production readiness checklist](docs/PRODUCTION_READINESS_CHECKLIST.md)
- [Monetisation](docs/MONETISATION.md)
- [Data and rights](docs/DATA_AND_RIGHTS.md)
- [Roadmap](docs/ROADMAP.md)
- [Status](docs/STATUS.md)
- [Workflow and update policy](docs/WORKFLOW.md)
- [GitHub Project setup](docs/GITHUB_PROJECT_SETUP.md)
- [Detailed backlog tickets](docs/backlog/README.md)
- [Automated testing strategy](docs/TESTING_STRATEGY.md)
- [Engineering quality agents (code review, automated testing, manual browser QA)](docs/QUALITY_AGENTS.md)
- [Pull request register and branch management](docs/PR_REGISTER.md)
- [IPL auction rules and valuation research](docs/AUCTION_RULES_AND_VALUATION.md)

## Proposed stack

React + TypeScript + Vite; TypeScript offline simulation core; IndexedDB/PWA local saves; Java 21+ / Spring Boot modular cloud API only when needed; PostgreSQL; Capacitor for a later Android wrapper. The AI auction engine starts as framework-independent TypeScript modules. Python ML is an optional offline extension after data and evaluation baselines exist.

## Free-to-play commitment

The intended game is free to play. The complete core management experience—including multi-season career progression and offline local saves—must remain free. Any future purchases or ads, if introduced at all, must be optional and must never sell competitive advantage or gate essential gameplay. See [Monetisation](docs/MONETISATION.md).

## Scope boundary

Engine correctness, player data integrity, auction simulation and rival AI take priority over new auction-room UI. The UI should consume engine APIs and must not duplicate authoritative rules, valuation or bidding logic. Full ball-by-ball simulation, 3D player animation, broadcast presentation, voice commentary and multiplayer are deferred.

## Working agreement

The general project snapshot lives in docs/STATUS.md; docs/AI_AUCTION_ENGINE_STATUS.md tracks the engine programme. GitHub Issues hold actionable work. Every material change to scope or architecture must be reflected in docs and, where appropriate, an ADR. Mark work Done only after acceptance criteria and tests pass.
