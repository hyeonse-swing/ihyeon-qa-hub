# @ihyeon QA Suite

Compatibility hub for twelve standalone `@ihyeon` npm packages and the Chrome and Firefox MV3 `qa-devtools-extension`. The tools cover browser error capture, regression tests, Flow QA journeys, performance budgets, WebView bridge mocking and native WebView testing, WCAG 2.0/2.1 A/AA gates, MP4 replay, CI verification, and local stdio MCP.

Built with React 19, TypeScript, Vite and `@hyeonse/design-system` (`0.5.0`), defaulting to English with a Korean (`?lang=ko`) toggle.

## Covered npm packages

- `@ihyeon/browser-error-log-protocol` (`0.2.46`)
- `@ihyeon/browser-error-log` (`0.2.46`)
- `@ihyeon/browser-error-log-react` (`0.2.46`)
- `@ihyeon/error-to-test` (`0.5.24`)
- `@ihyeon/flow-qa` (`0.16.1`)
- `@ihyeon/demo-video` (`0.5.1`)
- `@ihyeon/return-review-console` (`0.4.7`)
- `@ihyeon/qa-mcp` (`0.3.4`)
- `@ihyeon/perf-median` (`0.1.4`)
- `@ihyeon/webview-bridge-mock` (`0.1.3`)
- `@ihyeon/webview-qa-shell` (`0.1.6`)
- `@ihyeon/a11y-gate` (`0.1.2`)

Plus companion Chrome/Arc/Edge/Firefox MV3 DevTools extension: [`qa-devtools-extension`](https://github.com/hyeonse-swing/qa-devtools-extension) (`0.1.0`).

## WebView QA

- Simulate bridge calls and native replies in browser and Playwright tests with [WebView Bridge Mock](https://github.com/hyeonse-swing/webview-bridge-mock).
- Open a test URL inside iOS WKWebView or Android WebView with [WebView QA Shell](https://github.com/hyeonse-swing/webview-qa-shell) · [한국어 설정 안내](https://github.com/hyeonse-swing/webview-qa-shell/blob/main/README.ko.md).

Use Node.js 22.13.0 or later and pnpm 10.11.0. The zero-runtime-dependency CLI creates a standalone Expo project in a new directory. Install the generated project's dependencies and check your environment from that directory.

```sh
npx @ihyeon/webview-qa-shell@0.1.6 init qa-shell
cd qa-shell
pnpm install --frozen-lockfile
pnpm run doctor
```

Launch requires an Xcode simulator on macOS for iOS or the Android SDK and an Android emulator for Android. Install Expo Go compatible with Expo SDK 55 on the target. Run the command for your platform with your test URL. The generator also supports `--help` and `--version`.

```sh
pnpm launch:ios https://example.com
pnpm launch:android https://example.com
```

## Weekly 12-package canary E2E

`.github/workflows/canary-e2e.yml` runs weekly (and on `workflow_dispatch`) on both `ubuntu-latest` and `windows-latest` against public npm `@latest`:

- `scripts/canary-e2e.mjs` installs the packages across ten isolated npm consumers. It verifies the error-to-regression-to-MP4 handoff, Return Desk persistence, a mocked WebView bridge roundtrip, live performance and accessibility checks, stdio MCP validation, and standalone WebView QA Shell generation.
- `scripts/canary-pnpm-strict.mjs` installs all twelve packages with `hoist=false` and `shamefully-hoist=false`. It checks ESM, CJS and subpaths for the eleven importable packages and verifies `--help` on all eight CLIs, including WebView QA Shell.

The canaries verify that Shell generates a project with its lockfile and launch commands. Starting a native WebView uses the platform setup above.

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
