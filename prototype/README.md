# Offline Free-Core Spike

This is the first implementation slice for the free-to-play, local-first game.

## Scope
- Pure TypeScript seeded auction calculation.
- Integer lakh currency to avoid floating-point purse drift.
- IndexedDB career save adapter; no account or server required.
- Deterministic unit and stress tests for repeatability, purse/base-price invariants, franchise signing limits and player-market transitions.
- IndexedDB integration tests with fake-indexeddb.
- Selenium WebDriver + Chromium browser integration for real IndexedDB persistence.

## Run
Requires Node.js 20+.

```sh
npm install
npm test
npm run typecheck
npx playwright install chromium
npm run test:selenium
```

## Explicit non-goals
No payments, ads, cloud accounts, paid gameplay advantages, licensed IPL assets or backend dependency. This is an engine/persistence spike, not yet a complete playable UI. IndexedDB browser persistence is covered by the Selenium WebDriver smoke test. The test opens a real Chromium page, writes a career save, navigates to a second page load, verifies the saved state and list, then deletes the save. This is a storage integration harness, not a completed career UI.
