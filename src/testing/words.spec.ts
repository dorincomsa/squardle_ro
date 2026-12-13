import { assertValidPuzzle } from '../app/domain/puzzle';
import { FULL, SMALL } from './fixtures';
import { ANSWERS, WORDS } from './words';

it('loads the real word lists; every answer is in the dictionary', () => {
  expect(WORDS.length).toBe(11553);
  expect(ANSWERS.length).toBe(3000);
  const dictionary = new Set(WORDS);
  expect(ANSWERS.filter((w) => !dictionary.has(w))).toEqual([]);
});

it('uses only real words in the fixtures', () => {
  const dictionary = new Set(WORDS);
  expect(() => assertValidPuzzle(SMALL, dictionary)).not.toThrow();
  expect(() => assertValidPuzzle(FULL, dictionary)).not.toThrow();
});
