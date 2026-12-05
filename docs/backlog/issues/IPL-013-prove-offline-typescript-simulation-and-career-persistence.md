# IPL-013: Prove offline TypeScript simulation and career persistence

**Priority:** P0 · **Milestone:** Alpha 0.1 · **Area:** Architecture spike

Prove the core management loop can run without a backend. This is the architecture gate before implementing a Java cloud API or duplicating game rules.

## Scope
- Create minimal TypeScript domain package and seeded RNG interface.
- Create a career with one fictional franchise and a small fictional player pool.
- Run one auction with at least three distinct rival agents.
- Persist final state and event history in IndexedDB.
- Reload browser offline and verify restoration.
- Export/import career and record engine/schema versions.
- Benchmark on a representative low/mid-range device.

## Non-goals
Cloud sync, authentication, full AI, match engine, official IPL data.

## Acceptance criteria
- [ ] Same input and seed produce identical auction event streams.
- [ ] Purse and roster invariants hold.
- [ ] Career survives reload with network disabled.
- [ ] Export/import round-trip preserves career.
- [ ] No simulation logic duplicated in Java.
- [ ] Benchmark and architecture recommendation documented.

## Dependencies
Basic app shell and fictional test data.

## Test plan
Deterministic fixture tests, IndexedDB integration test, offline browser test and performance benchmark.
