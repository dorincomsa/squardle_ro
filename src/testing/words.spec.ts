import { assertValidPuzzle } from '../app/domain/puzzle';
import { FULL, SMALL } from './fixtures';
import { WORDS } from './words';

it('loads the real word list', () => {
  expect(WORDS.length).toBe(4169);
});

it('uses only real words in the fixtures', () => {
  const dictionary = new Set(WORDS);
  expect(() => assertValidPuzzle(SMALL, dictionary)).not.toThrow();
  expect(() => assertValidPuzzle(FULL, dictionary)).not.toThrow();
});
