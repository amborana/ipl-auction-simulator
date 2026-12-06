# Career save compatibility and migration policy

The browser stores career records in the IndexedDB database `ipl-franchise-manager`, object store `careers`.

Two version numbers have different jobs:
- IndexedDB database version: currently `1`. The object-store layout has not changed, so no database upgrade is needed for the current save-format migration.
- Per-record `schemaVersion`: identifies the serialized career payload. The current season-aware save format is version `4`.

## Supported records

| Record schema | Handling |
|---|---|
| 1 | Preserved as a legacy fictional demo career. It is not auto-converted because its fictional teams/player pool cannot be mapped safely to a real IPL season. |
| 3 | Validated and migrated to schema 4. The initial purse is recovered from the selected franchise's saved purse if the explicit initial-purse field is absent. |
| 4 | Validated and restored as the current format. |
| Other versions | Preserved but not loaded. A future or unknown schema must not be overwritten by an older client. |
| Invalid payload | Preserved and not restored. The user can start a new career without silently deleting the original record. |

The app validates the saved market, rules, franchises, players, selected franchise, season, and career mode before restoring it. A fully spent purse of zero is valid. Malformed index entries are ignored when listing saves.

When a schema-3 career is restored, the app writes the normalized schema-4 representation through the normal save path. Legacy fictional demo saves remain in IndexedDB unless the user explicitly deletes them through a future save-management feature.

## Migration tests

`prototype/test/career-migrations.test.ts` covers:
- legacy demo preservation;
- schema 3 → 4 migration and initial-purse recovery;
- current schema 4 restoration;
- unknown/future version rejection;
- malformed payload rejection; and
- valid zero-purse saves.

No save migration is allowed to infer historical auction registration, player identity, or franchise membership.
