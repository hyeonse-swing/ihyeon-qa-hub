# @ihyeon QA Suite

Compatibility hub for twelve standalone `@ihyeon` npm packages and the Chrome and Firefox MV3 `qa-devtools-extension`. The tools cover browser error capture, regression tests, Flow QA journeys, performance budgets, WebView bridge mocking and native WebView testing, WCAG 2.0/2.1 A/AA gates, MP4 replay, CI verification, and local stdio MCP.

Built with React 19, TypeScript, Vite and `@hyeonse/design-system` (`0.5.0`), defaulting to English with a Korean (`?lang=ko`) toggle.

## Covered npm packages

- `@ihyeon/browser-error-log-protocol` (`0.2.54`)
- `@ihyeon/browser-error-log` (`0.2.54`)
- `@ihyeon/browser-error-log-react` (`0.2.54`)
- `@ihyeon/error-to-test` (`0.5.29`)
- `@ihyeon/flow-qa` (`0.16.6`)
- `@ihyeon/demo-video` (`0.5.4`)
- `@ihyeon/return-review-console` (`0.4.10`)
- `@ihyeon/qa-mcp` (`0.3.8`)
- `@ihyeon/perf-median` (`0.1.8`)
- `@ihyeon/webview-bridge-mock` (`0.1.7`)
- `@ihyeon/webview-qa-shell` (`0.1.10`)
- `@ihyeon/a11y-gate` (`0.1.6`)

Plus companion Chrome/Arc/Edge/Firefox MV3 DevTools extension: [`qa-devtools-extension`](https://github.com/hyeonse-swing/qa-devtools-extension) (`0.1.4`) and [QA Action v1.1.3](https://github.com/hyeonse-swing/qa-action/releases/tag/v1.1.3). Find [@ihyeon Browser QA Action on GitHub Marketplace](https://github.com/marketplace/actions/ihyeon-browser-qa-action). Existing workflows can keep `uses: hyeonse-swing/qa-action@v1`.

Open a Browser Error Log JSON export or inspect local source maps in the [Browser Error Log viewer](https://logs.hyeonse.dev/). The viewer reads the selected files in your browser tab.

## WebView QA

- Simulate bridge calls and native replies in browser and Playwright tests with [WebView Bridge Mock](https://github.com/hyeonse-swing/webview-bridge-mock).
- Open a test URL inside iOS WKWebView or Android WebView with [WebView QA Shell](https://github.com/hyeonse-swing/webview-qa-shell) · [한국어 설정 안내](https://github.com/hyeonse-swing/webview-qa-shell/blob/main/README.ko.md).

Use Node.js 22.13.0 or later and pnpm 10.11.0. The zero-runtime-dependency CLI creates a standalone Expo project in a new directory. Install the generated project's dependencies and check your environment from that directory.

```sh
npx @ihyeon/webview-qa-shell@0.1.10 init qa-shell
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

## Published runtime compatibility

The weekly and manually dispatched `runtime-floors.yml` workflow derives each Node minimum from the package list. It installs pinned public releases in temporary directories with the maintained host npm. It then runs the consumer with the exact Node binary on Ubuntu, Windows and macOS. The check also scans the installed package files for workstation paths. The SDK group runs once with React 18 and once with React 19.

Run `npm run compat:floor -- --list` to list the versions. On the host Node version, set `CONSUMER_NODE` to the executable for Node 22.13.0 and run `npm run compat:floor -- 22.13.0 "$CONSUMER_NODE"`. Browser groups install Chromium. The Perf Median group also checks Chrome discovery, a transfer budget regression and recovery, mismatched measurements and server shutdown. Use isolated runners for older Node versions.

A successful CLI check covers project generation for WebView QA Shell. The native app requires separate simulator, emulator or device checks.
