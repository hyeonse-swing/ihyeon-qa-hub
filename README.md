# @ihyeon QA Suite

Standalone-first compatibility hub for the eleven `@ihyeon` npm packages (plus the Chrome & Firefox MV3 `qa-devtools-extension`) covering browser error capture, regression test generation, local Flow QA runs and cross-environment journeys, web performance median gating, WebView bridge mocking, WCAG 2.0/2.1 A/AA accessibility regression gating, captioned MP4 replay, CI reference verification, and local stdio MCP agent integration.

Built with React 19, TypeScript, Vite and `@hyeonse/design-system` (`0.5.0`), defaulting to English with a Korean (`?lang=ko`) toggle.

## Covered npm packages

- `@ihyeon/browser-error-log-protocol` (`0.2.45`)
- `@ihyeon/browser-error-log` (`0.2.45`)
- `@ihyeon/browser-error-log-react` (`0.2.45`)
- `@ihyeon/error-to-test` (`0.5.23`)
- `@ihyeon/flow-qa` (`0.16.0`)
- `@ihyeon/demo-video` (`0.5.0`)
- `@ihyeon/return-review-console` (`0.4.6`)
- `@ihyeon/qa-mcp` (`0.3.0`)
- `@ihyeon/perf-median` (`0.1.2`)
- `@ihyeon/webview-bridge-mock` (`0.1.2`)
- `@ihyeon/a11y-gate` (`0.1.0`)

Plus companion Chrome/Arc/Edge/Firefox MV3 DevTools extension: [`qa-devtools-extension`](https://github.com/hyeonse-swing/qa-devtools-extension) (`0.1.0`).

## Weekly 11-package canary E2E

`.github/workflows/canary-e2e.yml` runs weekly (and on `workflow_dispatch`) on both `ubuntu-latest` and `windows-latest` against public npm `@latest`:

- `scripts/canary-e2e.mjs`: installs the packages across nine isolated `npm` consumer directories to verify standalone installation and full cross-package artifact handoff (`eventId` → `error-to-test` → `flow-qa` → `demo-video` MP4 + `return-review-console` SQLite restart persistence + `webview-bridge-mock` Playwright roundtrip + `perf-median` live Lighthouse measure/compare + `qa-mcp` live stdio MCP validation + `a11y-gate` live Light/Dark & Desktop/Mobile WCAG scan).
- `scripts/canary-pnpm-strict.mjs`: co-installs all eleven `@ihyeon/*@latest` packages under strict isolated `pnpm` (`hoist=false`, `shamefully-hoist=false`) and checks ESM, CJS `require()`, subpaths (including `@ihyeon/a11y-gate/core`), and all 7 CLI `--help` outputs without hoisting.

```sh
node scripts/canary-e2e.mjs
node scripts/canary-pnpm-strict.mjs
```

## Development and verification

Use Node.js `24.22.3` (see `.nvmrc`).

```sh
npm ci
npm run dev
npm run verify
```

`npm run verify` runs `tsc -b`, `vite build`, `npm test`, and `hds-audit .`.
