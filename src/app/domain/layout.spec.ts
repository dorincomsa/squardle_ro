import { cellOf, geometry, isLetterCell } from './layout';

describe('geometry: small layout', () => {
  const g = geometry('small');

  it('has 21 letter cells, 4 blanks and 9 junctions', () => {
    expect(g.letterCells.length).toBe(21);
    const blanks = [...Array(25).keys()].filter((c) => !isLetterCell(g, c));
    expect(blanks).toEqual([cellOf(1, 1), cellOf(1, 3), cellOf(3, 1), cellOf(3, 3)]);
    const junctions = g.letterCells.filter((c) => g.rowLineAt[c] >= 0 && g.colLineAt[c] >= 0);
    expect(junctions.length).toBe(9);
  });

  it('maps slot 2 (index 1) to row 3 and column 3', () => {
    const [row, col] = g.slots[1];
    expect(g.lines[row]).toMatchObject({ kind: 'row', word: 1 });
    expect(g.lines[row].cells).toEqual([10, 11, 12, 13, 14]);
    expect(g.lines[col]).toMatchObject({ kind: 'col', word: 1 });
    expect(g.lines[col].cells).toEqual([2, 7, 12, 17, 22]);
  });

  it('finds the lines through blank, non-junction and junction cells', () => {
    expect([g.rowLineAt[cellOf(1, 1)], g.colLineAt[cellOf(1, 1)]]).toEqual([-1, -1]);
    expect([g.rowLineAt[cellOf(0, 1)], g.colLineAt[cellOf(0, 1)]]).toEqual([0, -1]);
    expect([g.rowLineAt[cellOf(1, 0)], g.colLineAt[cellOf(1, 0)]]).toEqual([-1, 3]);
    expect([g.rowLineAt[cellOf(2, 4)], g.colLineAt[cellOf(2, 4)]]).toEqual([1, 5]);
  });
});

describe('geometry: full layout', () => {
  const g = geometry('full');

  it('has 25 letter cells, each on one row and one column', () => {
    expect(g.letterCells.length).toBe(25);
    for (let c = 0; c < 25; c++) {
      expect(g.rowLineAt[c]).toBe(Math.floor(c / 5));
      expect(g.colLineAt[c]).toBe(5 + (c % 5));
    }
  });

  it('pairs slot i with row i and column i', () => {
    expect(g.slots).toEqual([0, 1, 2, 3, 4].map((i) => [i, 5 + i]));
  });

  it('is memoised', () => {
    expect(geometry('full')).toBe(g);
  });
});
