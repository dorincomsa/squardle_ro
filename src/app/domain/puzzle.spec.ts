import { FULL, SMALL } from '../../testing/fixtures';
import { cellOf } from './layout';
import { allWords, answerAt, assertValidPuzzle, transpose, wordOf } from './puzzle';

describe('puzzle accessors', () => {
  it('reads words by line id (rows then columns)', () => {
    expect(wordOf(SMALL, 0)).toBe('carte');
    expect(wordOf(SMALL, 4)).toBe('radar');
    expect(wordOf(FULL, 9)).toBe('ecart');
  });

  it('reads answers per cell, null on blanks', () => {
    expect(answerAt(SMALL, cellOf(0, 2))).toBe('r');
    expect(answerAt(SMALL, cellOf(1, 0))).toBe('a');
    expect(answerAt(SMALL, cellOf(1, 1))).toBeNull();
    expect(answerAt(FULL, cellOf(3, 4))).toBe('r');
  });

  it('lists all words and transposes', () => {
    expect(allWords(SMALL)).toEqual(['carte', 'budai', 'tarot', 'cabat', 'radar', 'edict']);
    expect(transpose(SMALL)).toEqual({ layout: 'small', rows: SMALL.cols, cols: SMALL.rows });
  });
});

describe('assertValidPuzzle', () => {
  it('accepts valid boards in both layouts, and their transposes', () => {
    for (const p of [SMALL, FULL, transpose(SMALL), transpose(FULL)]) {
      expect(() => assertValidPuzzle(p)).not.toThrow();
    }
  });

  it.each([
    ['a crossing mismatch', { ...SMALL, rows: ['carte', 'budai', 'tarom'] }, /crossing/],
    ['a repeated word', { ...SMALL, cols: ['carte', 'radar', 'edict'] }, /repeated|crossing/],
    ['a wrong word count', { ...FULL, rows: FULL.rows.slice(0, 4) }, /expected/],
    ['a malformed word', { ...SMALL, rows: ['carte', 'budaî', 'tarot'] }, /5-letter/],
  ])('rejects %s', (_, p, error) => {
    expect(() => assertValidPuzzle(p)).toThrow(error);
  });

  it('rejects words missing from the dictionary', () => {
    expect(() => assertValidPuzzle(SMALL, new Set(['carte']))).toThrow(/word list/);
  });
});
