import { allWords, assertValidPuzzle, type Puzzle } from '../domain/puzzle';
import { ANSWERS } from '../../testing/words';
import { DAILY, WEEKLY } from './config';
import { shuffle, seeded } from './rng';
import { type BoardCache, Scheduler } from './schedule';
import { buildIndex } from './word-index';

const ix = buildIndex(ANSWERS);
const dictionary = new Set(ANSWERS);
const DAYS = 3650; // 10 years
const WEEKS = Math.ceil(DAYS / 7);

describe('Scheduler over 10 simulated years', () => {
  const s = new Scheduler(ix);
  const daily = Array.from({ length: DAYS }, (_, n) => s.daily(n));
  const weekly = Array.from({ length: WEEKS }, (_, w) => s.weekly(w));

  it('builds valid boards without ever dropping the bans', () => {
    daily.forEach((p) => assertValidPuzzle(p, dictionary));
    weekly.forEach((p) => assertValidPuzzle(p, dictionary));
    expect(s.stats.unbanned).toBe(0);
  });

  it('repeats no Daily word within 60 days inside a block', () => {
    expectNoRepeats(daily, DAILY.block, DAILY.window);
  });

  it('repeats no Weekly word inside a block (so no transposed reruns either)', () => {
    expectNoRepeats(weekly, WEEKLY.block, WEEKLY.window);
  });

  it('keeps Daily boards clear of their week’s Weekly words', () => {
    daily.forEach((p, n) => {
      const week = new Set(allWords(weekly[Math.floor(n / 7)]));
      for (const w of allWords(p)) expect(week.has(w)).toBe(false);
    });
  });

  it('anchors nearly every period on its deck word', () => {
    const hits = (boards: Puzzle[], mode: 'daily' | 'weekly') =>
      boards.filter((p, n) => allWords(p).includes(s.deckWord(mode, n))).length / boards.length;
    expect(hits(daily, 'daily')).toBeGreaterThan(0.9);
    expect(hits(weekly, 'weekly')).toBeGreaterThan(0.85);
  });
});

describe('Scheduler determinism', () => {
  it('builds day n directly exactly as after day n−1', () => {
    const sequential = new Scheduler(ix);
    for (let n = 0; n <= 200; n++) sequential.daily(n);
    expect(new Scheduler(ix).daily(200)).toEqual(sequential.daily(200));
    expect(new Scheduler(ix).weekly(30)).toEqual(sequential.weekly(30));
  });

  it('gives the same boards in any evaluation order', () => {
    const days = Array.from({ length: 140 }, (_, n) => n);
    const inOrder = new Scheduler(ix);
    const shuffled = new Scheduler(ix);
    const expected = days.map((n) => inOrder.daily(n));
    for (const n of shuffle(days, seeded('order'))) expect(shuffled.daily(n)).toEqual(expected[n]);
  });

  it('handles periods before launch (negative numbers)', () => {
    expect(new Scheduler(ix).daily(-1)).toEqual(new Scheduler(ix).daily(-1));
  });

  it('reuses a persistent cache instead of regenerating', () => {
    const store = new Map<string, Puzzle>();
    const cache: BoardCache = { get: (k) => store.get(k), set: (k, p) => store.set(k, p) };
    const first = new Scheduler(ix, cache);
    const board = first.daily(63);
    const second = new Scheduler(ix, cache);
    expect(second.daily(63)).toEqual(board);
    expect(second.stats.generated).toBe(0);
  });
});

function expectNoRepeats(boards: Puzzle[], block: number, window: number): void {
  const lastSeen = new Map<string, number>();
  boards.forEach((p, n) => {
    if (n % block === 0) lastSeen.clear();
    for (const w of allWords(p)) {
      const prev = lastSeen.get(w);
      if (prev !== undefined) expect(n - prev).toBeGreaterThan(window);
      lastSeen.set(w, n);
    }
  });
}
