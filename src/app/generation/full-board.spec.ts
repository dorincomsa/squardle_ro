import { allWords, assertValidPuzzle } from '../domain/puzzle';
import { ANSWERS } from '../../testing/words';
import { generateFull } from './full-board';
import { seeded } from './rng';
import { buildIndex } from './word-index';

const ix = buildIndex(ANSWERS);
const dictionary = new Set(ANSWERS);
const none = new Uint8Array(ANSWERS.length);

describe('generateFull', () => {
  it('builds valid boards from the list for 100 seeds', () => {
    for (let s = 0; s < 100; s++) {
      const p = generateFull(ix, { banned: none, rnd: seeded(`t/${s}`), budget: 3000 });
      expect(p).not.toBeNull();
      assertValidPuzzle(p!, dictionary);
    }
  });

  it('places the anchor as a row or a column, for nearly every word', () => {
    let found = 0;
    for (let s = 0; s < 100; s++) {
      const anchor = (s * 131) % ANSWERS.length;
      const p = generateFull(ix, { anchor, banned: none, rnd: seeded(`a/${s}`), budget: 3000 });
      if (!p) continue; // rare words fit few full boards; the scheduler skips them
      assertValidPuzzle(p, dictionary);
      expect(allWords(p)).toContain(ANSWERS[anchor]);
      found++;
    }
    expect(found).toBeGreaterThanOrEqual(90);
  });

  it('never uses banned words', () => {
    const banned = new Uint8Array(ANSWERS.length).map((_, i) => (i % 10 === 0 ? 1 : 0));
    for (let s = 0; s < 100; s++) {
      const p = generateFull(ix, { banned, rnd: seeded(`b/${s}`), budget: 3000 });
      expect(p).not.toBeNull();
      for (const w of allWords(p!)) expect(banned[ix.idOf.get(w)!]).toBe(0);
    }
  });

  it('uses only allowed words when an allow-list is given', () => {
    const allow = new Uint8Array(ANSWERS.length).map((_, i) => (i % 10 === 0 ? 0 : 1));
    for (let s = 0; s < 30; s++) {
      const p = generateFull(ix, { banned: none, allow, rnd: seeded(`w/${s}`), budget: 3000 });
      expect(p).not.toBeNull();
      for (const w of allWords(p!)) expect(allow[ix.idOf.get(w)!]).toBe(1);
    }
  });

  it('is deterministic for a seed', () => {
    const run = () => generateFull(ix, { anchor: 7, banned: none, rnd: seeded('same'), budget: 3000 });
    expect(run()).toEqual(run());
  });

  it('returns null when the budget is exhausted', () => {
    expect(generateFull(ix, { banned: none, rnd: seeded('z'), budget: 0 })).toBeNull();
  });
});
