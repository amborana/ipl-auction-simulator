# Career save compatibility and migration policy

The browser stores career records in the IndexedDB database `ipl-franchise-manager`, object store `careers`.

Two version numbers have different jobs:
- IndexedDB database version: currently `2`. Version 2 adds the `auctions` object store while retaining the existing `careers` object store. A version-1 database is upgraded in place; existing career records remain intact.
- Per-record `schemaVersion`: identifies the serialized career payload. The current season-aware save format is version `4`.

## Supported records

| Record schema | Handling |
|---|---|
| 1 | Preserved as a legacy fictional demo career. It is not auto-converted because its fictional teams/player pool cannot be mapped safely to a real IPL season. |
| 3 | Validated and migrated to schema 4. The initial purse is recovered from the selected franchise's saved purse if the explicit initial-purse field is absent. |
| 4 | Validated and restored as the current format. |
| Other versions | Preserved but not loaded. A future or unknown schema must not be overwritten by an older client. |
| Invalid payload | Preserved and not restored. The user can start a new career without silently deleting the original record. |

The app validates the save envelope, timestamp, saved market, rules, franchises, players, selected franchise, season, and career mode before restoring it. A fully spent purse of zero is valid. Malformed index entries are ignored when listing saves. Unknown/future schema versions are not deep-migrated by an older client; their payloads remain unchanged.

When a schema-3 career is restored, the app writes the normalized schema-4 representation through the normal save path. Legacy fictional demo saves remain in IndexedDB unless the user explicitly deletes them through a future save-management feature.

## Migration and browser tests

- `prototype/test/career-migrations.test.ts`: legacy demo preservation, schema 3 → 4 migration and initial-purse recovery, current schema validation, future schema preservation, malformed envelope metadata, zero-purse saves, invalid rules and invalid references.
- `prototype/test/career-store.test.ts`: CRUD, ordering, connection release, unavailable IndexedDB and actual database v1 → v2 upgrade with record preservation.
- BDD exercises schema migration, future-version preservation and the real IndexedDB upgrade.
- Selenium exercises the real browser database upgrade, cross-navigation save/load/list/delete, and app startup with a future-version save.
- Playwright reloads the app with a future-version save and asserts that its stored payload remains unchanged.


No save migration is allowed to infer historical auction registration, player identity, or franchise membership.


## Latest validation (2026-12-08)

PR #46 passed the complete quality workflow on run #463. The career setup screen displays the unsupported/legacy/invalid save recovery notice even when no market is loaded. Playwright and Selenium verify that the future-version record remains unchanged after startup and after the user creates a new career. The full run passed 275 unit/integration tests, 24 BDD scenarios/129 steps, 100% critical-module coverage, Playwright 5/5, all Selenium journeys, Windows smoke, typecheck, production build and dependency audit (0 vulnerabilities). PR #46 remains unmerged pending user approval.
