import test from 'node:test';
import assert from 'node:assert/strict';
import { breakthrough } from './index.js';

const rules = { realm: 0, chances: Object.freeze([2500, 500]), pityStep: 500 };

test('failure improves the next attempt, success resets the counter', () => {
  const first = breakthrough({ ...rules, roll: 2500 });
  assert.deepEqual(first, { realm: 0, failures: 1, chance: 2500, outcome: 'failure' });
  const next = breakthrough({ ...rules, ...first, roll: 2999 });
  assert.deepEqual(next, { realm: 1, failures: 0, chance: 3000, outcome: 'success' });
  assert.equal(breakthrough({ ...rules, ...next, roll: 500 }).outcome, 'failure');
});

test('each basis point corresponds to exactly one successful roll', () => {
  for (const chance of [0, 1, 3750, 9999, 10000]) {
    let count = 0;
    for (let roll = 0; roll < 10000; roll++) {
      if (breakthrough({ realm: 0, chances: [chance], roll }).outcome === 'success') count++;
    }
    assert.equal(count, chance);
  }
});

test('pity caps at certainty and max realm needs no roll', () => {
  const last = breakthrough({ ...rules, realm: 1, failures: 20, roll: 9999 });
  assert.equal(last.chance, 10000);
  assert.deepEqual(breakthrough({ ...rules, ...last }),
    { realm: 2, failures: 0, chance: null, outcome: 'max' });
});

test('invalid or overflowing inputs fail explicitly', () => {
  for (const bad of [{roll: -1}, {roll: 10000}, {realm: 3}, {realm: 0.1},
    {chances: [10001]}, {failures: -1}, {pityStep: 10001},
    {failures: Number.MAX_SAFE_INTEGER, pityStep: 0}]) {
    assert.throws(() => breakthrough({ ...rules, roll: 9999, ...bad }), RangeError);
  }
});
