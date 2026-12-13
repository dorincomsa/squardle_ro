import { allWords, assertValidPuzzle } from '../domain/puzzle';
import { ANSWERS } from '../../testing/words';
import { seeded } from './rng';
import { generateSmall } from './small-board';
import { buildIndex } from './word-index';

const ix = buildIndex(ANSWERS);
const dictionary = new Set(ANSWERS);
const none = new Uint8Array(ANSWERS.length);

describe('generateSmall', () => {
  it('builds valid boards from the list for 200 seeds', () => {
    for (let s = 0; s < 200; s++) {
      const p = generateSmall(ix, { banned: none, rnd: seeded(`t/${s}`), budget: 400 });
      expect(p).not.toBeNull();
      assertValidPuzzle(p!, dictionary);
    }
  });

  it('includes the anchor, as a row or a column, for nearly every word', () => {
    let found = 0;
    for (let s = 0; s < 200; s++) {
      const anchor = (s * 97) % ANSWERS.length;
      const p = generateSmall(ix, { anchor, banned: none, rnd: seeded(`a/${s}`), budget: 400 });
      if (!p) continue; // a few words fit no small board within budget; the scheduler skips them
      expect(allWords(p)).toContain(ANSWERS[anchor]);
      found++;
    }
    expect(found).toBeGreaterThanOrEqual(190);
  });

  it('never uses banned words', () => {
    // 20% banned: above the ~12% the Daily no-repeat window bans at most.
    const banned = new Uint8Array(ANSWERS.length).map((_, i) => (i % 5 === 0 ? 1 : 0));
    for (let s = 0; s < 200; s++) {
      const p = generateSmall(ix, { banned, rnd: seeded(`b/${s}`), budget: 400 });
      expect(p).not.toBeNull();
      for (const w of allWords(p!)) expect(banned[ix.idOf.get(w)!]).toBe(0);
    }
  });

  it('uses only allowed words when an allow-list is given', () => {
    const allow = new Uint8Array(ANSWERS.length).map((_, i) => (i % 2 === 0 ? 1 : 0));
    for (let s = 0; s < 50; s++) {
      const p = generateSmall(ix, { banned: none, allow, rnd: seeded(`w/${s}`), budget: 400 });
      expect(p).not.toBeNull();
      for (const w of allWords(p!)) expect(allow[ix.idOf.get(w)!]).toBe(1);
    }
  });

  it('is deterministic for a seed', () => {
    const run = () => generateSmall(ix, { banned: none, rnd: seeded('same'), budget: 400 });
    expect(run()).toEqual(run());
  });

  it('returns null when the budget is exhausted', () => {
    expect(generateSmall(ix, { banned: none, rnd: seeded('z'), budget: 0 })).toBeNull();
  });
});
