# Pull request register

**Last updated:** 6 December 2026  
**Purpose:** Track the implementation stack and avoid merging stale or superseded branches independently.

| PR | Scope | Dependency / disposition |
|---|---|---|
| #23 | Offline auction, negotiation and IndexedDB foundation | Primary foundation; ready for review, unmerged |
| #25 | Career setup and pre-auction UI | Depends on #23; ready for review, unmerged |
| #28 | Season-aware player pools and Cricsheet aggregates | Depends on #25; ready for review, unmerged |
| #33 | Headless auction kernel | Depends on #28; ready for review, unmerged |
| #34 | Valuation and deterministic franchise bidding | Depends on #33; ready for review, unmerged |
| #35 | Official IPL 2027 auction register | Depends on #34; importer implemented, identity reconciliation still needs human review |
| #31 | IPL 2026 cricket rules foundation | Adjacent workstream on #28; first delivery-accounting slice, not a full match engine |
| #32 | Learning/reward/evaluation contracts | Depends on #31; foundation only, no training algorithm |
| #27 | Windows local setup scripts | Optional sidecar on #25; requires Windows-runner validation |
| #30 | Engine architecture and status documentation | Documentation sidecar on #28; keep this tracker synchronized with code status |
| #17 | Initial offline/free-core spike | Superseded; included in #23, do not merge independently |
| #19 | Ball-by-ball tactical match design | Independent design document; review against future match-engine scope |
| #21 | Pre-auction signing-window design | Superseded by implementation in #23/#25; retain only unique useful design notes |

## Merge order

Primary stack: #23 → #25 → #28 → #33 → #34 → #35.

Adjacent rules/learning work: #31 is based on #28; #32 is based on #31. These should be integrated only after their current dependency branch is accepted.

Optional Windows setup sidecar #27 follows #25. Documentation PR #30 follows #28. PR #17 must not be merged separately because its implementation is already an ancestor of #23.

No merge is authorized by this register. Explicit user approval is required for every merge.
