# IPL Franchise Manager Prototype

Local-first browser prototype for the career setup and pre-auction recruitment loop. Prototype pull requests are gated by strict typechecking, unit/integration and property tests, a production build, and Chromium end-to-end, accessibility and responsive checks.

## Implemented slices
- Seeded auction calculation in a pure TypeScript domain module.
- Configurable pre-auction signing cap and negotiation rules per career.
- Player-agent decisions, competing offers, counteroffers, expiry and purse reservations.
- One optional custom-created player per career with attribute-budget validation.
- React + TypeScript + Vite career setup and pre-auction market interface.
- IndexedDB save/reload for an active negotiation career.
- Fictional franchise/player fixtures only.

## Run locally
Requires Node.js 20+.

```sh
npm install
npm run dev
```

## Automated quality checks
```sh
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm run test:selenium
```

See [the automated testing strategy](../docs/TESTING_STRATEGY.md).

## Scope limitations
This is not yet the full game. The main auction UI, full rival-agent simulation, season engine and ball-by-ball match engine remain future slices. The “Simulate rival interest” control is a prototype test action, not a finished autonomous rival-market system. No official IPL branding or licensed player likenesses are included.

The Selenium WebDriver smoke test verifies real Chromium IndexedDB save, cross-navigation load, list and delete behavior. It is a storage integration harness, not a substitute for the Playwright career UI journey.
