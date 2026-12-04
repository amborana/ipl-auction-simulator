# IPL-003: Create Spring Boot modular monolith skeleton

**Priority:** P0  
**Milestone:** Alpha 0.1  
**Area:** Backend  
**Status:** Backlog

Create a Java backend foundation with clear domain module boundaries and database migration support.

### User story
As a developer, I want a maintainable backend foundation so that game systems can evolve without premature microservices.

### Scope
- Java 21+ and Spring Boot application.
- Modular package boundaries for career, franchise, player registry, auction, development, culture, season and simulation.
- Health endpoint and structured logging.
- PostgreSQL configuration via environment variables.
- Flyway baseline migration.
- Validation and error response conventions.
- Unit/integration test setup and Testcontainers if practical.

### Non-goals
- Business workflows for auction or match simulation.
- Production authentication.
- Kubernetes or microservices.

### Acceptance criteria
- [ ] Backend builds and starts locally.
- [ ] Health endpoint returns healthy status.
- [ ] Application connects to local PostgreSQL using environment configuration.
- [ ] Flyway migration runs from a clean database.
- [ ] Module ownership and dependency rules are documented.
- [ ] Tests run in CI.

### Dependencies
IPL-001.

### Test plan
Start against a clean local database; verify migration and health endpoint; run tests without developer-specific secrets.
