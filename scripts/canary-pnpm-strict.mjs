#!/usr/bin/env node

import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const IS_WINDOWS = process.platform === 'win32';
const PNPM_CMD = 'pnpm';

const DIRECT_PACKAGES = [
  '@ihyeon/a11y-gate@latest',
  '@ihyeon/browser-error-log-protocol@latest',
  '@ihyeon/browser-error-log@latest',
  '@ihyeon/browser-error-log-react@latest',
  '@ihyeon/error-to-test@latest',
  '@ihyeon/flow-qa@latest',
  '@ihyeon/demo-video@latest',
  '@ihyeon/return-review-console@latest',
  '@ihyeon/qa-mcp@latest',
  '@ihyeon/perf-median@latest',
  '@ihyeon/webview-bridge-mock@latest',
  '@ihyeon/webview-qa-shell@latest',
  'react@19',
  'react-dom@19',
];

const EXPECTED_TOP_LEVEL = [
  '@ihyeon/a11y-gate',
  '@ihyeon/browser-error-log',
  '@ihyeon/browser-error-log-protocol',
  '@ihyeon/browser-error-log-react',
  '@ihyeon/demo-video',
  '@ihyeon/error-to-test',
  '@ihyeon/flow-qa',
  '@ihyeon/perf-median',
  '@ihyeon/qa-mcp',
  '@ihyeon/return-review-console',
  '@ihyeon/webview-bridge-mock',
  '@ihyeon/webview-qa-shell',
  'react',
  'react-dom',
].sort();

function log(message) {
  process.stderr.write(`[canary-pnpm-strict] ${message}\n`);
}

function runPnpm(args, options = {}) {
  return runCmd(PNPM_CMD, args, {
    ...options,
    shell: IS_WINDOWS,
  });
}

async function runCmd(command, args, options = {}) {
  const {
    cwd,
    env = process.env,
    timeout = 300_000,
    shell = IS_WINDOWS && /\.(cmd|bat)$/i.test(command),
  } = options;
  try {
    const result = await execFileAsync(command, args, {
      cwd,
      env,
      timeout,
      shell,
      windowsHide: true,
      maxBuffer: 20 * 1024 * 1024,
    });
    return { stdout: result.stdout, stderr: result.stderr };
  } catch (error) {
    const detail = [
      `Command failed (${error.code ?? 'unknown'}): ${command} ${args.join(' ')}`,
      cwd ? `cwd: ${cwd}` : '',
      error.message ? `--- error ---\n${error.message}` : '',
      error.stdout ? `--- stdout ---\n${error.stdout}` : '',
      error.stderr ? `--- stderr ---\n${error.stderr}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    throw new Error(detail, { cause: error });
  }
}

async function listTopLevelPackages(consumerDir) {
  const nmDir = join(consumerDir, 'node_modules');
  const entries = await readdir(nmDir, { withFileTypes: true });
  const names = [];
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    if (entry.name.startsWith('@')) {
      const scoped = await readdir(join(nmDir, entry.name), { withFileTypes: true });
      for (const sub of scoped) {
        if (sub.name.startsWith('.')) continue;
        names.push(`${entry.name}/${sub.name}`);
      }
    } else {
      names.push(entry.name);
    }
  }
  return names.sort();
}

async function readInstalledVersion(consumerDir, pkgName) {
  const pkgPath = join(consumerDir, 'node_modules', ...pkgName.split('/'), 'package.json');
  const pkg = JSON.parse(await readFile(pkgPath, 'utf8'));
  return pkg.version;
}

async function main() {
  const startedAt = new Date().toISOString();
  const rootDir = await mkdtemp(join(tmpdir(), 'ihyeon-canary-pnpm-strict-'));
  const consumerDir = join(rootDir, 'consumer-all');
  const storeDir = join(rootDir, '.pnpm-store');

  try {
    await mkdir(consumerDir, { recursive: true });
    await mkdir(storeDir, { recursive: true });

    const pnpmVersionRes = await runPnpm(['--version'], { cwd: consumerDir });
    const pnpmVersion = pnpmVersionRes.stdout.trim();
    log(`Using pnpm ${pnpmVersion}`);

    await writeFile(
      join(consumerDir, 'package.json'),
      JSON.stringify({ name: 'consumer-pnpm-strict', version: '0.0.0', private: true }, null, 2) + '\n',
      'utf8',
    );
    await writeFile(
      join(consumerDir, '.npmrc'),
      [
        'node-linker=isolated',
        'hoist=false',
        'shamefully-hoist=false',
        'strict-peer-dependencies=false',
        `store-dir=${storeDir.replaceAll('\\', '/')}`,
      ].join('\n') + '\n',
      'utf8',
    );

    log('Installing all 12 @ihyeon packages with pnpm (strict isolated, no hoisting)');
    await runPnpm(['add', ...DIRECT_PACKAGES], { cwd: consumerDir });

    const topLevel = await listTopLevelPackages(consumerDir);
    assert.deepEqual(
      topLevel,
      EXPECTED_TOP_LEVEL,
      `Expected only direct packages in top-level node_modules (no hoisting), got: ${topLevel.join(', ')}`,
    );

    const versions = {};
    for (const pkgName of EXPECTED_TOP_LEVEL.filter((name) => name.startsWith('@ihyeon/'))) {
      versions[pkgName] = await readInstalledVersion(consumerDir, pkgName);
    }

    log('Verifying CJS require() for the 11 importable packages and their subpaths');
    await runCmd(
      process.execPath,
      [
        '-e',
        `
        const assert = require('node:assert/strict');
        const protocol = require('@ihyeon/browser-error-log-protocol');
        const sdk = require('@ihyeon/browser-error-log');
        const lite = require('@ihyeon/browser-error-log/lite');
        const reactAdapter = require('@ihyeon/browser-error-log-react');
        const ett = require('@ihyeon/error-to-test');
        const flowQa = require('@ihyeon/flow-qa');
        const demoVideo = require('@ihyeon/demo-video');
        const returnConsole = require('@ihyeon/return-review-console');
        const qaMcp = require('@ihyeon/qa-mcp');
        const perfMedian = require('@ihyeon/perf-median');
        const perfCore = require('@ihyeon/perf-median/core');
        const wbm = require('@ihyeon/webview-bridge-mock');
        const wbmPw = require('@ihyeon/webview-bridge-mock/playwright');
        const wbmInsp = require('@ihyeon/webview-bridge-mock/inspector');
        const a11yGate = require('@ihyeon/a11y-gate');
        const a11yCore = require('@ihyeon/a11y-gate/core');

        assert.equal(typeof protocol.validateEventBatch, 'function');
        assert.equal(typeof protocol.isEventType, 'function');
        assert.equal(typeof sdk.init, 'function');
        assert.equal(typeof lite.init, 'function');
        assert.equal(typeof reactAdapter.ErrorBoundary, 'function');
        assert.equal(typeof ett.analyzeErrors, 'function');
        assert.equal(typeof ett.exportFlowQa, 'function');
        assert.equal(typeof ett.verifyBundle, 'function');
        assert.equal(typeof flowQa.readSavedReport, 'function');
        assert.equal(typeof flowQa.validateSuite, 'function');
        assert.equal(typeof demoVideo.runDoctor, 'function');
        assert.equal(typeof demoVideo.replayFlowQa, 'function');
        assert.equal(typeof demoVideo.readFlowQaReplay, 'function');
        assert.equal(typeof returnConsole.createReturnServer, 'function');
        assert.equal(typeof qaMcp.createQaMcpServer, 'function');
        assert.equal(typeof qaMcp.validateContractJson, 'function');
        assert.equal(typeof perfMedian.measureUrl, 'function');
        assert.equal(typeof perfCore.computeStats, 'function');
        assert.equal(typeof wbm.createBridgeMock, 'function');
        assert.equal(typeof wbmPw.installPlaywrightBridge, 'function');
        assert.equal(typeof wbmInsp.mountBridgeInspector, 'function');
        assert.equal(typeof a11yGate.auditUrl, 'function');
        assert.equal(typeof a11yGate.runDoctor, 'function');
        assert.equal(typeof a11yCore.compareReports, 'function');
        assert.equal(typeof a11yCore.fingerprintViolation, 'function');
        `,
      ],
      { cwd: consumerDir },
    );

    log('Verifying ESM import for the 11 importable packages and their subpaths');
    await runCmd(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        `
        import assert from 'node:assert/strict';
        import * as protocol from '@ihyeon/browser-error-log-protocol';
        import { init as initFull } from '@ihyeon/browser-error-log';
        import { init as initLite } from '@ihyeon/browser-error-log/lite';
        import { ErrorBoundary } from '@ihyeon/browser-error-log-react';
        import { analyzeErrors, exportFlowQa, verifyBundle } from '@ihyeon/error-to-test';
        import { readSavedReport, validateSuite } from '@ihyeon/flow-qa';
        import { runDoctor, replayFlowQa, readFlowQaReplay } from '@ihyeon/demo-video';
        import { createReturnServer } from '@ihyeon/return-review-console';
        import { createQaMcpServer, validateContractJson } from '@ihyeon/qa-mcp';
        import { measureUrl } from '@ihyeon/perf-median';
        import { computeStats } from '@ihyeon/perf-median/core';
        import { createBridgeMock } from '@ihyeon/webview-bridge-mock';
        import { installPlaywrightBridge } from '@ihyeon/webview-bridge-mock/playwright';
        import { mountBridgeInspector } from '@ihyeon/webview-bridge-mock/inspector';
        import { auditUrl, runDoctor as runA11yDoctor } from '@ihyeon/a11y-gate';
        import { compareReports, fingerprintViolation } from '@ihyeon/a11y-gate/core';

        assert.equal(typeof protocol.validateEventBatch, 'function');
        assert.equal(typeof protocol.isEventType, 'function');
        assert.equal(typeof initFull, 'function');
        assert.equal(typeof initLite, 'function');
        assert.equal(typeof ErrorBoundary, 'function');
        assert.equal(typeof analyzeErrors, 'function');
        assert.equal(typeof exportFlowQa, 'function');
        assert.equal(typeof verifyBundle, 'function');
        assert.equal(typeof readSavedReport, 'function');
        assert.equal(typeof validateSuite, 'function');
        assert.equal(typeof runDoctor, 'function');
        assert.equal(typeof replayFlowQa, 'function');
        assert.equal(typeof readFlowQaReplay, 'function');
        assert.equal(typeof createReturnServer, 'function');
        assert.equal(typeof createQaMcpServer, 'function');
        assert.equal(typeof validateContractJson, 'function');
        assert.equal(typeof measureUrl, 'function');
        assert.equal(typeof computeStats, 'function');
        assert.equal(typeof createBridgeMock, 'function');
        assert.equal(typeof installPlaywrightBridge, 'function');
        assert.equal(typeof mountBridgeInspector, 'function');
        assert.equal(typeof auditUrl, 'function');
        assert.equal(typeof runA11yDoctor, 'function');
        assert.equal(typeof compareReports, 'function');
        assert.equal(typeof fingerprintViolation, 'function');
        `,
      ],
      { cwd: consumerDir },
    );

    const cliChecks = [
      { bin: 'error-to-test', pattern: /error-to-test|usage/i },
      { bin: 'flow-qa', pattern: /flow-qa|usage/i },
      { bin: 'demo-video', pattern: /demo-video|usage/i },
      { bin: 'return-review-console', pattern: /return-review-console|usage|사용법/i },
      { bin: 'qa-mcp', pattern: /qa-mcp|usage/i },
      { bin: 'perf-median', pattern: /perf-median|usage/i },
      { bin: 'a11y-gate', pattern: /a11y-gate|usage/i },
      { bin: 'webview-qa-shell', pattern: /webview-qa-shell init <new-directory>/ },
    ];
    const cliResults = {};
    for (const { bin, pattern } of cliChecks) {
      log(`Verifying pnpm exec ${bin} --help`);
      const res = await runPnpm(['exec', bin, '--help'], {
        cwd: consumerDir,
        env: { ...process.env, LANG: 'en_US.UTF-8', LC_ALL: 'en_US.UTF-8', LC_MESSAGES: 'en_US.UTF-8' },
      });
      const combined = `${res.stdout}\n${res.stderr}`;
      assert.match(combined, pattern, `Expected ${bin} --help output to match ${pattern}`);
      cliResults[bin] = true;
    }

    const summary = {
      status: 'passed',
      startedAt,
      finishedAt: new Date().toISOString(),
      nodeVersion: process.version,
      pnpmVersion,
      platform: `${process.platform}-${process.arch}`,
      packages: versions,
      checks: {
        strictIsolatedNoHoisting: true,
        topLevelPackageCount: topLevel.length,
        cjsRequireAll11: true,
        esmImportAll11: true,
        cliHelp: cliResults,
      },
    };
    process.stdout.write(JSON.stringify(summary, null, 2) + '\n');
  } finally {
    if (process.env.CANARY_KEEP_TEMP !== '1') {
      await rm(rootDir, {
        recursive: true,
        force: true,
        maxRetries: 10,
        retryDelay: 100,
      });
    } else {
      log(`Kept temp directory: ${rootDir}`);
    }
  }
}

main().catch((error) => {
  process.stderr.write(
    `[canary-pnpm-strict] FAILED: ${error instanceof Error ? error.stack ?? error.message : String(error)}\n`,
  );
  process.exitCode = 1;
});
