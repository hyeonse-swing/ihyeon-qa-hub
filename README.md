# @ihyeon QA Suite

Standalone-first compatibility hub for the seven `@ihyeon` npm packages covering browser error capture, regression test generation, local Flow QA runs and cross-environment journeys, captioned MP4 replay, and CI reference verification.

Built with React 19, TypeScript, Vite and `@hyeonse/design-system` (`0.5.0`), defaulting to English with a Korean (`?lang=ko`) toggle.

## Covered npm packages

- `@ihyeon/browser-error-log-protocol` (`0.2.41`)
- `@ihyeon/browser-error-log` (`0.2.41`)
- `@ihyeon/browser-error-log-react` (`0.2.41`)
- `@ihyeon/error-to-test` (`0.5.19`)
- `@ihyeon/flow-qa` (`0.15.3`)
- `@ihyeon/demo-video` (`0.4.1`)
- `@ihyeon/return-review-console` (`0.4.5`)

## Weekly 7-package canary E2E

`.github/workflows/canary-e2e.yml` runs `scripts/canary-e2e.mjs` weekly (and on `workflow_dispatch`) against public npm `@latest` across five isolated consumer directories to verify standalone installation and full cross-package artifact handoff (`eventId` → `error-to-test` → `flow-qa` → `demo-video` MP4 + `return-review-console` persistence).

```sh
node scripts/canary-e2e.mjs
```

## Development and verification

Use Node.js `24.22.3` (see `.nvmrc`).

```sh
npm ci
npm run dev
npm run verify
```

`npm run verify` runs `tsc -b`, `vite build`, `npm test`, and `hds-audit .`.
