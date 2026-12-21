#!/usr/bin/env node

import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import {
  copyFile,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const IS_WINDOWS = process.platform === 'win32';
const NPM_CMD = IS_WINDOWS ? 'npm.cmd' : 'npm';
const FFPROBE_CMD =
  process.env.FFPROBE_PATH || (IS_WINDOWS ? 'ffprobe.exe' : 'ffprobe');

function log(message) {
  process.stderr.write(`[canary-e2e] ${message}\n`);
}

function buildChildEnv(overrides = {}) {
  const env = { ...process.env, ...overrides };
  if (env.PLAYWRIGHT_BROWSERS_PATH !== undefined) {
    const trimmed = String(env.PLAYWRIGHT_BROWSERS_PATH).trim();
    if (!trimmed) {
      delete env.PLAYWRIGHT_BROWSERS_PATH;
    } else if (trimmed !== '0') {
      env.PLAYWRIGHT_BROWSERS_PATH = resolve(trimmed);
    }
  }
  return env;
}

function resolveNpmCliPath() {
  const envExecPath = process.env.npm_execpath;
  if (
    envExecPath &&
    /\.(c|m)?js$/i.test(envExecPath) &&
    existsSync(envExecPath)
  ) {
    return envExecPath;
  }
  const nodeDir = dirname(process.execPath);
  const candidates = IS_WINDOWS
    ? [join(nodeDir, 'node_modules', 'npm', 'bin', 'npm-cli.js')]
    : [
        join(nodeDir, '..', 'lib', 'node_modules', 'npm', 'bin', 'npm-cli.js'),
        join(nodeDir, 'node_modules', 'npm', 'bin', 'npm-cli.js'),
      ];
  return candidates.find((candidate) => existsSync(candidate)) ?? null;
}

async function runCmd(command, args, options = {}) {
  const {
    cwd,
    env = buildChildEnv(),
    timeout = 300_000,
    allowExitCodes = [0],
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
    return { code: 0, stdout: result.stdout, stderr: result.stderr };
  } catch (error) {
    const code = typeof error.code === 'number' ? error.code : null;
    if (code !== null && allowExitCodes.includes(code)) {
      return {
        code,
        stdout: error.stdout ?? '',
        stderr: error.stderr ?? '',
      };
    }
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

async function runNpm(args, options = {}) {
  const npmCliPath = resolveNpmCliPath();
  if (npmCliPath) {
    return runCmd(process.execPath, [npmCliPath, ...args], options);
  }
  return runCmd(NPM_CMD, args, {
    ...options,
    shell: IS_WINDOWS,
  });
}

async function setupConsumer(rootDir, name, packages) {
  const dir = join(rootDir, name);
  const cacheDir = join(rootDir, `.npm-cache-${name}`);
  await mkdir(dir, { recursive: true });
  await mkdir(cacheDir, { recursive: true });
  await writeFile(
    join(dir, 'package.json'),
    JSON.stringify({ name, version: '0.0.0', private: true }, null, 2) + '\n',
    'utf8',
  );
  log(`Installing ${packages.join(', ')} into ${name} (isolated cache)`);
  await runNpm(['install', '--no-audit', '--no-fund', ...packages], {
    cwd: dir,
    env: buildChildEnv({ npm_config_cache: cacheDir }),
  });
  return dir;
}

async function readInstalledPackageJson(consumerDir, pkgName) {
  const pkgPath = join(consumerDir, 'node_modules', ...pkgName.split('/'), 'package.json');
  return JSON.parse(await readFile(pkgPath, 'utf8'));
}

async function listInstalledPackages(consumerDir) {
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

function binShimPath(consumerDir, binName) {
  const ext = IS_WINDOWS ? '.cmd' : '';
  return join(consumerDir, 'node_modules', '.bin', `${binName}${ext}`);
}

async function resolvePackageBinScript(consumerDir, pkgName, binName) {
  const shimStat = await stat(binShimPath(consumerDir, binName));
  assert.ok(shimStat.isFile(), `Expected bin shim to exist for ${binName}`);
  const pkg = await readInstalledPackageJson(consumerDir, pkgName);
  const relBin = typeof pkg.bin === 'string' ? pkg.bin : pkg.bin?.[binName];
  assert.ok(
    typeof relBin === 'string' && relBin.length > 0,
    `Expected bin "${binName}" entry in ${pkgName}/package.json`,
  );
  const binScript = join(consumerDir, 'node_modules', ...pkgName.split('/'), relBin);
  const scriptStat = await stat(binScript);
  assert.ok(scriptStat.isFile(), `Expected bin script file to exist: ${binScript}`);
  return binScript;
}

function runNodeBin(binScript, args, options = {}) {
  return runCmd(process.execPath, [binScript, ...args], options);
}

async function startSyntheticTargetServer() {
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Canary Checkout</title>
  <style>
    body { font-family: system-ui, sans-serif; padding: 48px; background: #f8fafc; color: #0f172a; }
    main { max-width: 560px; margin: 0 auto; background: #fff; border: 1px solid #cbd5e1; border-radius: 12px; padding: 32px; }
    button { padding: 12px 20px; font-size: 16px; border-radius: 8px; border: 0; background: #1d4ed8; color: #fff; cursor: pointer; }
    [role="status"] { margin-top: 20px; padding: 12px 16px; background: #eff6ff; border-radius: 8px; font-weight: 600; }
  </style>
</head>
<body>
  <main>
    <h1>Canary Checkout</h1>
    <p>Synthetic 12-package canary verification target.</p>
    <button type="button" id="confirm-btn">Confirm order</button>
    <div role="status" id="order-status">Ready to submit</div>
  </main>
  <script>
    document.getElementById('confirm-btn').addEventListener('click', () => {
      document.getElementById('order-status').textContent = 'Order confirmed';
    });
  </script>
</body>
</html>`;

  const server = createServer((req, res) => {
    const pathname = new URL(req.url ?? '/', 'http://127.0.0.1').pathname;
    if (pathname === '/' || pathname === '/checkout') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
      return;
    }
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });

  const address = server.address();
  assert.ok(address && typeof address === 'object', 'Expected listening TCP address');
  return {
    server,
    url: `http://127.0.0.1:${address.port}`,
    close: () =>
      new Promise((resolve) => {
        server.closeAllConnections?.();
        server.close(() => resolve());
      }),
  };
}

async function startReturnConsoleProcess(consumerDir, dataDir, returnsBin) {
  const child = spawn(
    process.execPath,
    [
      returnsBin,
      '--port',
      '0',
      '--data-dir',
      dataDir,
    ],
    {
      cwd: consumerDir,
      env: buildChildEnv({ LANG: 'en_US.UTF-8', LC_ALL: 'en_US.UTF-8', LC_MESSAGES: 'en_US.UTF-8' }),
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    },
  );

  let stdout = '';
  let stderr = '';
  const url = await new Promise((resolveUrl, reject) => {
    const cleanup = () => {
      clearTimeout(timeout);
      child.stdout.off('data', onData);
      child.off('exit', onEarlyExit);
      child.off('error', onError);
    };

    const timeout = setTimeout(() => {
      cleanup();
      reject(new Error(`Timed out waiting for return-review-console to start.\nstdout: ${stdout}\nstderr: ${stderr}`));
    }, 15_000);

    const onData = (chunk) => {
      stdout += chunk.toString('utf8');
      const match = stdout.match(/http:\/\/127\.0\.0\.1:(\d+)/);
      if (match) {
        cleanup();
        resolveUrl(match[0]);
      }
    };

    const onEarlyExit = (code) => {
      cleanup();
      reject(new Error(`return-review-console exited early (${code}).\nstdout: ${stdout}\nstderr: ${stderr}`));
    };

    const onError = (error) => {
      cleanup();
      reject(new Error(`return-review-console failed to spawn: ${error.message}`, { cause: error }));
    };

    child.stdout.on('data', onData);
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
    });
    child.once('exit', onEarlyExit);
    child.once('error', onError);
  });

  const stop = async () => {
    if (child.exitCode !== null || child.signalCode !== null) return;
    await new Promise((resolveStop) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        clearTimeout(killTimer);
        clearTimeout(giveUpTimer);
        resolveStop();
      };
      const killTimer = setTimeout(() => {
        try {
          child.kill('SIGKILL');
        } catch {
          finish();
        }
      }, 5_000);
      const giveUpTimer = setTimeout(() => {
        finish();
      }, 10_000);
      child.once('close', finish);
      child.once('exit', () => {
        child.stdout?.destroy();
        child.stderr?.destroy();
      });
      try {
        child.kill('SIGTERM');
      } catch {
        finish();
      }
    });
    if (IS_WINDOWS) {
      // Allow Windows to release SQLite DB/WAL file handles after process termination.
      await new Promise((resolveDelay) => setTimeout(resolveDelay, 250));
    }
  };

  return { child, url, stop };
}

async function runStep1Bel(rootDir, artifactsDir) {
  const dir = await setupConsumer(rootDir, 'consumer-bel', [
    '@ihyeon/browser-error-log@latest',
    '@ihyeon/browser-error-log-react@latest',
    '@ihyeon/browser-error-log-protocol@latest',
    'react@19',
    'react-dom@19',
  ]);

  const protocolPkg = await readInstalledPackageJson(dir, '@ihyeon/browser-error-log-protocol');
  const sdkPkg = await readInstalledPackageJson(dir, '@ihyeon/browser-error-log');
  const reactPkg = await readInstalledPackageJson(dir, '@ihyeon/browser-error-log-react');

  assert.equal(protocolPkg.sideEffects, false, 'protocol sideEffects should be false');
  assert.equal(sdkPkg.sideEffects, false, 'sdk sideEffects should be false');

  const reactDistEsm = await readFile(
    join(dir, 'node_modules', '@ihyeon', 'browser-error-log-react', 'dist', 'index.js'),
    'utf8',
  );
  assert.ok(
    reactDistEsm.startsWith('"use client";') || reactDistEsm.startsWith("'use client';"),
    '@ihyeon/browser-error-log-react ESM build must start with "use client" directive',
  );

  // Verify CJS require() for all 3 packages + ./lite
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
      assert.equal(typeof protocol.validateEventBatch, 'function');
      assert.equal(typeof protocol.isEventType, 'function');
      assert.equal(protocol.isEventType('javascript'), true);
      assert.equal(protocol.isEventType('not-a-type'), false);
      assert.equal(typeof sdk.init, 'function');
      assert.equal(typeof lite.init, 'function');
      assert.equal(typeof reactAdapter.ErrorBoundary, 'function');
      `,
    ],
    { cwd: dir },
  );

  // Verify ESM + ./lite and full SDK capture + validateEventBatch + write v1 error log
  const errorLogPath = join(artifactsDir, 'captured-errors.json');
  const esmScript = `
    import assert from 'node:assert/strict';
    import { writeFile } from 'node:fs/promises';
    import * as protocol from '@ihyeon/browser-error-log-protocol';
    import { init as initFull } from '@ihyeon/browser-error-log';
    import { init as initLite } from '@ihyeon/browser-error-log/lite';
    import { ErrorBoundary } from '@ihyeon/browser-error-log-react';

    assert.equal(typeof ErrorBoundary, 'function');
    assert.equal(protocol.isEventType('javascript'), true);

    globalThis.window = globalThis;
    globalThis.document = {
      visibilityState: 'visible',
      addEventListener: () => {},
      removeEventListener: () => {},
    };
    globalThis.location = { href: 'http://127.0.0.1:4179/checkout' };
    globalThis.addEventListener ??= () => {};
    globalThis.removeEventListener ??= () => {};

    const liteBatches = [];
    const liteClient = initLite({
      project: 'canary-suite',
      environment: 'canary',
      release: '1.0.0-canary',
      captureGlobalErrors: false,
      captureUnhandledRejections: false,
      transport: async (batch) => {
        liteBatches.push(batch);
      },
    });
    const liteRef = liteClient.captureExceptionWithReference(
      new Error('Canary checkout timeout via lite'),
    );
    assert.ok(liteRef && liteRef.project === 'canary-suite' && liteRef.eventId);
    const liteFlush = await liteClient.flushWithResult();
    assert.equal(liteFlush.accepted, 1);
    assert.equal(liteBatches.length, 1);
    const liteValidation = protocol.validateEventBatch(liteBatches[0]);
    assert.equal(liteValidation.ok, true);
    liteClient.destroy();

    const fullBatches = [];
    const fullClient = initFull({
      project: 'canary-suite',
      environment: 'canary',
      release: '1.0.0-canary',
      captureGlobalErrors: false,
      captureUnhandledRejections: false,
      captureConsoleErrors: false,
      captureNetworkErrors: false,
      captureResourceErrors: false,
      transport: async (batch) => {
        fullBatches.push(batch);
      },
    });
    const fullRef = fullClient.captureExceptionWithReference(
      new Error('Canary checkout timeout while confirming order'),
    );
    assert.ok(fullRef && fullRef.project === 'canary-suite' && fullRef.eventId);
    const fullFlush = await fullClient.flushWithResult();
    assert.equal(fullFlush.accepted, 1);
    assert.equal(fullBatches.length, 1);
    const fullValidation = protocol.validateEventBatch(fullBatches[0]);
    assert.equal(fullValidation.ok, true);
    fullClient.destroy();

    const exported = {
      schemaVersion: 1,
      events: fullBatches[0].events,
    };
    await writeFile(${JSON.stringify(errorLogPath)}, JSON.stringify(exported, null, 2) + '\\n', 'utf8');

    console.log(JSON.stringify({
      liteEventId: liteRef.eventId,
      fullEventId: fullRef.eventId,
      project: fullRef.project,
      eventType: fullBatches[0].events[0].type,
      page: fullBatches[0].events[0].page,
    }));
  `;

  const res = await runCmd(process.execPath, ['--input-type=module', '-e', esmScript], {
    cwd: dir,
  });
  const belOutput = JSON.parse(res.stdout.trim());

  log(`Step 1 passed: captured eventId=${belOutput.fullEventId} (lite=${belOutput.liteEventId})`);
  return {
    versions: {
      '@ihyeon/browser-error-log-protocol': protocolPkg.version,
      '@ihyeon/browser-error-log': sdkPkg.version,
      '@ihyeon/browser-error-log-react': reactPkg.version,
    },
    errorLogPath,
    project: belOutput.project,
    eventId: belOutput.fullEventId,
    liteEventId: belOutput.liteEventId,
    checks: {
      esmAndCjs: true,
      useClientDirective: true,
      sideEffectsFalse: true,
      liteCaptureAndFlush: true,
      fullCaptureAndFlush: true,
      protocolBatchValidated: true,
    },
  };
}

async function runStep2Ett(rootDir, artifactsDir, belResult) {
  const dir = await setupConsumer(rootDir, 'consumer-ett', ['@ihyeon/error-to-test@latest']);
  const pkg = await readInstalledPackageJson(dir, '@ihyeon/error-to-test');
  const installed = await listInstalledPackages(dir);

  assert.equal(
    Object.keys(pkg.dependencies ?? {}).length,
    0,
    '@ihyeon/error-to-test must have 0 runtime dependencies',
  );
  assert.deepEqual(
    installed,
    ['@ihyeon/error-to-test'],
    `Expected only @ihyeon/error-to-test in node_modules, found: ${installed.join(', ')}`,
  );

  // Verify ESM + CJS require()
  await runCmd(
    process.execPath,
    [
      '-e',
      `
      const assert = require('node:assert/strict');
      const ett = require('@ihyeon/error-to-test');
      assert.equal(typeof ett.analyzeErrors, 'function');
      assert.equal(typeof ett.exportFlowQa, 'function');
      assert.equal(typeof ett.verifyBundle, 'function');
      `,
    ],
    { cwd: dir },
  );
  await runCmd(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `
      import assert from 'node:assert/strict';
      import { analyzeErrors, exportFlowQa, verifyBundle } from '@ihyeon/error-to-test';
      assert.equal(typeof analyzeErrors, 'function');
      assert.equal(typeof exportFlowQa, 'function');
      assert.equal(typeof verifyBundle, 'function');
      `,
    ],
    { cwd: dir },
  );

  const profilePath = join(artifactsDir, 'canary-profile.json');
  const profile = {
    schemaVersion: 'error-to-test/profile-1',
    name: '12-package canary profile',
    scenarios: [
      {
        id: 'canary-checkout-recovery',
        title: 'Checkout confirmation succeeds after recovery',
        match: {
          pagePath: '/checkout',
          messageIncludes: 'Canary checkout timeout',
        },
        requirement: 'Clicking Confirm order updates the status to Order confirmed.',
        expectedSource: 'Canary E2E synthetic contract',
        preconditions: ['Local synthetic canary HTTP server is running.'],
        setupConfirmed: true,
        steps: [
          { type: 'open', path: '/checkout' },
          {
            type: 'click',
            locator: { by: 'role', value: 'button', name: 'Confirm order' },
          },
          {
            type: 'assertText',
            locator: { by: 'role', value: 'status' },
            expected: 'Order confirmed',
            match: 'equals',
          },
        ],
      },
    ],
  };
  await writeFile(profilePath, JSON.stringify(profile, null, 2) + '\n', 'utf8');

  const analysisDir = join(artifactsDir, 'ett-analysis');
  const preparedDir = join(artifactsDir, 'ett-prepared-workspace');
  const ettBin = await resolvePackageBinScript(dir, '@ihyeon/error-to-test', 'error-to-test');

  await runNodeBin(
    ettBin,
    [
      'analyze',
      '--input',
      belResult.errorLogPath,
      '--profile',
      profilePath,
      '--reviewed',
      '--out',
      analysisDir,
    ],
    { cwd: dir },
  );

  await runNodeBin(
    ettBin,
    [
      'verify',
      analysisDir,
      '--input',
      belResult.errorLogPath,
      '--profile',
      profilePath,
    ],
    { cwd: dir },
  );

  const reference = JSON.stringify({
    project: belResult.project,
    eventId: belResult.eventId,
  });
  const traceRes = await runNodeBin(
    ettBin,
    ['trace', analysisDir, '--reference', reference, '--format', 'json'],
    { cwd: dir },
  );
  const trace = JSON.parse(traceRes.stdout);
  assert.equal(trace.found, true, `Expected trace.found === true for ${reference}`);
  assert.equal(trace.lookup?.eventId ?? trace.eventId, belResult.eventId);

  await runNodeBin(
    ettBin,
    [
      'prepare-run',
      analysisDir,
      '--out',
      preparedDir,
      '--input',
      belResult.errorLogPath,
      '--profile',
      profilePath,
    ],
    { cwd: dir },
  );

  const flowPath = join(preparedDir, 'flows', 'error-to-test.md');
  const suitePath = join(preparedDir, 'cases', 'error-to-test.json');
  const suite = JSON.parse(await readFile(suitePath, 'utf8'));
  assert.ok(Array.isArray(suite.cases) && suite.cases.length >= 1, 'Expected at least 1 exported Flow QA case');
  const tracedCaseId = suite.cases[0].id;
  assert.ok(typeof tracedCaseId === 'string' && tracedCaseId.length > 0);

  log(`Step 2 passed: verified & traced eventId=${belResult.eventId} -> caseId=${tracedCaseId}`);
  return {
    version: pkg.version,
    flowPath,
    suitePath,
    tracedCaseId,
    traceFound: trace.found,
    checks: {
      zeroRuntimeDeps: true,
      installedPackageCount: installed.length,
      esmAndCjs: true,
      analyzeVerifyTracePrepareRun: true,
    },
  };
}

async function runStep3Flow(rootDir, artifactsDir, ettResult, targetUrl) {
  const dir = await setupConsumer(rootDir, 'consumer-flow', ['@ihyeon/flow-qa@latest']);
  const pkg = await readInstalledPackageJson(dir, '@ihyeon/flow-qa');
  const flowBin = await resolvePackageBinScript(dir, '@ihyeon/flow-qa', 'flow-qa');

  const versionRes = await runNodeBin(flowBin, ['--version'], { cwd: dir });
  assert.equal(versionRes.stdout.trim(), pkg.version, 'flow-qa --version must match package.json');

  // Verify ESM + CJS require()
  await runCmd(
    process.execPath,
    [
      '-e',
      `
      const assert = require('node:assert/strict');
      const flowQa = require('@ihyeon/flow-qa');
      assert.equal(typeof flowQa.readSavedReport, 'function');
      assert.equal(typeof flowQa.validateSuite, 'function');
      `,
    ],
    { cwd: dir },
  );
  await runCmd(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `
      import assert from 'node:assert/strict';
      import { readSavedReport, validateSuite } from '@ihyeon/flow-qa';
      assert.equal(typeof readSavedReport, 'function');
      assert.equal(typeof validateSuite, 'function');
      `,
    ],
    { cwd: dir },
  );

  const workspaceDir = join(artifactsDir, 'flow-workspace');
  await runNodeBin(flowBin, ['init', workspaceDir], { cwd: dir });
  await runNodeBin(
    flowBin,
    ['connect', 'canary-web', '--url', targetUrl, '--workspace', workspaceDir],
    { cwd: dir },
  );

  const workspaceSuiteRel = join('cases', 'error-to-test.json');
  const workspaceSuitePath = join(workspaceDir, workspaceSuiteRel);
  const workspaceFlowPath = join(workspaceDir, 'flows', 'error-to-test.md');
  await mkdir(join(workspaceDir, 'cases'), { recursive: true });
  await mkdir(join(workspaceDir, 'flows'), { recursive: true });
  await copyFile(ettResult.flowPath, workspaceFlowPath);
  await copyFile(ettResult.suitePath, workspaceSuitePath);

  await runNodeBin(
    flowBin,
    ['validate', workspaceSuiteRel, '--workspace', workspaceDir],
    { cwd: dir },
  );

  const runArgs = [
    'run',
    workspaceSuiteRel,
    '--target',
    'canary-web',
    '--workspace',
    workspaceDir,
  ];
  let runRes = await runNodeBin(flowBin, runArgs, {
    cwd: dir,
    allowExitCodes: [0, 1, 2],
  });
  if (
    runRes.code !== 0 &&
    /Executable doesn't exist|browser.*not installed|playwright install/i.test(
      `${runRes.stdout}\n${runRes.stderr}`,
    )
  ) {
    log('Flow QA Chromium missing; installing Chromium via flow-qa browser install...');
    await runNodeBin(flowBin, ['browser', 'install'], { cwd: dir });
    runRes = await runNodeBin(flowBin, runArgs, { cwd: dir });
  }
  assert.equal(
    runRes.code,
    0,
    `flow-qa run failed (exit ${runRes.code}):\n${runRes.stdout}\n${runRes.stderr}`,
  );

  const runsRoot = join(workspaceDir, '.flowqa', 'runs');
  const runDirs = (await readdir(runsRoot)).sort();
  assert.ok(runDirs.length >= 1, 'Expected at least one saved run directory under .flowqa/runs');
  const latestRunDir = join(runsRoot, runDirs[runDirs.length - 1]);

  const savedSuitePath = join(latestRunDir, 'suite.json');
  const savedReportPath = join(latestRunDir, 'qa-report.json');
  const savedSuite = JSON.parse(await readFile(savedSuitePath, 'utf8'));
  const savedReport = JSON.parse(await readFile(savedReportPath, 'utf8'));

  assert.match(savedReport.suiteHash, /^[a-f0-9]{64}$/, 'qa-report.json must include a valid SHA-256 suiteHash');
  const caseEntry = (savedReport.cases ?? []).find((c) => c.id === ettResult.tracedCaseId);
  assert.ok(caseEntry, `Expected traced case ${ettResult.tracedCaseId} in qa-report.json`);
  assert.equal(caseEntry.status, 'passed', `Expected case ${ettResult.tracedCaseId} to pass`);
  assert.ok(
    (savedSuite.cases ?? []).some((c) => c.id === ettResult.tracedCaseId),
    `Expected traced case ${ettResult.tracedCaseId} in saved suite.json`,
  );

  log(`Step 3 passed: flow-qa run passed case=${ettResult.tracedCaseId}, suiteHash=${savedReport.suiteHash}`);
  return {
    version: pkg.version,
    consumerDir: dir,
    workspaceDir,
    runDirName: runDirs[runDirs.length - 1],
    runId: savedReport.runId ?? runDirs[runDirs.length - 1],
    savedSuitePath,
    savedReportPath,
    suiteHash: savedReport.suiteHash,
    caseId: ettResult.tracedCaseId,
    caseStatus: caseEntry.status,
    checks: {
      cliVersionMatches: true,
      esmAndCjs: true,
      initConnectValidateRun: true,
      suiteHashVerified: true,
    },
  };
}

async function runStep4Video(rootDir, artifactsDir, flowResult) {
  const dir = await setupConsumer(rootDir, 'consumer-video', ['@ihyeon/demo-video@latest']);
  const pkg = await readInstalledPackageJson(dir, '@ihyeon/demo-video');
  const installed = await listInstalledPackages(dir);
  const videoBin = await resolvePackageBinScript(dir, '@ihyeon/demo-video', 'demo-video');

  assert.equal(
    installed.length,
    3,
    `Expected 3 installed packages for @ihyeon/demo-video, got ${installed.length}: ${installed.join(', ')}`,
  );
  assert.ok(!installed.includes('tsx'), 'tsx must NOT be installed with @ihyeon/demo-video');
  assert.ok(
    !installed.includes('@ihyeon/flow-qa'),
    '@ihyeon/flow-qa must NOT be installed with @ihyeon/demo-video',
  );

  const versionRes = await runNodeBin(videoBin, ['--version'], { cwd: dir });
  assert.equal(versionRes.stdout.trim(), pkg.version, 'demo-video --version must match package.json');

  // Verify ESM + CJS require()
  await runCmd(
    process.execPath,
    [
      '-e',
      `
      const assert = require('node:assert/strict');
      const dv = require('@ihyeon/demo-video');
      assert.equal(typeof dv.runDoctor, 'function');
      assert.equal(typeof dv.replayFlowQa, 'function');
      assert.equal(typeof dv.readFlowQaReplay, 'function');
      `,
    ],
    { cwd: dir },
  );
  await runCmd(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `
      import assert from 'node:assert/strict';
      import { runDoctor, replayFlowQa, readFlowQaReplay } from '@ihyeon/demo-video';
      assert.equal(typeof runDoctor, 'function');
      assert.equal(typeof replayFlowQa, 'function');
      assert.equal(typeof readFlowQaReplay, 'function');
      `,
    ],
    { cwd: dir },
  );

  // Check doctor (and install Chromium if needed)
  let useWebmFallback = false;
  let doctorRes = await runNodeBin(videoBin, ['doctor'], {
    cwd: dir,
    allowExitCodes: [0, 1],
  });
  if (doctorRes.code !== 0) {
    const doctorOutput = `${doctorRes.stdout}\n${doctorRes.stderr}`;
    if (/(?:error|missing|fail)[^\n]*(?:chromium|browser)|executable doesn't exist/i.test(doctorOutput)) {
      log('Demo Video Chromium missing; running demo-video install-browser...');
      await runNodeBin(videoBin, ['install-browser'], { cwd: dir });
      doctorRes = await runNodeBin(videoBin, ['doctor'], { cwd: dir, allowExitCodes: [0, 1] });
    }
    if (doctorRes.code !== 0) {
      const postOutput = `${doctorRes.stdout}\n${doctorRes.stderr}`;
      if (process.env.CANARY_ALLOW_WEBM_FALLBACK === '1' && /ffmpeg/i.test(postOutput)) {
        log('FFmpeg absent locally and CANARY_ALLOW_WEBM_FALLBACK=1; testing demo-video --format webm fallback');
        useWebmFallback = true;
      } else {
        throw new Error(`demo-video doctor failed:\n${doctorRes.stdout}\n${doctorRes.stderr}`);
      }
    }
  }

  // Copy ONLY the two-file contract (suite.json + qa-report.json)
  const handoffDir = join(artifactsDir, 'video-two-file-handoff');
  await mkdir(handoffDir, { recursive: true });
  await copyFile(flowResult.savedSuitePath, join(handoffDir, 'suite.json'));
  await copyFile(flowResult.savedReportPath, join(handoffDir, 'qa-report.json'));
  const handoffFiles = (await readdir(handoffDir)).sort();
  assert.deepEqual(handoffFiles, ['qa-report.json', 'suite.json']);

  if (useWebmFallback) {
    const webmPath = join(artifactsDir, 'canary-replay.webm');
    await runNodeBin(
      videoBin,
      ['replay', handoffDir, '--case', flowResult.caseId, '--format', 'webm', '--out', webmPath],
      { cwd: dir },
    );
    const webmStat = await stat(webmPath);
    assert.ok(webmStat.size > 0, 'Generated WebM must be non-empty');
    const header = (await readFile(webmPath)).subarray(0, 4);
    assert.deepEqual([...header], [0x1a, 0x45, 0xdf, 0xa3], 'Generated WebM must start with EBML header');
    log(`Step 4 passed (WebM fallback): ${webmStat.size} bytes`);
    return {
      version: pkg.version,
      mp4: {
        codec: 'webm-fallback',
        bytes: webmStat.size,
      },
      checks: {
        installedPackages: installed,
        installedPackageCount: installed.length,
        noTsxInstalled: true,
        noFlowQaInstalled: true,
        cliVersionMatches: true,
        esmAndCjs: true,
        doctorPassed: false,
        webmFallbackVerified: true,
        twoFileHandoffOnly: true,
        ffprobeVerified: false,
      },
    };
  }

  const mp4Path = join(artifactsDir, 'canary-replay.mp4');
  await runNodeBin(
    videoBin,
    ['replay', handoffDir, '--case', flowResult.caseId, '--out', mp4Path],
    { cwd: dir },
  );

  const mp4Stat = await stat(mp4Path);
  assert.ok(mp4Stat.size > 0, 'Generated MP4 must be non-empty');

  const probeRes = await runCmd(
    FFPROBE_CMD,
    ['-v', 'error', '-print_format', 'json', '-show_streams', '-show_format', mp4Path],
    { cwd: dir },
  );
  const probe = JSON.parse(probeRes.stdout);
  const videoStream = (probe.streams ?? []).find((s) => s.codec_type === 'video');
  assert.ok(videoStream, 'Expected a video stream in generated MP4');
  assert.equal(videoStream.codec_name, 'h264', 'Expected H.264 codec');
  assert.equal(videoStream.width, 1280, 'Expected width 1280');
  assert.equal(videoStream.height, 720, 'Expected height 720');
  const fpsStr = videoStream.r_frame_rate || videoStream.avg_frame_rate;
  assert.equal(fpsStr, '30/1', `Expected 30fps (30/1), got ${fpsStr}`);
  const durationSec = Number(probe.format?.duration ?? videoStream.duration ?? 0);
  assert.ok(Number.isFinite(durationSec) && durationSec > 0, 'Expected positive MP4 duration');

  log(`Step 4 passed: H.264 ${videoStream.width}x${videoStream.height} @ 30fps (${durationSec.toFixed(2)}s, ${mp4Stat.size} bytes)`);
  return {
    version: pkg.version,
    mp4: {
      codec: videoStream.codec_name,
      width: videoStream.width,
      height: videoStream.height,
      fps: 30,
      durationSec: Number(durationSec.toFixed(2)),
      bytes: mp4Stat.size,
    },
    checks: {
      installedPackages: installed,
      installedPackageCount: installed.length,
      noTsxInstalled: true,
      noFlowQaInstalled: true,
      cliVersionMatches: true,
      esmAndCjs: true,
      doctorPassed: true,
      twoFileHandoffOnly: true,
      ffprobeVerified: true,
    },
  };
}

async function runStep5Returns(rootDir, artifactsDir) {
  const dir = await setupConsumer(rootDir, 'consumer-returns', [
    '@ihyeon/return-review-console@latest',
  ]);
  const pkg = await readInstalledPackageJson(dir, '@ihyeon/return-review-console');
  const installed = await listInstalledPackages(dir);
  const returnsBin = await resolvePackageBinScript(
    dir,
    '@ihyeon/return-review-console',
    'return-review-console',
  );

  assert.equal(
    Object.keys(pkg.dependencies ?? {}).length,
    0,
    '@ihyeon/return-review-console must have 0 runtime dependencies',
  );
  assert.deepEqual(installed, ['@ihyeon/return-review-console']);

  const versionRes = await runNodeBin(returnsBin, ['--version'], { cwd: dir });
  assert.equal(versionRes.stdout.trim(), pkg.version);

  const enHelp = await runNodeBin(returnsBin, ['--help'], {
    cwd: dir,
    env: buildChildEnv({
      LANG: 'en_US.UTF-8',
      LC_ALL: 'en_US.UTF-8',
      LC_MESSAGES: 'en_US.UTF-8',
      LANGUAGE: 'en',
    }),
  });
  assert.match(enHelp.stdout, /Usage:|Return Review Console/i, 'EN --help should render English output');

  const koHelp = await runNodeBin(returnsBin, ['--help'], {
    cwd: dir,
    env: buildChildEnv({
      LANG: 'ko_KR.UTF-8',
      LC_ALL: 'ko_KR.UTF-8',
      LC_MESSAGES: 'ko_KR.UTF-8',
      LANGUAGE: 'ko',
    }),
  });
  assert.match(koHelp.stdout, /사용법|반품 검수 콘솔/, 'KO --help should render Korean output');

  // Verify ESM + CJS require()
  await runCmd(
    process.execPath,
    [
      '-e',
      `
      const assert = require('node:assert/strict');
      const mod = require('@ihyeon/return-review-console');
      assert.equal(typeof mod.createReturnServer, 'function');
      `,
    ],
    { cwd: dir },
  );
  await runCmd(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `
      import assert from 'node:assert/strict';
      import { createReturnServer } from '@ihyeon/return-review-console';
      assert.equal(typeof createReturnServer, 'function');
      `,
    ],
    { cwd: dir },
  );

  const dataDir = join(artifactsDir, 'returns-data');
  const memoText = 'Canary E2E hold persistence verification';
  let proc1 = null;
  let proc2 = null;
  let heldReturnId = null;

  try {
    proc1 = await startReturnConsoleProcess(dir, dataDir, returnsBin);
    const listRes = await fetch(`${proc1.url}/api/returns`);
    assert.equal(listRes.status, 200);
    const { records } = await listRes.json();
    const pending = records.find((r) => r.status === 'pending');
    assert.ok(pending, 'Expected at least one pending return record');
    heldReturnId = pending.id;

    const getRes = await fetch(`${proc1.url}/api/returns/${heldReturnId}`);
    assert.equal(getRes.status, 200);
    const etag = getRes.headers.get('etag');
    assert.ok(etag, 'Expected ETag header from GET /api/returns/:id');

    const holdRes = await fetch(`${proc1.url}/api/returns/${heldReturnId}/hold`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'If-Match': etag,
        'Idempotency-Key': randomUUID(),
      },
      body: JSON.stringify({ reviewer: 'canary-bot', memo: memoText }),
    });
    assert.equal(holdRes.status, 200, `Expected 200 from POST /hold, got ${holdRes.status}`);
    const holdPayload = await holdRes.json();
    assert.equal(holdPayload.record.status, 'held');

    await proc1.stop();
    proc1 = null;

    // Restart server on the same --data-dir and confirm persistence
    proc2 = await startReturnConsoleProcess(dir, dataDir, returnsBin);
    const afterRes = await fetch(`${proc2.url}/api/returns/${heldReturnId}`);
    assert.equal(afterRes.status, 200);
    const afterPayload = await afterRes.json();
    assert.equal(afterPayload.record.status, 'held', 'Held status must persist across restart');
    const persistedMemo =
      afterPayload.record.memo ??
      afterPayload.record.lastMemo ??
      (afterPayload.record.history ?? []).at(-1)?.memo ??
      JSON.stringify(afterPayload.record);
    assert.ok(
      String(persistedMemo).includes(memoText),
      `Expected persisted memo to contain "${memoText}", got: ${persistedMemo}`,
    );

    await proc2.stop();
    proc2 = null;
  } finally {
    if (proc1) await proc1.stop();
    if (proc2) await proc2.stop();
  }

  log(`Step 5 passed: return ${heldReturnId} held & persisted across SQLite restart`);
  return {
    version: pkg.version,
    persistedReturnId: heldReturnId,
    persistedStatus: 'held',
    persistedMemo: memoText,
    checks: {
      zeroRuntimeDeps: true,
      installedPackageCount: installed.length,
      cliVersionMatches: true,
      localeEnAndKoHelp: true,
      esmAndCjs: true,
      holdAndRestartPersistence: true,
    },
  };
}

async function runStep6Webview(rootDir, flowResult, targetUrl) {
  const dir = await setupConsumer(rootDir, 'consumer-webview', [
    '@ihyeon/webview-bridge-mock@latest',
  ]);
  const pkg = await readInstalledPackageJson(dir, '@ihyeon/webview-bridge-mock');
  const installed = await listInstalledPackages(dir);

  assert.equal(
    Object.keys(pkg.dependencies ?? {}).length,
    0,
    '@ihyeon/webview-bridge-mock must have 0 runtime dependencies',
  );
  assert.deepEqual(
    installed,
    ['@ihyeon/webview-bridge-mock'],
    `Expected only @ihyeon/webview-bridge-mock in node_modules, found: ${installed.join(', ')}`,
  );

  // Verify CJS require() across all 3 subpaths
  await runCmd(
    process.execPath,
    [
      '-e',
      `
      const assert = require('node:assert/strict');
      const root = require('@ihyeon/webview-bridge-mock');
      const pw = require('@ihyeon/webview-bridge-mock/playwright');
      const insp = require('@ihyeon/webview-bridge-mock/inspector');
      assert.equal(typeof root.createBridgeMock, 'function');
      assert.equal(typeof pw.installPlaywrightBridge, 'function');
      assert.equal(typeof insp.mountBridgeInspector, 'function');
      `,
    ],
    { cwd: dir },
  );

  // Verify ESM + live Playwright Chromium WebView bridge roundtrip against synthetic target
  const playwrightEntryUrl = pathToFileURL(
    join(flowResult.consumerDir, 'node_modules', 'playwright', 'index.mjs'),
  ).href;

  const e2eScript = `
    import assert from 'node:assert/strict';
    import { createBridgeMock } from '@ihyeon/webview-bridge-mock';
    import { installPlaywrightBridge } from '@ihyeon/webview-bridge-mock/playwright';
    import { mountBridgeInspector } from '@ihyeon/webview-bridge-mock/inspector';
    import { chromium } from ${JSON.stringify(playwrightEntryUrl)};

    assert.equal(typeof createBridgeMock, 'function');
    assert.equal(typeof mountBridgeInspector, 'function');

    const executablePath = chromium.executablePath();
    const browser = await chromium.launch({ headless: true });
    try {
      const page = await browser.newPage();
      const bridge = await installPlaywrightBridge(page, {
        adapters: ['ios-webkit', 'android-interface'],
        scenario: 'payment-success',
        safeArea: 'iphone-dynamic-island',
      });
      await page.goto(${JSON.stringify(`${targetUrl}/checkout`)}, { waitUntil: 'domcontentloaded' });
      const receipt = await page.evaluate(() => new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('native:paymentResult timeout')), 5000);
        window.addEventListener('native:paymentResult', (ev) => {
          clearTimeout(timer);
          resolve(ev.detail);
        }, { once: true });
        window.webkit.messageHandlers.requestPayment.postMessage({ orderId: 'canary-10', amount: 12000 });
      }));
      assert.equal(receipt.status, 'succeeded');
      assert.equal(receipt.receiptId, 'rcpt_mock_001');
      const call = await bridge.expectCall('requestPayment', { adapter: 'ios-webkit', timeoutMs: 3000 });
      assert.equal(call.channel, 'requestPayment');
      const timeline = await bridge.getTimeline();
      assert.ok(timeline.length >= 1);
      console.log(JSON.stringify({
        executablePath,
        receiptId: receipt.receiptId,
        timelineCount: timeline.length,
      }));
    } finally {
      await browser.close();
    }
  `;

  const res = await runCmd(process.execPath, ['--input-type=module', '-e', e2eScript], {
    cwd: dir,
  });
  const output = JSON.parse(res.stdout.trim());

  log(`Step 6 passed: webview-bridge-mock roundtrip receipt=${output.receiptId} (timeline=${output.timelineCount})`);
  return {
    version: pkg.version,
    chromiumExecutablePath: output.executablePath,
    receiptId: output.receiptId,
    timelineCount: output.timelineCount,
    checks: {
      zeroRuntimeDeps: true,
      installedPackageCount: installed.length,
      esmAndCjsAll3Subpaths: true,
      playwrightBridgeRoundtrip: true,
    },
  };
}

async function runStep7Perf(rootDir, artifactsDir, targetUrl, chromiumExecutablePath) {
  const dir = await setupConsumer(rootDir, 'consumer-perf', ['@ihyeon/perf-median@latest']);
  const pkg = await readInstalledPackageJson(dir, '@ihyeon/perf-median');
  const perfBin = await resolvePackageBinScript(dir, '@ihyeon/perf-median', 'perf-median');

  const versionRes = await runNodeBin(perfBin, ['--version'], { cwd: dir });
  assert.equal(versionRes.stdout.trim(), pkg.version, 'perf-median --version must match package.json');

  // Verify CJS + ESM for . and ./core
  await runCmd(
    process.execPath,
    [
      '-e',
      `
      const assert = require('node:assert/strict');
      const root = require('@ihyeon/perf-median');
      const core = require('@ihyeon/perf-median/core');
      assert.equal(typeof root.measureUrl, 'function');
      assert.equal(core.computeStats([100, 110, 500]).median, 110);
      `,
    ],
    { cwd: dir },
  );
  await runCmd(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `
      import assert from 'node:assert/strict';
      import { measureUrl } from '@ihyeon/perf-median';
      import { computeStats } from '@ihyeon/perf-median/core';
      assert.equal(typeof measureUrl, 'function');
      assert.equal(computeStats([100, 110, 500]).median, 110);
      `,
    ],
    { cwd: dir },
  );

  const doctorArgs = ['doctor', '--json'];
  if (chromiumExecutablePath && existsSync(chromiumExecutablePath)) {
    doctorArgs.push('--chrome-path', chromiumExecutablePath);
  }
  const doctorRes = await runNodeBin(perfBin, doctorArgs, { cwd: dir });
  const doctor = JSON.parse(doctorRes.stdout);
  assert.equal(doctor.chromeFound, true, `Expected perf-median doctor to locate Chrome: ${doctorRes.stdout}`);

  const baselinePath = join(artifactsDir, 'perf-baseline.json');
  const reportMdPath = join(artifactsDir, 'perf-compare.md');
  const measureArgs = [
    'measure',
    '--url',
    `${targetUrl}/checkout`,
    '--runs',
    '1',
    '--preset',
    'desktop',
    '--out',
    baselinePath,
  ];
  if (doctor.chromePath) {
    measureArgs.push('--chrome-path', doctor.chromePath);
  }
  await runNodeBin(perfBin, measureArgs, { cwd: dir });

  const baseline = JSON.parse(await readFile(baselinePath, 'utf8'));
  assert.equal(baseline.schemaVersion, 'perf-median/report-1');
  assert.ok(typeof baseline.summary?.scores?.performance?.median === 'number');

  await runNodeBin(
    perfBin,
    ['compare', baselinePath, baselinePath, '--format', 'md', '--out', reportMdPath],
    { cwd: dir },
  );
  const reportMd = await readFile(reportMdPath, 'utf8');
  assert.ok(reportMd.length > 50, 'Expected non-empty markdown comparison report');

  const medianScore = baseline.summary.scores.performance.median;
  log(`Step 7 passed: perf-median measured score=${medianScore} and compared markdown report`);
  return {
    version: pkg.version,
    medianPerformanceScore: medianScore,
    checks: {
      cliVersionMatches: true,
      esmAndCjsDotAndCore: true,
      doctorChromeFound: true,
      liveMeasureAndCompare: true,
    },
  };
}

async function runStep8Mcp(rootDir, belResult, flowResult) {
  const dir = await setupConsumer(rootDir, 'consumer-mcp', ['@ihyeon/qa-mcp@latest']);
  const pkg = await readInstalledPackageJson(dir, '@ihyeon/qa-mcp');
  const mcpBin = await resolvePackageBinScript(dir, '@ihyeon/qa-mcp', 'qa-mcp');

  const versionRes = await runNodeBin(mcpBin, ['--version'], { cwd: dir });
  assert.equal(versionRes.stdout.trim(), pkg.version, 'qa-mcp --version must match package.json');

  // Verify CJS + ESM
  await runCmd(
    process.execPath,
    [
      '-e',
      `
      const assert = require('node:assert/strict');
      const mcp = require('@ihyeon/qa-mcp');
      assert.equal(typeof mcp.createQaMcpServer, 'function');
      assert.equal(typeof mcp.validateContractJson, 'function');
      `,
    ],
    { cwd: dir },
  );

  const doctorRes = await runNodeBin(
    mcpBin,
    ['doctor', '--workspace', flowResult.workspaceDir, '--json'],
    { cwd: dir },
  );
  const doctor = JSON.parse(doctorRes.stdout);
  assert.equal(doctor.package, '@ihyeon/qa-mcp');

  // Live stdio MCP handshake inspecting real Step 1 + Step 3 artifacts
  const errorLogRaw = await readFile(belResult.errorLogPath, 'utf8');
  const reportRelPath = `.flowqa/runs/${flowResult.runDirName}/qa-report.json`;
  const mcpScript = `
    import assert from 'node:assert/strict';
    import { createQaMcpServer, validateContractJson } from '@ihyeon/qa-mcp';
    import { Client } from '@modelcontextprotocol/sdk/client/index.js';
    import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

    assert.equal(typeof createQaMcpServer, 'function');
    assert.equal(typeof validateContractJson, 'function');

    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [${JSON.stringify(mcpBin)}, '--workspace', ${JSON.stringify(flowResult.workspaceDir)}],
      stderr: 'pipe',
    });
    const client = new Client({ name: 'canary-e2e-client', version: '1.0.0' });
    await client.connect(transport);
    try {
      const { tools } = await client.listTools();
      const toolNames = tools.map((t) => t.name).sort();
      assert.ok(toolNames.length >= 6, 'Expected at least 6 MCP tools, got: ' + toolNames.join(', '));
      const coreTools = [
        'qa_analyze_errors',
        'qa_compare_runs',
        'qa_record_replay',
        'qa_run_flow',
        'qa_trace_error',
        'qa_validate_contract',
      ];
      for (const expectedTool of coreTools) {
        assert.ok(
          toolNames.includes(expectedTool),
          'Expected core MCP tool "' + expectedTool + '" in: ' + toolNames.join(', '),
        );
      }

      const runsRes = await client.readResource({ uri: 'qa://workspace/runs' });
      const runsPayload = JSON.parse(runsRes.contents[0].text);
      assert.ok(Array.isArray(runsPayload.runs) && runsPayload.runs.length >= 1, 'Expected saved Flow QA run in qa://workspace/runs');
      assert.equal(runsPayload.runs[0].passed, 1);

      const pairRes = await client.callTool({
        name: 'qa_validate_contract',
        arguments: {
          filePath: 'cases/error-to-test.json',
          secondaryFilePath: ${JSON.stringify(reportRelPath)},
        },
      });
      assert.notEqual(pairRes.isError, true);
      const pairJson = JSON.parse(pairRes.content[0].text);
      assert.equal(pairJson.valid, true);
      assert.equal(pairJson.pairKind, 'suite+report');

      const belRes = await client.callTool({
        name: 'qa_validate_contract',
        arguments: {
          json: ${JSON.stringify(errorLogRaw)},
          secondaryJson: ${JSON.stringify(JSON.stringify({ project: belResult.project, eventId: belResult.eventId }))},
        },
      });
      assert.notEqual(belRes.isError, true, 'belRes error: ' + JSON.stringify(belRes));
      const belJson = JSON.parse(belRes.content[0].text);
      assert.equal(belJson.valid, true);
      assert.equal(belJson.pairKind, 'errors+reference');

      console.log(JSON.stringify({
        toolCount: toolNames.length,
        discoveredRuns: runsPayload.runs.length,
        pairKind: pairJson.pairKind,
        belValid: belJson.valid,
      }));
    } finally {
      await client.close();
    }
  `;

  const res = await runCmd(process.execPath, ['--input-type=module', '-e', mcpScript], {
    cwd: dir,
  });
  const mcpOut = JSON.parse(res.stdout.trim());

  log(`Step 8 passed: qa-mcp stdio verified ${mcpOut.toolCount} tools, ${mcpOut.discoveredRuns} workspace run(s), and suite+report pair`);
  return {
    version: pkg.version,
    toolCount: mcpOut.toolCount,
    discoveredRuns: mcpOut.discoveredRuns,
    checks: {
      cliVersionMatches: true,
      esmAndCjs: true,
      doctorPassed: true,
      stdioHandshakeAndArtifactValidation: true,
    },
  };
}

async function runStep9A11y(rootDir, artifactsDir, targetUrl) {
  const dir = await setupConsumer(rootDir, 'consumer-a11y', ['@ihyeon/a11y-gate@latest']);
  const pkg = await readInstalledPackageJson(dir, '@ihyeon/a11y-gate');
  const a11yBin = await resolvePackageBinScript(dir, '@ihyeon/a11y-gate', 'a11y-gate');

  const versionRes = await runNodeBin(a11yBin, ['--version'], { cwd: dir });
  assert.equal(versionRes.stdout.trim(), pkg.version, 'a11y-gate --version must match package.json');

  // Verify CJS + ESM for . and ./core
  await runCmd(
    process.execPath,
    [
      '-e',
      `
      const assert = require('node:assert/strict');
      const root = require('@ihyeon/a11y-gate');
      const core = require('@ihyeon/a11y-gate/core');
      assert.equal(typeof root.auditUrl, 'function');
      assert.equal(typeof root.runDoctor, 'function');
      assert.equal(typeof core.compareReports, 'function');
      assert.equal(typeof core.fingerprintViolation, 'function');
      `,
    ],
    { cwd: dir },
  );
  await runCmd(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `
      import assert from 'node:assert/strict';
      import { auditUrl, runDoctor } from '@ihyeon/a11y-gate';
      import { compareReports, fingerprintViolation } from '@ihyeon/a11y-gate/core';
      assert.equal(typeof auditUrl, 'function');
      assert.equal(typeof runDoctor, 'function');
      assert.equal(typeof compareReports, 'function');
      assert.equal(typeof fingerprintViolation, 'function');
      `,
    ],
    { cwd: dir },
  );

  const doctorRes = await runNodeBin(a11yBin, ['doctor', '--json'], { cwd: dir });
  const doctor = JSON.parse(doctorRes.stdout);
  assert.equal(doctor.ok, true, `Expected a11y-gate doctor to pass: ${doctorRes.stdout}`);
  assert.equal(doctor.playwright?.ok, true, 'Expected a11y-gate doctor playwright.ok === true');
  assert.equal(doctor.chromium?.ok, true, 'Expected a11y-gate doctor chromium.ok === true');
  assert.equal(doctor.axeCore?.ok, true, 'Expected a11y-gate doctor axeCore.ok === true');

  const a11yReportPath = join(artifactsDir, 'a11y-report.json');
  await runNodeBin(
    a11yBin,
    [
      'scan',
      '--url',
      `${targetUrl}/checkout`,
      '--themes',
      'light,dark',
      '--viewports',
      'desktop,mobile',
      '--out',
      a11yReportPath,
    ],
    { cwd: dir },
  );

  const report = JSON.parse(await readFile(a11yReportPath, 'utf8'));
  assert.equal(report.schemaVersion, 'a11y-gate/report-1');
  assert.equal(
    report.summary?.totalViolations,
    0,
    `Expected 0 WCAG violations on synthetic checkout page, got: ${JSON.stringify(report.violations)}`,
  );
  assert.equal(
    Array.isArray(report.violations) ? report.violations.length : -1,
    0,
    'Expected report.violations to be an empty array',
  );
  assert.equal(
    Array.isArray(report.targets) ? report.targets.length : -1,
    4,
    'Expected 4 scan targets (2 themes x 2 viewports)',
  );

  log(`Step 9 passed: a11y-gate scanned ${report.targets.length} targets with 0 violations (axe-core ${report.axeVersion})`);
  return {
    version: pkg.version,
    totalTargets: report.targets.length,
    totalViolations: report.summary.totalViolations,
    axeVersion: report.axeVersion,
    checks: {
      cliVersionMatches: true,
      esmAndCjsDotAndCore: true,
      doctorPassed: true,
      liveScanZeroViolations: true,
    },
  };
}

async function runStep10WebviewShell(rootDir) {
  const name = '@ihyeon/webview-qa-shell';
  const dir = await setupConsumer(rootDir, 'consumer-webview-shell', [`${name}@latest`]);
  const pkg = await readInstalledPackageJson(dir, name);
  const installed = await listInstalledPackages(dir);
  assert.deepEqual(Object.keys(pkg.dependencies ?? {}), [], `${name} must have 0 runtime dependencies`);
  assert.deepEqual(installed, [name], 'Expected only the WebView QA Shell generator in node_modules');

  const bin = await resolvePackageBinScript(dir, name, 'webview-qa-shell');
  const version = await runNodeBin(bin, ['--version'], { cwd: dir });
  assert.equal(version.stdout.trim(), pkg.version);
  const help = await runNodeBin(bin, ['--help'], { cwd: dir });
  assert.match(help.stdout, /webview-qa-shell init <new-directory>/);
  await runNodeBin(bin, ['init', 'qa-shell'], { cwd: dir });

  const projectDir = join(dir, 'qa-shell');
  const project = JSON.parse(await readFile(join(projectDir, 'package.json'), 'utf8'));
  assert.match(project.packageManager ?? '', /^pnpm@/);
  for (const script of ['doctor', 'launch:ios', 'launch:android']) {
    assert.ok(project.scripts?.[script], `Expected generated project script: ${script}`);
  }
  assert.ok((await stat(join(projectDir, 'pnpm-lock.yaml'))).isFile());
  assert.ok(!existsSync(join(projectDir, 'node_modules')), 'init must leave dependency installation to the user');

  log(`Step 10 passed: webview-qa-shell ${pkg.version} generated a standalone project`);
  return {
    version: pkg.version,
    checks: {
      zeroRuntimeDeps: true,
      installedPackageCount: installed.length,
      cliVersionMatches: true,
      cliHelp: true,
      generatedProjectWithLockfile: true,
    },
  };
}

async function main() {
  const startedAt = new Date().toISOString();
  const rootDir = await mkdtemp(join(tmpdir(), 'ihyeon-canary-e2e-'));
  const artifactsDir = join(rootDir, 'artifacts');
  await mkdir(artifactsDir, { recursive: true });

  let syntheticServer = null;
  try {
    const bel = await runStep1Bel(rootDir, artifactsDir);
    const ett = await runStep2Ett(rootDir, artifactsDir, bel);

    syntheticServer = await startSyntheticTargetServer();
    log(`Synthetic target server listening at ${syntheticServer.url}`);

    const flow = await runStep3Flow(rootDir, artifactsDir, ett, syntheticServer.url);
    const video = await runStep4Video(rootDir, artifactsDir, flow);
    const returns = await runStep5Returns(rootDir, artifactsDir);
    const webview = await runStep6Webview(rootDir, flow, syntheticServer.url);
    const perf = await runStep7Perf(rootDir, artifactsDir, syntheticServer.url, webview.chromiumExecutablePath);
    const mcp = await runStep8Mcp(rootDir, bel, flow);
    const a11y = await runStep9A11y(rootDir, artifactsDir, syntheticServer.url);
    const webviewShell = await runStep10WebviewShell(rootDir);

    const summary = {
      status: 'passed',
      startedAt,
      finishedAt: new Date().toISOString(),
      nodeVersion: process.version,
      platform: `${process.platform}-${process.arch}`,
      packages: {
        ...bel.versions,
        '@ihyeon/error-to-test': ett.version,
        '@ihyeon/flow-qa': flow.version,
        '@ihyeon/demo-video': video.version,
        '@ihyeon/return-review-console': returns.version,
        '@ihyeon/webview-bridge-mock': webview.version,
        '@ihyeon/webview-qa-shell': webviewShell.version,
        '@ihyeon/perf-median': perf.version,
        '@ihyeon/qa-mcp': mcp.version,
        '@ihyeon/a11y-gate': a11y.version,
      },
      chain: {
        project: bel.project,
        liteEventId: bel.liteEventId,
        eventId: bel.eventId,
        tracedCaseId: ett.tracedCaseId,
        flowRunId: flow.runId,
        suiteHash: flow.suiteHash,
        caseStatus: flow.caseStatus,
        mp4: video.mp4,
        returnReview: {
          returnId: returns.persistedReturnId,
          status: returns.persistedStatus,
          memo: returns.persistedMemo,
        },
        webviewBridge: {
          receiptId: webview.receiptId,
          timelineCount: webview.timelineCount,
        },
        perfMedian: {
          medianPerformanceScore: perf.medianPerformanceScore,
        },
        qaMcp: {
          toolCount: mcp.toolCount,
          discoveredRuns: mcp.discoveredRuns,
        },
        a11yGate: {
          totalTargets: a11y.totalTargets,
          totalViolations: a11y.totalViolations,
          axeVersion: a11y.axeVersion,
        },
      },
      isolationAndIntegrity: {
        consumerBel: bel.checks,
        consumerEtt: ett.checks,
        consumerFlow: flow.checks,
        consumerVideo: video.checks,
        consumerReturns: returns.checks,
        consumerWebview: webview.checks,
        consumerPerf: perf.checks,
        consumerMcp: mcp.checks,
        consumerA11y: a11y.checks,
        consumerWebviewShell: webviewShell.checks,
      },
    };

    process.stdout.write(JSON.stringify(summary, null, 2) + '\n');
  } finally {
    if (syntheticServer) {
      await syntheticServer.close();
    }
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
  process.stderr.write(`[canary-e2e] FAILED: ${error instanceof Error ? error.stack ?? error.message : String(error)}\n`);
  process.exitCode = 1;
});
