// Copied into an isolated npm consumer. Keep syntax and standard APIs compatible with Node 18.0.0.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { once } from 'node:events';
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';

const read = file => JSON.parse(readFileSync(file, 'utf8'));
const write = (file, value) => writeFileSync(file, JSON.stringify(value));
const { floor, packages, reactVersion } = read('expected.json');
assert.equal(process.versions.node, floor);
const lock = read('package-lock.json').packages;
const require = createRequire(import.meta.url);
const bins = new Map();

async function cli(name, args, expected = 0) {
  try {
    const { stdout } = await promisify(execFile)(process.execPath, [bins.get(name), ...args],
      { timeout: 90000, maxBuffer: 4 * 1024 * 1024 });
    assert.equal(expected, 0, name + ' succeeded unexpectedly');
    return stdout;
  } catch (error) {
    if (expected !== 0 && error.code === expected) return error.stdout;
    throw error;
  }
}

async function checkSdk() {
  for (const load of [id => import(id), require]) {
    const protocol = await load('@ihyeon/browser-error-log-protocol');
    const ref = { project: 'synthetic', eventId: 'fixture' };
    const text = protocol.formatEventReference(ref);
    assert(new TextEncoder().encode(text).length > 0);
    assert.deepEqual(protocol.parseEventReference(text), ref);
    assert(!protocol.parseEventReference('{}'));
    assert.equal(protocol.validateEventBatch({ events: [null] }).ok, false);
    for (const suffix of ['', '/lite']) {
      const { init } = await load('@ihyeon/browser-error-log' + suffix);
      const batches = [];
      const options = { project: ref.project, transport: async batch => { batches.push(batch); } };
      const ssr = init(options);
      try {
        ssr.captureException(new Error('SSR'));
        assert.equal((await ssr.flushWithResult()).accepted, 0);
        assert.equal(batches.length, 0);
      } finally { ssr.destroy(); }
      globalThis.self = Object.assign(new EventTarget(), { location: { href: 'https://example.test/' } });
      const browser = init(options);
      try {
        const id = browser.captureException(new Error('Synthetic event'));
        await browser.flushWithResult();
        assert.equal(batches.length, 1);
        assert.equal(batches[0].events[0].eventId, id);
        assert.equal(protocol.validateEventBatch(batches[0]).ok, true);
      } finally {
        browser.destroy();
        delete globalThis.self;
      }
    }
    const react = await load('react');
    const { renderToString } = await load('react-dom/server');
    const { ErrorBoundary } = await load('@ihyeon/browser-error-log-react');
    assert.equal(react.version, reactVersion);
    const html = renderToString(react.createElement(ErrorBoundary, { client: {}, useDefaultFallback: true },
      react.createElement('strong', null, 'server')));
    assert.equal(html, '<strong>server</strong>');
  }
}

async function checkDesk() {
  const { createReturnServer } = await import('@ihyeon/return-review-console');
  const data = '한글 원본';
  mkdirSync(data);
  const open = async directory => {
    const server = createReturnServer({ databasePath: resolve(directory, 'console.sqlite'), qa: false });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    try {
      const reply = await fetch('http://127.0.0.1:' + server.address().port + '/api/returns/RET-2418');
      assert.equal(reply.status, 200);
      return await reply.json();
    } finally { await new Promise(done => server.close(done)); }
  };
  const before = await open(data);
  const backup = '백업 사본.sqlite';
  await cli('return-review-console', ['backup', '--data-dir', data, '--out', backup]);
  await cli('return-review-console', ['restore', '--from', backup, '--data-dir', '복원 사본']);
  assert.deepEqual(await open('복원 사본'), before);
}

async function checkReview() {
  const examples = 'node_modules/@ihyeon/error-to-test/examples/';
  copyFileSync(examples + 'errors.json', 'events.json');
  for (const size of [490, 491]) {
    const profile = read(examples + 'profile.json');
    profile.scenarios[0].title = '한'.repeat(163) + 'A'.repeat(size - 489);
    write('profile.json', profile);
    const bundle = '검토 자료 ' + size;
    const output = '실행 폴더 ' + size;
    await cli('error-to-test', ['analyze', '--input', 'events.json', '--profile', 'profile.json',
      '--min-count', '2', '--reviewed', '--out', bundle]);
    await cli('error-to-test', ['prepare-run', bundle, '--out', output], size === 490 ? 0 : 2);
    if (size === 490) {
      assert.equal(Buffer.byteLength(read(join(output, 'cases/error-to-test.json')).cases[0].title), size);
    } else {
      assert(!readdirSync('.').includes(output));
    }
  }
}

async function checkMcp() {
  const { Client } = await import('@modelcontextprotocol/sdk/client/index.js');
  const { StdioClientTransport } = await import('@modelcontextprotocol/sdk/client/stdio.js');
  const client = new Client({ name: 'published-consumer', version: '1.0.0' });
  const transport = new StdioClientTransport({ command: process.execPath,
    args: [bins.get('qa-mcp'), '--workspace', '.'] });
  try {
    await client.connect(transport);
    assert.equal((await client.listTools()).tools.length, 9);
    const result = await client.callTool({ name: 'qa_validate_contract', arguments: { filePath: 'events.json' } });
    assert(!result.isError);
    assert.equal(JSON.parse(result.content[0].text).valid, true);
  } finally { await client.close(); }
}

const pageHtml = '<!doctype html><html lang="en"><meta charset="utf-8"><title>Local QA</title>' +
  '<body style="background:#fff"><main><h1>Local test</h1>' +
  '<p role="status" style="color:#aaa;font-size:16px">Item unavailable</p></main></body></html>';

async function withPage(check) {
  const server = createServer((_, response) => {
    response.writeHead(200, { 'Content-Type': 'text/html' }).end(pageHtml);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try { await check('http://127.0.0.1:' + server.address().port); }
  finally { await new Promise(done => server.close(done)); }
}

async function checkA11y(url) {
  const scan = async (label, tags, expected) => {
    const file = label + '.json';
    const baseline = label === 'initial' ? [] : ['--baseline', 'baseline.json'];
    const output = await cli('a11y-gate', ['scan', '--url', url, '--viewports', 'desktop,mobile', '--themes', 'light,dark',
      '--tags', tags, '--format', 'json', '--out', file, ...baseline], expected);
    const report = read(file);
    assert.equal(report.themes.length * report.viewports.length, 4);
    assert.equal(report.summary.totalTargets, 4);
    const { summary } = JSON.parse(output);
    assert.equal(summary.resolvedCount, 0);
    return summary;
  };
  const full = 'wcag2a,wcag2aa';
  const { newCount } = await scan('initial', full, 1);
  assert.equal(newCount, 4);
  await cli('a11y-gate', ['baseline', 'initial.json', '--out', 'baseline.json']);
  assert.equal((await scan('focused', 'wcag2a', 0)).unscannedCount, newCount);
  assert.equal((await scan('repeat', full, 0)).persistedCount, newCount);
}

async function checkFlow(url) {
  const workspace = '한글 작업';
  const args = ['--workspace', workspace];
  await cli('flow-qa', ['init', workspace]);
  write(join(workspace, 'cases/local.json'), {
    schemaVersion: 'flow-qa/suite-1', platform: 'web', id: 'local', title: 'Local page',
    requirements: [{ id: 'R_local', text: 'Show the status' }],
    cases: [{ id: 'TC_local', title: 'Check status', requirementIds: ['R_local'],
      preconditions: [], questions: [], steps: [{ type: 'open', path: '/' },
        { type: 'assertText', locator: { by: 'role', value: 'status' }, expected: 'Item unavailable', match: 'equals' }] }],
  });
  await cli('flow-qa', ['connect', 'local', '--url', url, ...args]);
  await cli('flow-qa', ['run', 'cases/local.json', '--target', 'local', ...args]);
  const runs = join(workspace, '.flowqa', 'runs');
  const directory = readdirSync(runs).find(entry => !entry.startsWith('.'));
  const report = read(join(runs, directory, 'qa-report.json'));
  assert.equal(report.status, 'passed');
  assert.equal(report.cases[0].status, 'passed');
}

async function checkBridge() {
  const { chromium } = await import('playwright');
  const { installPlaywrightBridge } = await import('@ihyeon/webview-bridge-mock/playwright');
  const { createBridgeMock } = await import('@ihyeon/webview-bridge-mock');
  const original = { existing: true };
  const targetWindow = { AndroidInterface: original };
  const mock = createBridgeMock({ targetWindow, scenario: 'payment-success' });
  try { assert.notEqual(targetWindow.AndroidInterface, original); }
  finally { mock.destroy(); }
  assert.equal(targetWindow.AndroidInterface, original);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const bridge = await installPlaywrightBridge(page, { scenario: 'payment-success', safeArea: 'iphone-notch' });
    await page.goto('data:text/html,<title>Bridge</title>');
    await page.evaluate(() => {
      window.replies = [];
      window.addEventListener('native:paymentResult', event => window.replies.push(event.detail.status));
    });
    for (const [i, adapter] of ['ios-webkit', 'android-interface', 'rn-webview'].entries()) {
      if (i === 1) await bridge.setScenario('payment-cancelled');
      if (i === 2) await assert.rejects(bridge.setScenario('unknown-scenario'), /Unknown scenario/);
      await page.evaluate(index => {
        const args = { type: 'requestPayment', id: index };
        if (index === 0) window.webkit.messageHandlers.requestPayment.postMessage(args);
        else if (index === 1) window.AndroidInterface.requestPayment(args);
        else window.ReactNativeWebView.postMessage(JSON.stringify(args));
      }, i);
      await bridge.expectCall('requestPayment', { adapter, timeoutMs: 5000 });
      await page.waitForFunction(index => window.replies.length > index, i, { timeout: 5000 });
    }
    assert.deepEqual(await page.evaluate(() => window.replies), ['succeeded', 'cancelled', 'cancelled']);
    await bridge.clearTimeline();
    assert.deepEqual(await bridge.getTimeline(), []);
  } finally { await browser.close(); }
}

for (const { name, version, nodeRange } of packages) {
  const root = 'node_modules/' + name;
  const pkg = read(root + '/package.json');
  assert.equal(pkg.name, name);
  assert.equal(pkg.version, version);
  assert.equal(pkg.engines.node, nodeRange);
  assert.match(lock[root].integrity, /^sha512-/);
  for (const [key, spec] of Object.entries(pkg.exports ?? {})) {
    if (key.endsWith('.json')) continue;
    const entry = name + key.slice(1);
    await import(entry);
    if (spec.require) require(entry);
  }
  for (const [command, file] of Object.entries(pkg.bin ?? {})) {
    bins.set(command, resolve(root, file));
    await cli(command, ['--help']);
  }
}

mkdirSync('site');
writeFileSync('site/index.html', pageHtml);
if (reactVersion) await checkSdk();
if (bins.has('return-review-console')) await checkDesk();
if (bins.has('error-to-test')) await checkReview();
if (bins.has('qa-mcp')) await checkMcp();
if (bins.has('a11y-gate')) await withPage(checkA11y);
if (bins.has('flow-qa')) await withPage(checkFlow);
if (packages.some(p => p.name === '@ihyeon/webview-bridge-mock')) await checkBridge();
if (bins.has('webview-qa-shell')) {
  await cli('webview-qa-shell', ['init', 'shell']);
  const expected = packages.find(p => p.name === '@ihyeon/webview-qa-shell').version;
  for (const root of ['shell', 'shell/native']) assert.equal(read(join(root, 'package.json')).version, expected);
}
if (bins.has('demo-video')) {
  const { assertSupportedNode, SKILL_NAMES } = await import('@ihyeon/demo-video');
  assertSupportedNode();
  assert.equal(SKILL_NAMES.length, 2);
}
if (bins.has('perf-median')) {
  const { checkPerf } = await import('./runtime-perf.mjs');
  await checkPerf(bins.get('perf-median'));
}
console.log('QA_FLOOR ' + JSON.stringify({ floor, platform: process.platform, reactVersion, packages }));
