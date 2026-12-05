# Offline Free-Core Spike

This is the first implementation slice for the free-to-play, local-first game.

## Scope
- Pure TypeScript seeded auction calculation.
- Integer lakh currency to avoid floating-point purse drift.
- IndexedDB career save adapter; no account or server required.
- Deterministic tests for repeatability and purse/base-price invariants.

## Run
Requires Node.js 20+.

```sh
npm install
npm test
npm run typecheck
```

## Explicit non-goals
No payments, ads, cloud accounts, paid gameplay advantages, licensed IPL assets or backend dependency. This is an engine/persistence spike, not yet a complete playable UI. IndexedDB browser integration still needs browser-level testing.
