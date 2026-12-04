# IPL Franchise Manager

**Working title:** IPL: Beyond the Boundary  
**Repository:** https://github.com/amborana/ipl-auction-simulator  
**Status:** M0 — foundation and product definition

A long-term IPL franchise-management simulator focused on recruitment, auctions, squad construction, team culture, player development and tactical match management.

## Product direction
This is a management game, not a manual cricket-playing game. Early versions build the franchise-management loop first. A later, explainable probabilistic match engine adds contextual tactical choices and text-first match events. All ten franchises are independent organisations with their own leadership, culture, finances, memories and ambitions.

## Documentation
- [Product requirements](docs/PRD.md)
- [Game design](docs/GAME_DESIGN.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Monetisation](docs/MONETISATION.md)
- [Data and rights](docs/DATA_AND_RIGHTS.md)
- [Roadmap](docs/ROADMAP.md)
- [Status](docs/STATUS.md)
- [Workflow](docs/WORKFLOW.md)
- [GitHub setup](docs/GITHUB_PROJECT_SETUP.md)
- [Backlog](docs/backlog/README.md)

## Proposed stack
React + TypeScript + Vite; Java 21+ / Spring Boot modular monolith; PostgreSQL; IndexedDB/PWA offline-first; Capacitor for a later Android wrapper. Re-evaluate free-tier quotas and billing before deployment.

## Scope boundary
Early releases cover career setup, franchise identity, sourced player registry, auction planning and simulation, rival AI, staff, culture, scouting, youth development, season administration and a text-first match centre. Full ball-by-ball simulation, 3D player animation, broadcast presentation, voice commentary and multiplayer are later-stage work.

`docs/STATUS.md` is the project snapshot. GitHub Issues hold actionable work. Mark work Done only after acceptance criteria and tests pass.
