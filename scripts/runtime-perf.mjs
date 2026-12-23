import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { connect, createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { delimiter, dirname, isAbsolute, join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

async function freePort() {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const port = server.address().port;
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  return port;
}

async function confirmClosed(port) {
  const deadline = Date.now() + 5_000;
  while (Date.now() < deadline) {
    const refused = await new Promise(resolve => {
      const socket = connect({ host: '127.0.0.1', port });
      socket.setTimeout(500);
      const done = result => { socket.destroy(); resolve(result); };
      socket.once('connect', () => done(false));
      socket.once('error', error => done(error.code === 'ECONNREFUSED'));
      socket.once('timeout', () => done(false));
    });
    if (refused) return;
    await delay(100);
  }
  assert.fail(`Perf Median's server still accepts connections on loopback port ${port}.`);
}

export async function checkPerf(bin) {
  assert(isAbsolute(bin), 'Expected an absolute path to the Perf Median CLI.');
  const page = await readFile('site/index.html', 'utf8');
  const cwd = await mkdtemp(join(tmpdir(), 'qa-floor-perf-'));
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => key.toUpperCase() !== 'CHROME_PATH'));
  const pathKey = Object.keys(env).find(key => key.toUpperCase() === 'PATH') ?? 'PATH';
  env[pathKey] = dirname(process.execPath) + delimiter + (env[pathKey] ?? '');
  const run = (expectedCode, ...args) => {
    const result = spawnSync(process.execPath, [bin, ...args], {
      cwd, env, encoding: 'utf8', timeout: 80_000, windowsHide: true,
    });
    if (result.error) throw result.error;
    assert.equal(result.status, expectedCode, `perf-median ${args[0]}: ${result.stderr}`);
    return JSON.parse(result.stdout);
  };

  try {
    const doctor = run(0, 'doctor', '--json');
    assert.equal(doctor.chromeFound, true);
    assert(['chrome-launcher', 'playwright-cache'].includes(doctor.chromeSource), 'Expected automatic Chrome discovery.');
    assert(isAbsolute(doctor.chromePath));
    const explicit = run(0, 'doctor', '--chrome-path', doctor.chromePath, '--json');
    assert.equal(explicit.chromeSource, 'explicit');
    assert.equal(explicit.chromePath, doctor.chromePath);

    await mkdir(join(cwd, 'baseline'));
    await mkdir(join(cwd, 'bloated'));
    await writeFile(join(cwd, 'baseline/index.html'), page);
    const script = '<script src="/heavy.js"></script>';
    const bloatedPage = /<\/body>/i.test(page) ? page.replace(/<\/body>/i, script + '$&') : page + script;
    await writeFile(join(cwd, 'bloated/index.html'), bloatedPage);
    await writeFile(join(cwd, 'bloated/heavy.js'), '/*' + 'x'.repeat(256 * 1024) + '*/');
    await writeFile(join(cwd, 'budget.json'), JSON.stringify({
      schemaVersion: 'perf-median/budget-1',
      maxScriptTransferDeltaKB: 64,
    }));

    const measure = (output, source, flags = []) => {
      console.log(`Perf Median measuring ${output}.`);
      const report = run(0, 'measure', ...source, '--runs', '1', '--warmup', '0', '--preset', 'mobile', '--out', output, ...flags);
      assert.equal(report.schemaVersion, 'perf-median/report-1');
      assert.equal(report.environment.nodeVersion, process.version);
      assert.equal(report.environment.os, process.platform);
      assert.equal(report.runs.length, 1);
      assert(report.summary.vitals.lcpMs.median > 0);
      return report;
    };
    const baseline = measure('baseline.json', ['--serve', 'baseline']);
    const bloated = measure('bloated.json', ['--serve', 'bloated'], ['--chrome-path', doctor.chromePath]);
    const failed = run(1, 'compare', 'baseline.json', 'bloated.json', '--budget', 'budget.json', '--format', 'json', '--fail-on-env-mismatch');
    assert.equal(failed.passed, false);
    assert.equal(failed.environmentMatch, true);
    assert(failed.budgetViolations.some(violation => violation.kind === 'delta' && violation.metric === 'scriptTransferKB'));
    assert(bloated.summary.transferBytes.script.median - baseline.summary.transferBytes.script.median > 200 * 1024);

    const port = await freePort();
    await writeFile(join(cwd, 'managed-server.mjs'), `
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
const page = readFileSync('baseline/index.html');
const port = Number(process.argv[2]);
createServer((_req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(page);
}).listen(port, '127.0.0.1');
`);
    // Serve the original bytes at a separately labeled route to exercise
    // the budget and strict environment checks with the same fresh measurement.
    measure('recovered.json', ['--url', `http://127.0.0.1:${port}/?fixture=recovered`, '--cmd', `node managed-server.mjs ${port}`]);
    await confirmClosed(port);
    const recovered = run(0, 'compare', 'baseline.json', 'recovered.json', '--budget', 'budget.json', '--format', 'json');
    assert.equal(recovered.passed, true);
    assert.deepEqual(recovered.budgetViolations, []);

    const mismatch = run(1, 'compare', 'baseline.json', 'recovered.json', '--budget', 'budget.json', '--format', 'json', '--fail-on-env-mismatch');
    assert.equal(mismatch.environmentMatch, false);
    assert.equal(mismatch.passed, false);
    assert.deepEqual(mismatch.budgetViolations, []);
    assert(mismatch.environmentWarnings.some(warning => warning.startsWith('Path mismatch')));
    console.log(`Perf Median ${doctor.version}, ${doctor.platform}, Chrome discovery via ${doctor.chromeSource}: transfer budget fail and recovery, environment mismatch, and managed server shutdown passed.`);
  } finally {
    await rm(cwd, { recursive: true, force: true, maxRetries: 3 });
  }
}
