import { colOf, geometry, rowOf } from './layout';
import type { Cell, Layout } from './rules';

/** Answers of one board: rows top→bottom, columns left→right (3+3 small, 5+5 full). */
export interface Puzzle {
  readonly layout: Layout;
  readonly rows: readonly string[];
  readonly cols: readonly string[];
}

/** Word on a line (rows first, then columns — see Geometry). */
export function wordOf(p: Puzzle, line: number): string {
  const l = geometry(p.layout).lines[line];
  return l.kind === 'row' ? p.rows[l.word] : p.cols[l.word];
}

/** Answer letter of a cell, or null for a blank cell. */
export function answerAt(p: Puzzle, cell: Cell): string | null {
  const g = geometry(p.layout);
  const row = g.rowLineAt[cell];
  if (row >= 0) return wordOf(p, row)[colOf(cell)];
  const col = g.colLineAt[cell];
  return col >= 0 ? wordOf(p, col)[rowOf(cell)] : null;
}

/** All answers in line order (rows, then columns). */
export const allWords = (p: Puzzle): string[] => [...p.rows, ...p.cols];

export const transpose = (p: Puzzle): Puzzle => ({ layout: p.layout, rows: p.cols, cols: p.rows });

/** Throws if the board breaks a layout rule; optionally checks words against a dictionary. */
export function assertValidPuzzle(p: Puzzle, dictionary?: ReadonlySet<string>): void {
  const g = geometry(p.layout);
  if (p.rows.length !== g.size || p.cols.length !== g.size) {
    throw new Error(`expected ${g.size} rows and ${g.size} columns`);
  }
  const words = allWords(p);
  for (const w of words) {
    if (!/^[a-z]{5}$/.test(w)) throw new Error(`not a 5-letter word: ${w}`);
    if (dictionary && !dictionary.has(w)) throw new Error(`not in the word list: ${w}`);
  }
  if (new Set(words).size !== words.length) throw new Error('repeated word');
  for (const cell of g.letterCells) {
    const [row, col] = [g.rowLineAt[cell], g.colLineAt[cell]];
    if (row >= 0 && col >= 0 && wordOf(p, row)[colOf(cell)] !== wordOf(p, col)[rowOf(cell)]) {
      throw new Error(`crossing mismatch at cell ${cell}`);
    }
  }
}
