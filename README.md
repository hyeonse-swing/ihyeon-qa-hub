# @ihyeon QA Suite

Compatibility hub for the six `@ihyeon` npm packages that connect browser error capture, regression test generation, local Flow QA execution and CI verification.

Built with React 19, TypeScript, Vite and `@hyeonse/design-system` (`0.5.0`), defaulting to English with a Korean (`?lang=ko`) toggle.

## Covered npm packages

- `@ihyeon/browser-error-log-protocol` (`0.2.33`)
- `@ihyeon/browser-error-log` (`0.2.33`)
- `@ihyeon/browser-error-log-react` (`0.2.33`)
- `@ihyeon/error-to-test` (`0.5.13`)
- `@ihyeon/flow-qa` (`0.12.0`)
- `@ihyeon/return-review-console` (`0.4.0`)

## Development and verification

Use Node.js `24.22.3` (see `.nvmrc`).

```sh
npm ci
npm run dev
npm run verify
```

`npm run verify` runs `tsc -b`, `vite build`, and `hds-audit .`.
