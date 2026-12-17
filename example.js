import { project, breakthrough } from './index.js';

const result = project({
  whole: '9007199254740993',
  rate: '60',
  from: 0, to: 60_000,
  bonuses: [{ start: 15_000, end: 45_000, percent: 50 }]
});
console.log(result); // { whole: '9007199254741068', remainder: 0 }

const rules = { chances: [2500, 500], pityStep: 500 };
const first = breakthrough({ ...rules, realm: 0, roll: 2500 });
const retry = breakthrough({ ...rules, ...first, roll: 2500 });
console.log(first, retry); // Same roll fails at 25% and succeeds at 30%.
