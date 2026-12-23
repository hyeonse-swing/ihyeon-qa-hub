import assert from 'node:assert/strict';
import test from 'node:test';
import { PACKAGES } from '../src/data/ecosystem.ts';
import { runtimePlan, containsLocalPath } from '../scripts/runtime-floors.mjs';

test('every supported Node range has one exact consumer floor', () => {
  const plan = runtimePlan(PACKAGES);
  assert.equal(plan.size, 9);
  const consumers = [...plan.values()].flat();
  assert.equal(consumers.length, 26);
  assert.equal(new Set(consumers.map(p => p.name)).size, 12);
  assert.deepEqual(plan.get('18.0.0').map(p => p.name).sort(),
    ['@ihyeon/browser-error-log', '@ihyeon/browser-error-log-protocol', '@ihyeon/browser-error-log-react']);
  assert.deepEqual(plan.get('22.19.0').map(p => p.name), ['@ihyeon/perf-median']);
});

test('unparsed ranges and duplicated consumers cannot silently reduce coverage', () => {
  const entry = PACKAGES[0];
  assert.throws(() => runtimePlan([]));
  assert.throws(() => runtimePlan([entry, entry]), /Duplicate package/);
  assert.throws(() => runtimePlan([{ ...entry, nodeRange: '>=22' }]), /Unsupported Node range/);
  assert.throws(() => runtimePlan([{ ...entry, nodeRange: '^22.1.0 || >=22.1.0' }]), /Duplicate floor/);
});

test('archive checks distinguish absolute workstation paths from API routes and portable defaults', () => {
  const user = 'example-account';
  assert(containsLocalPath(['', 'Users', user, 'source'].join('/')));
  assert(containsLocalPath(['C:', 'Users', user, 'source'].join('\\\\')));
  assert(containsLocalPath(encodeURIComponent(['', 'home', user, 'source'].join('/'))));
  assert(!containsLocalPath('https://example.test/users/:id'));
  assert(!containsLocalPath('$HOME/Android/Sdk'));
});
