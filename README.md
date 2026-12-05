# IPL Franchise Manager

**Working title:** IPL: Beyond the Boundary  
**Repository:** https://github.com/amborana/ipl-auction-simulator  
**Status:** Prototype implementation in progress — career setup and pre-auction UI under review

A long-term IPL franchise-management simulator focused on recruitment, auctions, squad construction, team culture, player development and tactical match management.

## Product direction
This is a management game, not a manual cricket game. The first playable slice proves career setup, configurable pre-auction signings, an offline save, a strategy-led auction and independent rival decisions. The longer-term vision adds leadership politics, organisational culture, youth development, seasons and a text-first tactical match engine.

## Project documents
- [Product requirements](docs/PRD.md)
- [Game design](docs/GAME_DESIGN.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Detailed implementation plan](docs/IMPLEMENTATION_PLAN.md)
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
- [Detailed backlog tickets](docs/backlog/README.md)\n- [Automated testing strategy](docs/TESTING_STRATEGY.md)

## Proposed stack
React + TypeScript + Vite; TypeScript offline simulation core; IndexedDB/PWA local saves; Java 21+ / Spring Boot modular cloud API only when needed; PostgreSQL; Capacitor for a later Android wrapper. See the architecture and language decision documents.

## Free-to-play commitment\nThe intended game is free to play. The complete core management experience—including multi-season career progression and offline local saves—must remain free. Any future purchases or ads, if introduced at all, must be optional and must never sell competitive advantage or gate essential gameplay. See [Monetisation](docs/MONETISATION.md).\n\n## Scope boundary
Early releases prioritise career setup, player data integrity, auction planning and simulation, rival AI and local persistence. Staff/culture/youth and season/match systems follow in stages. Full ball-by-ball simulation, 3D player animation, broadcast presentation, voice commentary and multiplayer are deferred.

## Working agreement
`docs/STATUS.md` is the project snapshot. GitHub Issues hold actionable work. Every material change to scope or architecture must be reflected in docs and, where appropriate, an ADR. Mark work Done only after acceptance criteria and tests pass.
