import type { Feedback } from '../domain/feedback';
import type { GameState } from '../domain/game';
import { colOf, type Geometry, geometry, isLetterCell, rowOf } from '../domain/layout';
import { answerAt } from '../domain/puzzle';
import { type Cell, RING_MAX, type Status } from '../domain/rules';

export interface RingEntry {
  readonly letter: string;
  readonly status: Status;
  /** Ring box 0..11, clockwise from the top-left: the guess number, wrapping after 12. */
  readonly box: number;
  /** The guess's arrow counts, kept with the letter: sideways (◀ ▶) and up/down (▲ ▼). */
  readonly arrowsH: number;
  readonly arrowsV: number;
  /** Same letter as the one picked on the keyboard (right-click / long press). */
  readonly highlight: boolean;
}

/** Everything a cell draws; computed, never stored. */
export interface CellView {
  readonly cell: Cell;
  readonly blank: boolean;
  /** Large centre letter, or null. */
  readonly letter: string | null;
  /** Background status: green when locked, the flash status, or null (neutral). */
  readonly status: Status | null;
  /** Arrows on each side (◀ ▶) and above/below (▲ ▼). */
  readonly arrowsH: number;
  readonly arrowsV: number;
  readonly ring: readonly RingEntry[];
  /** Part of the active slot's row or column. */
  readonly active: boolean;
  /** Letter shown only because the game was lost. */
  readonly revealed: boolean;
  /** Centre letter is the cell's own locked answer (drawn smaller and faded), not a draft over it. */
  readonly found: boolean;
}

export interface BoardView {
  readonly cells: readonly CellView[];
  /** Keyboard colour per letter, relative to the active row + column (absent = neutral). */
  readonly keyColors: ReadonlyMap<string, Status>;
  /** Grid row (0..4) of the active slot's row word, marked by an arrow on the left; null if solved or the game is over. */
  readonly activeRow: number | null;
  /** Grid column (0..4) of the active slot's column word, marked by an arrow above; null if solved or the game is over. */
  readonly activeCol: number | null;
}

/** Pure projection of the game, the typed draft, the current flash and the highlighted letter onto the 25 cells. */
export function toBoardView(
  state: GameState,
  draft: string,
  flash: ReadonlyMap<Cell, Feedback>,
  highlight: string | null = null,
): BoardView {
  const g = geometry(state.puzzle.layout);
  const playing = state.outcome === 'playing';

  // highlight: both words of the active slot; draft: only the unsolved word(s) the guess will be written to,
  // at position k within that word (same k for both words on the diagonal)
  const active = new Set<Cell>();
  const draftPos = new Map<Cell, number>();
  if (playing) {
    for (const line of g.slots[state.slot]) {
      g.lines[line].cells.forEach((cell, k) => {
        active.add(cell);
        if (!state.solved[line]) draftPos.set(cell, k);
      });
    }
  }

  const cells = Array.from({ length: 25 }, (_, cell): CellView => {
    const base = { cell, arrowsH: 0, arrowsV: 0, active: active.has(cell), revealed: false, found: false };
    if (!isLetterCell(g, cell)) return { ...base, blank: true, letter: null, status: null, ring: [] };

    const k = draftPos.get(cell);
    const typed = k === undefined ? null : (draft[k] ?? null);

    const ring = state.rings[cell].map(({ letter, status, round, rowCount, colCount }) => (
      { letter, status, box: round % RING_MAX, arrowsH: rowCount, arrowsV: colCount, highlight: letter === highlight }
    ));

    const shown = { ...base, blank: false, ring };
    const locked = state.locked[cell];
    if (locked === null && state.outcome === 'lost') {
      return { ...shown, letter: answerAt(state.puzzle, cell), status: null, revealed: true };
    }

    // the flash shows over locked cells too; they return to green when it ends
    const f = flash.get(cell);
    if (f) return { ...shown, letter: f.letter, status: f.status, arrowsH: f.rowCount, arrowsV: f.colCount };

    // locked: stays green; the draft may be written over it (display only)
    if (locked !== null) return { ...shown, letter: typed ?? locked, status: 'green', found: typed === null };
    return { ...shown, letter: typed, status: null };
  });

  const [rowLine, colLine] = g.slots[state.slot];
  return {
    cells,
    keyColors: keyColors(state, g),
    // arrows only point at the word(s) the next guess is written to
    activeRow: playing && !state.solved[rowLine] ? rowOf(g.lines[rowLine].cells[0]) : null,
    activeCol: playing && !state.solved[colLine] ? colOf(g.lines[colLine].cells[0]) : null,
  };
}

interface KeyFacts {
  black: boolean;
  inRow: boolean;
  outRow: boolean;
  inCol: boolean;
  outCol: boolean;
}

/**
 * What the rings prove about each letter for the active slot's row word R and column word C.
 * A cell of R judged the letter against R itself (yellow/orange = in R, anything else = not in R);
 * likewise a cell of C for C (red/orange = in C). Black anywhere = on no answer.
 */
function keyColors(state: GameState, g: Geometry): Map<string, Status> {
  const [rowLine, colLine] = g.slots[state.slot];
  const rowCells = new Set(g.lines[rowLine].cells);
  const colCells = new Set(g.lines[colLine].cells);
  const facts = new Map<string, KeyFacts>();
  state.rings.forEach((ring, cell) => {
    for (const { letter, status } of ring) {
      let f = facts.get(letter);
      if (!f) facts.set(letter, (f = { black: false, inRow: false, outRow: false, inCol: false, outCol: false }));
      if (status === 'black') f.black = true;
      if (rowCells.has(cell)) status === 'yellow' || status === 'orange' ? (f.inRow = true) : (f.outRow = true);
      if (colCells.has(cell)) status === 'red' || status === 'orange' ? (f.inCol = true) : (f.outCol = true);
    }
  });

  const colors = new Map<string, Status>();
  for (const [letter, f] of facts) {
    const color: Status | null = f.black ? 'black'
      : f.inRow && f.inCol ? 'orange'
      : f.inRow ? 'yellow'
      : f.inCol ? 'red'
      : f.outRow && f.outCol ? 'white'
      : null;
    if (color) colors.set(letter, color);
  }
  return colors;
}
