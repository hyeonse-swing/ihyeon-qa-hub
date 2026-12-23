import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { PACKAGES } from '../src/data/ecosystem.ts';

export function runtimePlan(packages) {
  const byVersion = new Map();
  const names = new Set();
  for (const { name, version, nodeRange } of packages) {
    assert.match(name, /^@ihyeon\/[a-z0-9-]+$/);
    assert.match(version, /^\d+\.\d+\.\d+$/);
    assert(!names.has(name), 'Duplicate package: ' + name);
    names.add(name);
    for (const range of nodeRange.split('||')) {
      const match = /^(?:>=|\^)(\d+\.\d+\.\d+)$/.exec(range.trim());
      assert(match, 'Unsupported Node range for ' + name + ': ' + nodeRange);
      const floor = match[1];
      if (!byVersion.has(floor)) byVersion.set(floor, []);
      const group = byVersion.get(floor);
      assert(!group.some(p => p.name === name), 'Duplicate floor for ' + name);
      group.push({ name, version, nodeRange });
    }
  }
  assert(byVersion.size > 0);
  return byVersion;
}

export function containsLocalPath(text) {
  const normalized = text.replace(/%2f/ig, '/').replace(/%5c/ig, '/').replace(/[\\/]+/g, '/');
  return /\/(?:Users|home)\/[\w.-]+\/|[a-zA-Z]:\/users\/[\w.-]+\/|\/(?:private\/)?var\/folders\/[a-z0-9_-]+\//.test(normalized);
}

function checkArchive(root) {
  for (const file of readdirSync(root, { withFileTypes: true })) {
    if (file.name === 'node_modules') continue;
    const path = join(root, file.name);
    if (file.isDirectory()) checkArchive(path);
    if (file.isFile()) assert(!containsLocalPath(readFileSync(path, 'utf8')), 'Local path in ' + file.name);
  }
}

function check(floor, executable, packages, reactVersion) {
  const cwd = mkdtempSync(join(tmpdir(), 'qa-floor-'));
  try {
    const dependencies = Object.fromEntries(packages.map(p => [p.name, p.version]));
    if (reactVersion) Object.assign(dependencies, { react: reactVersion, 'react-dom': reactVersion });
    if (dependencies['@ihyeon/webview-bridge-mock'] || dependencies['@ihyeon/flow-qa'] ||
      dependencies['@ihyeon/perf-median']) dependencies.playwright = '1.66.1';
    if (dependencies['@ihyeon/qa-mcp']) dependencies['@modelcontextprotocol/sdk'] = '1.32.3';
    writeFileSync(join(cwd, 'package.json'), JSON.stringify({ private: true, type: 'module', dependencies }));
    writeFileSync(join(cwd, 'expected.json'), JSON.stringify({ floor, packages, reactVersion }));
    copyFileSync(new URL('./runtime-consumer.mjs', import.meta.url), join(cwd, 'check.mjs'));
    if (dependencies['@ihyeon/perf-median']) {
      copyFileSync(new URL('./runtime-perf.mjs', import.meta.url), join(cwd, 'runtime-perf.mjs'));
    }
    // Use the maintained host npm, even when the consumer targets a historical Node runtime.
    execFileSync(process.execPath, [process.env.npm_execpath, 'install', '--no-audit', '--no-fund',
      '--ignore-scripts', '--registry=https://registry.npmjs.org'], { cwd, stdio: 'inherit', timeout: 240000 });
    for (const { name } of packages) checkArchive(join(cwd, 'node_modules', name));
    const env = { ...process.env };
    const pathKey = Object.keys(env).find(key => key.toUpperCase() === 'PATH') ?? 'PATH';
    env[pathKey] = dirname(executable) + delimiter + env[pathKey];
    if (dependencies.playwright) {
      const args = ['node_modules/playwright/cli.js', 'install', 'chromium'];
      if (process.platform === 'linux') args.push('--with-deps');
      execFileSync(executable, args, { cwd, env, stdio: 'inherit', timeout: 300000 });
    }
    execFileSync(executable, ['check.mjs'], { cwd, env, stdio: 'inherit', timeout: 600000 });
  } finally {
    rmSync(cwd, { recursive: true, force: true, maxRetries: 5 });
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const plan = runtimePlan(PACKAGES);
  const [floor, executable = process.execPath] = process.argv.slice(2);
  if (floor === '--list') {
    console.log(JSON.stringify([...plan.keys()]));
  } else {
    const packages = plan.get(floor);
    assert(packages, 'Select an exact Node floor using --list');
    assert.equal(execFileSync(executable, ['-p', 'process.versions.node'], { encoding: 'utf8' }).trim(), floor);
    const variants = packages.some(p => p.name === '@ihyeon/browser-error-log-react')
      ? ['18.3.1', '19.3.1'] : [null];
    for (const react of variants) check(floor, executable, packages, react);
  }
}
