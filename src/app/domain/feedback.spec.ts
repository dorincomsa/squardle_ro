import { FULL, SMALL } from '../../testing/fixtures';
import { judge } from './feedback';
import { cellOf } from './layout';

// SMALL: row 1 = carte, column 3 = radar, cell (1,3) = r  →  cellOf(0, 2)
const C13 = cellOf(0, 2);

describe('judge: cell status on the spec example board', () => {
  it.each([
    ['r', 'green', 0, 0],
    ['a', 'orange', 1, 2], // in carte (row) and radar (column)
    ['e', 'yellow', 1, 0], // carte only
    ['d', 'red', 0, 1], // radar only
    ['b', 'white', 0, 0], // elsewhere on the board (budai, cabat)
    ['z', 'black', 0, 0], // on no answer
  ] as const)('letter %s is %s', (letter, status, rowCount, colCount) => {
    expect(judge(SMALL, C13, letter)).toEqual({ letter, status, rowCount, colCount });
  });
});

describe('judge: arrow counts capped by the guess', () => {
  it('shows no more arrows than the guess has of that letter', () => {
    // cell (1,5) 1-based: row abace (a twice), column ecart (a once), answer e
    const cell = cellOf(0, 4);
    expect(judge(FULL, cell, 'a', 'zzzza')).toMatchObject({ status: 'orange', rowCount: 1, colCount: 1 });
    expect(judge(FULL, cell, 'a', 'zazza')).toMatchObject({ status: 'orange', rowCount: 2, colCount: 1 });
    expect(judge(FULL, cell, 'a', 'aazaa')).toMatchObject({ status: 'orange', rowCount: 2, colCount: 1 });
  });

  it('caps "acasa" (3 a) at 2 for the guess "scara"', () => {
    // row 1 = acasa; cell (1,2) 1-based has answer c and a column word without a
    const p = { layout: 'full' as const, rows: ['acasa', 'zzzzz', 'zzzzz', 'zzzzz', 'zzzzz'], cols: ['azzzz', 'czzzz', 'azzzz', 'szzzz', 'azzzz'] };
    expect(judge(p, cellOf(0, 1), 'a', 'scara')).toEqual({ letter: 'a', status: 'yellow', rowCount: 2, colCount: 0 });
    expect(judge(p, cellOf(0, 1), 'a', 'salut')).toMatchObject({ status: 'yellow', rowCount: 1 });
  });
});

describe('judge: rules beyond the example', () => {
  it('judges a full-board cell against its own row and column', () => {
    // cell (3,1) 1-based: row 3 = anina, column 1 = abate, answer a
    const cell = cellOf(2, 0);
    expect(judge(FULL, cell, 'n')).toMatchObject({ status: 'yellow', rowCount: 2, colCount: 0 });
    expect(judge(FULL, cell, 't')).toMatchObject({ status: 'red', rowCount: 0, colCount: 1 });
  });

  it('counts a double letter: orange with 2 sideways and 1 vertical', () => {
    // cell (1,5) 1-based: row abace (a twice), column ecart (a once), answer e
    expect(judge(FULL, cellOf(0, 4), 'a')).toEqual({
      letter: 'a',
      status: 'orange',
      rowCount: 2,
      colCount: 1,
    });
  });

  it('still counts letters that may already be found elsewhere', () => {
    // cell (1,4) 1-based on the small board: row carte has one c (possibly locked at (1,1))
    expect(judge(SMALL, cellOf(0, 3), 'c')).toMatchObject({ status: 'yellow', rowCount: 1 });
  });

  it('never gives orange or red to a small-board cell without a column word', () => {
    const cell = cellOf(0, 1); // (1,2) 1-based
    for (const letter of 'abcdefghijklmnopqrstuvwxyz') {
      expect(['green', 'yellow', 'white', 'black']).toContain(judge(SMALL, cell, letter).status);
    }
  });

  it('gives the shared diagonal cell exactly one verdict', () => {
    const v = judge(SMALL, cellOf(2, 2), 'a'); // slot 2 diagonal: budai × radar
    expect(v).toEqual({ letter: 'a', status: 'orange', rowCount: 1, colCount: 2 });
  });
});
