import { allWords, assertValidPuzzle } from '../domain/puzzle';
import type { Layout } from '../domain/rules';
import { ANSWERS } from '../../testing/words';
import { generateFree } from './free-board';
import { Scheduler } from './schedule';
import { banWords, buildIndex } from './word-index';

const ix = buildIndex(ANSWERS);
const dictionary = new Set(ANSWERS);

describe('generateFree', () => {
  // today's Daily + this week's Weekly answers are off-limits
  const s = new Scheduler(ix);
  const spoilers = [...allWords(s.daily(10)), ...allWords(s.weekly(1))];
  const banned = banWords(ix, spoilers);

  it.each<Layout>(['small', 'full'])('never uses a banned word in 100 %s boards', (layout) => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 100; seed++) {
      const p = generateFree(ix, layout, banned, seed * 7919);
      assertValidPuzzle(p, dictionary);
      expect(p.layout).toBe(layout);
      for (const w of allWords(p)) expect(spoilers).not.toContain(w);
      seen.add(allWords(p).join());
    }
    expect(seen.size).toBeGreaterThan(95); // boards vary
  });

  it('banWords ignores unknown words', () => {
    expect(banWords(ix, ['zzzzz']).every((b) => b === 0)).toBe(true);
  });
});
