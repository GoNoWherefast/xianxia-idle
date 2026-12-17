// One minute in milliseconds, scaled by 100 for integer percentages.
export const SCALE = 6_000_000;

function natural(n, name) {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(name);
  return n;
}

function decimal(s, name) {
  if (typeof s !== 'string' || !/^(0|[1-9][0-9]*)$/.test(s)) throw new TypeError(name);
  return s;
}

function add(a, b) {
  let i = a.length, j = b.length, carry = 0, out = '';
  while (i || j || carry) {
    const n = (i ? +a[--i] : 0) + (j ? +b[--j] : 0) + carry;
    out = String(n % 10) + out;
    carry = Math.floor(n / 10);
  }
  return out;
}

function multiply(a, factor) {
  // Each intermediate digit needs room for 9 * factor plus the carry.
  if (factor > Math.floor(Number.MAX_SAFE_INTEGER / 10)) throw new RangeError('interval too large');
  if (!factor || a === '0') return '0';
  let carry = 0, out = '';
  for (let i = a.length - 1; i >= 0; i--) {
    const n = +a[i] * factor + carry;
    out = String(n % 10) + out;
    carry = Math.floor(n / 10);
  }
  return (carry ? String(carry) : '') + out;
}

function split(units) {
  let remainder = 0, whole = '';
  for (const digit of units) {
    const n = remainder * 10 + Number(digit);
    whole += String(Math.floor(n / SCALE));
    remainder = n % SCALE;
  }
  return { whole: whole.replace(/^0+(?=\d)/, ''), remainder };
}

/** Project a snapshot over [from, to). All times are integer milliseconds. */
export function project({
  whole = '0', remainder = 0, rate, from, to, bonuses = [], capMs
}) {
  decimal(whole, 'whole');
  decimal(rate, 'rate');
  natural(from, 'from');
  natural(to, 'to');
  if (natural(remainder, 'remainder') >= SCALE) throw new RangeError('remainder');
  const elapsed = Math.min(Math.max(0, to - from),
    capMs === undefined ? Number.MAX_SAFE_INTEGER : natural(capMs, 'capMs'));
  const stop = from + elapsed;
  const events = [[stop, 0]];
  for (const { start, end, percent } of bonuses) {
    natural(start, 'start');
    natural(end, 'end');
    natural(percent, 'percent');
    if (end < start) throw new RangeError('bonus end before start');
    const a = Math.max(start, from), b = Math.min(end, stop);
    if (a < b) events.push([a, percent], [b, -percent]);
  }
  events.sort((a, b) => a[0] - b[0]);
  let cursor = from, multiplier = 100, units = String(remainder);
  for (const [time, delta] of events) {
    units = add(units, multiply(rate, (time - cursor) * multiplier));
    multiplier = natural(multiplier + delta, 'combined percentage');
    cursor = time;
  }
  const gain = split(units);
  return { whole: add(whole, gain.whole), remainder: gain.remainder };
}

/** Resolve a single attempt using basis points and a caller-supplied roll. */
export function breakthrough({ realm, chances, failures = 0, pityStep = 0, roll }) {
  natural(realm, 'realm');
  natural(failures, 'failures');
  if (!Array.isArray(chances) || realm > chances.length) throw new RangeError('chances');
  for (const chance of chances) {
    if (natural(chance, 'chance') > 10000) throw new RangeError('chance');
  }
  if (natural(pityStep, 'pityStep') > 10000) throw new RangeError('pityStep');
  if (realm === chances.length) return { realm, failures, chance: null, outcome: 'max' };
  if (natural(roll, 'roll') >= 10000) throw new RangeError('roll');

  // Even the smallest positive step saturates after 10,000 failures.
  const chance = Math.min(10000, chances[realm] + Math.min(failures, 10000) * pityStep);
  if (roll < chance) return { realm: realm + 1, failures: 0, chance, outcome: 'success' };
  return { realm, failures: natural(failures + 1, 'failures'), chance, outcome: 'failure' };
}
