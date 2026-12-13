import { geometry } from './layout';
import { allWords, answerAt, type Puzzle, wordOf } from './puzzle';
import type { Cell, Status } from './rules';

/** Verdict for one guessed letter in one cell. Counts drive the direction arrows. */
export interface Feedback {
  readonly letter: string;
  readonly status: Status;
  /** Occurrences of the letter in the cell's row word (0 if none, or if green). */
  readonly rowCount: number;
  /** Occurrences of the letter in the cell's column word (0 if none, or if green). */
  readonly colCount: number;
}

/**
 * Judges a letter placed in a cell against the whole board (plain existence: repeats and locks ignored).
 * With `guess`, the arrow counts are capped at the letter's occurrences in the guess; the guess contains
 * the letter, so the cap never turns a count into 0 and the status is unaffected.
 */
export function judge(p: Puzzle, cell: Cell, letter: string, guess?: string): Feedback {
  if (answerAt(p, cell) === letter) return { letter, status: 'green', rowCount: 0, colCount: 0 };

  const g = geometry(p.layout);
  const cap = guess === undefined ? Infinity : count(guess, letter);
  const rowCount = Math.min(cap, occurrences(p, g.rowLineAt[cell], letter));
  const colCount = Math.min(cap, occurrences(p, g.colLineAt[cell], letter));
  return { letter, status: statusOf(p, letter, rowCount, colCount), rowCount, colCount };
}

function statusOf(p: Puzzle, letter: string, rowCount: number, colCount: number): Status {
  if (rowCount && colCount) return 'orange';
  if (rowCount) return 'yellow';
  if (colCount) return 'red';
  return allWords(p).some((w) => w.includes(letter)) ? 'white' : 'black';
}

function occurrences(p: Puzzle, line: number, letter: string): number {
  return line < 0 ? 0 : count(wordOf(p, line), letter);
}

function count(word: string, letter: string): number {
  let n = 0;
  for (const ch of word) if (ch === letter) n++;
  return n;
}
