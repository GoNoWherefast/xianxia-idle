import test from 'node:test';
import assert from 'node:assert/strict';
import { project, SCALE } from './index.js';

const base = { from: 0, to: 60000, rate: '1' };
test('carry across snapshots', () => {
  const half = project({ ...base, to: 30000 });
  assert.deepEqual(half, { whole: '0', remainder: SCALE / 2 });
  assert.deepEqual(project({ ...base, ...half, from: 30000 }), project(base));
});
test('clock rollback and elapsed cap', () => {
  assert.equal(project({ ...base, from: 70000 }).whole, '0');
  assert.deepEqual(project({ ...base, capMs: 500 }), project({ ...base, to: 500 }));
});
test('adjacent half-open windows', () => {
  const bonuses = [{start: 0, end: 30000, percent: 100},
    {start: 30000, end: 60000, percent: 50}];
  assert.deepEqual(project({ ...base, rate: '4', bonuses }), { whole: '7', remainder: 0 });
});
test('invalid and unsafe input', () => {
  for (const bad of [{rate: 3}, {whole: '-1'}, {rate: '01'}, {remainder: SCALE},
    {from: 0.5}, {capMs: -1}, {to: Number.MAX_SAFE_INTEGER},
    {bonuses: [{start: 10, end: 5, percent: 1}]}]) {
    assert.throws(() => project({ ...base, ...bad }));
  }
});
test('500 deterministic cases vs millisecond BigInt reference', () => {
  let seed = 75;
  const rand = n => (seed = (seed * 16807) % 2147483647) % n;
  for (let i = 0; i < 500; i++) {
    const bonuses = Array.from({ length: 6 }, () => {
      const start = rand(100);
      return { start, end: start + rand(70), percent: rand(200) };
    });
    const input = { from: 20, to: 120, capMs: rand(150), bonuses,
      whole: '9'.repeat(40), remainder: rand(SCALE), rate: String(1 + rand(99)) + '7'.repeat(40) };
    let total = BigInt(input.whole) * 6000000n + BigInt(input.remainder);
    for (let t = 20; t < Math.min(120, 20 + input.capMs); t++) {
      let pct = 100;
      for (const b of bonuses) if (b.start <= t && t < b.end) pct += b.percent;
      total += BigInt(input.rate) * BigInt(pct);
    }
    assert.deepEqual(project(input), {
      whole: String(total / 6000000n), remainder: Number(total % 6000000n)
    });
  }
});
