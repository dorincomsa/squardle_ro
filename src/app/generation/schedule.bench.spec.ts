import type { Layout } from '../domain/rules';
import { ANSWERS } from '../../testing/words';
import { DAILY, WEEKLY } from './config';
import { generateFree } from './free-board';
import { Scheduler } from './schedule';
import { buildIndex } from './word-index';

/**
 * Generation benchmark (spec: "Generation is fast"). Run with BENCH=1.
 * Desktop budgets are 1/5 of the phone budgets: scheduled ≤ 100 ms, Free ≤ 10 ms.
 */
const enabled = (globalThis as { process?: { env?: Record<string, string> } }).process?.env?.['BENCH'] === '1';
const ix = buildIndex(ANSWERS);

/**
 * Worst uncached cost of opening the last period of each block in [firstBlock, lastBlock].
 * Each block is timed twice on a fresh scheduler and the faster run kept, to drop JIT/GC noise.
 */
function worstMs(mode: 'daily' | 'weekly', firstBlock: number, lastBlock: number): number {
  const block = mode === 'daily' ? DAILY.block : WEEKLY.block;
  const once = (n: number) => {
    const s = new Scheduler(ix); // empty cache every time
    const start = performance.now();
    s[mode](n);
    return performance.now() - start;
  };
  let worst = 0;
  for (let b = firstBlock; b <= lastBlock; b++) {
    const n = (b + 1) * block - 1;
    worst = Math.max(worst, Math.min(once(n), once(n)));
  }
  return worst;
}

describe.skipIf(!enabled)('generation benchmark', () => {
  // Year 1 = days 0..364; year 10 = days 3285..3649 (blocks touching those ranges).
  const dailyBlocks = (y: number) => [Math.floor((365 * (y - 1)) / 64), Math.floor((365 * y - 1) / 64)] as const;
  const weeklyBlocks = (y: number) => [Math.floor((52 * (y - 1)) / 26), Math.floor((52 * y - 1) / 26)] as const;

  it('opens Daily and Weekly within the time budget in year 1 and year 10', () => {
    const r = {
      daily1: worstMs('daily', ...dailyBlocks(1)),
      daily10: worstMs('daily', ...dailyBlocks(10)),
      weekly1: worstMs('weekly', ...weeklyBlocks(1)),
      weekly10: worstMs('weekly', ...weeklyBlocks(10)),
    };
    console.info('BENCH scheduled (worst uncached, ms):', JSON.stringify(r, (_, v) => (typeof v === 'number' ? +v.toFixed(1) : v)));
    for (const ms of Object.values(r)) expect(ms).toBeLessThanOrEqual(100);
  });

  // Cost per block varies with its anchor words, so "no growth" is checked as work, not time:
  // opening any period builds at most its own block (+ the Weekly blocks a Daily block spans).
  it.each([0, 63, 365, 3285, 3711, 36500])('opening day %i builds a bounded number of boards', (n) => {
    const s = new Scheduler(ix);
    s.daily(n);
    expect(s.stats.generated).toBeLessThanOrEqual(DAILY.block + 2 * WEEKLY.block);
    const w = new Scheduler(ix);
    w.weekly(Math.floor(n / 7));
    expect(w.stats.generated).toBeLessThanOrEqual(WEEKLY.block);
  });

  it.each<Layout>(['small', 'full'])('builds a Free %s board within budget', (layout) => {
    const banned = new Uint8Array(ANSWERS.length);
    let worst = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const start = performance.now();
      generateFree(ix, layout, banned, seed * 104729);
      worst = Math.max(worst, performance.now() - start);
    }
    console.info(`BENCH free ${layout} (worst of 200, ms): ${worst.toFixed(2)}`);
    expect(worst).toBeLessThanOrEqual(10);
  });
});
