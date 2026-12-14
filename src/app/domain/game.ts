import { type Feedback, judge } from './feedback';
import { geometry } from './layout';
import type { Puzzle } from './puzzle';
import { type Cell, LIVES, RING_MAX } from './rules';

export type Outcome = 'playing' | 'won' | 'lost';

/** A ring entry: a non-green verdict and the 0-based index of the guess that made it. */
export interface RingMark extends Feedback {
  readonly round: number;
}

export interface GameState {
  readonly puzzle: Puzzle;
  readonly lives: number;
  /** Active slot index (0-based). */
  readonly slot: number;
  /** Locked (green) letter per cell, or null. */
  readonly locked: readonly (string | null)[];
  /** Earlier non-green verdicts per cell (locked cells included), oldest first, from the last RING_MAX guesses only. */
  readonly rings: readonly (readonly RingMark[])[];
  /** Per line (rows, then columns): all five cells locked. */
  readonly solved: readonly boolean[];
  readonly guesses: readonly string[];
  readonly outcome: Outcome;
}

export interface GuessOutcome {
  readonly state: GameState;
  /** Non-green verdicts of this guess, by cell, locked cells included (what flashes on the board). */
  readonly flashes: ReadonlyMap<Cell, Feedback>;
}

export function newGame(puzzle: Puzzle): GameState {
  const g = geometry(puzzle.layout);
  return {
    puzzle,
    lives: LIVES,
    slot: 0,
    locked: new Array<string | null>(25).fill(null),
    rings: Array.from({ length: 25 }, () => []),
    solved: new Array<boolean>(g.lines.length).fill(false),
    guesses: [],
    outcome: 'playing',
  };
}

/** Applies an already-validated 5-letter guess to the active slot. */
export function applyGuess(state: GameState, word: string): GuessOutcome {
  if (state.outcome !== 'playing') throw new Error('game is over');
  const g = geometry(state.puzzle.layout);

  // 1. Target cells: every cell of the slot's unsolved lines (diagonal once), locked cells included.
  const targets = new Map<Cell, string>();
  for (const line of g.slots[state.slot]) {
    if (state.solved[line]) continue;
    g.lines[line].cells.forEach((cell, k) => targets.set(cell, word[k]));
  }

  // 2. Judge; lock greens; ring the rest. A locked cell is judged too, but its letter and lock never change.
  const round = state.guesses.length;
  const oldest = round + 1 - RING_MAX;
  const locked = [...state.locked];
  // marks are in round order, so only a ring whose first mark is too old needs filtering
  const rings = state.rings.map((r) => (r.length && r[0].round < oldest ? r.filter((m) => m.round >= oldest) : r));
  const flashes = new Map<Cell, Feedback>();
  for (const [cell, letter] of targets) {
    const verdict = judge(state.puzzle, cell, letter, word);
    if (verdict.status === 'green') {
      locked[cell] = letter; // a locked cell can only be judged green for its own letter
    } else {
      flashes.set(cell, verdict);
      rings[cell] = [...rings[cell], { ...verdict, round }];
    }
  }

  // 3–5. Completion, lives, outcome.
  const solved = g.lines.map((line) => line.cells.every((cell) => locked[cell] !== null));
  const gained = solved.filter((s, i) => s && !state.solved[i]).length;
  const lives = state.lives - 1 + gained;
  const outcome: Outcome = solved.every(Boolean) ? 'won' : lives <= 0 ? 'lost' : 'playing';

  // 6. Next slot with an unsolved line.
  const slot = outcome === 'playing' ? nextSlot(solved, g.slots, state.slot) : state.slot;

  return {
    state: { ...state, lives, slot, locked, rings, solved, guesses: [...state.guesses, word], outcome },
    flashes,
  };
}

/** Rebuilds a game from its accepted guesses; ignores any beyond the end of the game. */
export function replay(puzzle: Puzzle, guesses: readonly string[]): GameState {
  let state = newGame(puzzle);
  for (const word of guesses) {
    if (state.outcome !== 'playing') break;
    state = applyGuess(state, word).state;
  }
  return state;
}

function nextSlot(solved: readonly boolean[], slots: readonly (readonly number[])[], from: number): number {
  for (let step = 1; step <= slots.length; step++) {
    const slot = (from + step) % slots.length;
    if (slots[slot].some((line) => !solved[line])) return slot;
  }
  return from;
}
