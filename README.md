# xianxia-idle

[中文说明](#中文说明) · MIT · Zero dependencies

Calculate idle RPG resource growth with large decimal balances and timed buffs.
Adapted from the cultivation display of a WeChat game. The runtime uses string
arithmetic so clients without BigInt can keep every digit.

## Quick start

Clone this repository and run `node example.js` or `node --test` (Node 22).
For a game, copy `index.js` and `LICENSE` together and import the ES module.

~~~js
import { project } from './index.js';

const state = project({
  rate: '60', from: 0, to: 60000,
  bonuses: [{ start: 15000, end: 45000, percent: 50 }]
});
// 60 base + 15 bonus = { whole: '75', remainder: 0 }
const next = project({ ...state, rate: '60', from: 60000, to: 60500 });
// { whole: '75', remainder: 3000000 } = 75.5
~~~

## Calculation rules

- Pass whole balance (default '0') and rate per minute as unsigned decimal strings without leading zeros.
- Times are nonnegative safe integer milliseconds on the same clock. A backwards clock earns zero.
- Optional capMs limits elapsed time from the start. Omit it for uncapped accrual.
- Bonuses add integer percentages over half-open intervals [start, end). Two 50% buffs double the base rate.
- Save both return fields. The fraction is remainder / 6,000,000. Start the next update at the previous effective end if carrying time forward.
- Unsafe input throws. Each segment duration multiplied by its total percentage must be at most 900719925474099. Split larger spans into smaller calls.
- Use trusted timestamps and rates for authoritative rewards. Client projections are for display.

## 中文说明

从微信修仙小游戏中提取的放置收益计算模块。适合修为、经验、金币等随时间增长的数值。运行代码无需 BigInt，测试用 BigInt 逐毫秒交叉验证。

下载仓库，在 Node.js 22 下运行 `node example.js` 查看示例，运行 `node --test` 执行测试。接入项目时复制 index.js 并保留 LICENSE。

上例每分钟增长 60 点，中间 30 秒享受 50% 加成，因此一分钟得到 75 点。再过半秒，余额为 75.5 点。

| 参数 | 含义 |
| --- | --- |
| whole / rate | 已有整数余额和每分钟基础收益，用无前导零的非负整数字符串表示，余额默认 '0' |
| remainder | 不足一整点的余数，默认 0，范围 0 至 5999999。续算时和 whole 一起保存 |
| from / to | 同一时钟的起止毫秒数，时间回退时收益为零 |
| capMs | 可选，从起点开始最多计算多少毫秒。若要补算剩余时间，从实际计算终点继续 |
| bonuses | 加成列表，开始时生效，结束时失效。百分比相加，两份 50% 等于双倍收益 |

时间和百分比使用非负安全整数。每段毫秒数乘以含基础 100 的总百分比不能超过 900719925474099，超出时请拆段计算。客户端可用于预览，实际发奖应由服务端使用可信数据计算。

## Contributing / 参与贡献

Please include a minimal example with expected and actual balances in bug reports.
For changes, add a regression test and run `node --test` before opening a PR.
欢迎提交问题和改进建议，请附最小复现、预期值与实际值。提交修改时请补充测试。

MIT © GoNoWherefast

## Realm breakthroughs / 境界突破

~~~js
import { breakthrough } from './index.js';

const rules = { chances: [2500, 500], pityStep: 500 };
const first = breakthrough({ ...rules, realm: 0, roll: 2500 });
const retry = breakthrough({ ...rules, ...first, roll: 2500 });
// first  → { realm: 0, failures: 1, chance: 2500, outcome: 'failure' }
// retry  → { realm: 1, failures: 0, chance: 3000, outcome: 'success' }
~~~

Each entry in `chances` gives the base probability of advancing from its
zero-based realm. Use integer basis points (0–10000). Each consecutive failure
adds `pityStep` (default 0), capped at 100%. Supply a fresh uniform integer
`roll` from 0 through 9999 for each real attempt. The example fixes both rolls
to show the effect of one failure. A roll below `chance` advances one realm
and resets failures. At realm `chances.length`, no roll is needed and the
result has outcome `max` and null chance. Check eligibility and costs separately.

境界从 0 开始，chances 的每一项表示从对应境界晋升的基础概率，单位为万分之一。
每次失败后，下次概率增加 pityStep（默认 0），最高 100%。示例固定两次抽值为 2500，
第一次恰好等于门槛，突破失败。第二次成功率升至 30%，突破成功，连续失败次数清零。
实际使用时每次独立均匀抽取 0 至 9999 的整数，严格小于门槛才成功。
境界达到数组长度时无需抽值，返回 max 和空概率。调用方负责修为门槛和材料扣除。
