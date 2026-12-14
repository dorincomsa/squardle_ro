import { FULL, SMALL } from '../../testing/fixtures';
import { applyGuess, type GameState, newGame, replay } from './game';
import { cellOf, geometry } from './layout';
import type { Puzzle } from './puzzle';

/** Locks every cell of the given lines (and marks the lines solved) in a fresh game. */
function withLocked(puzzle: Puzzle, lines: number[], patch: Partial<GameState> = {}): GameState {
  const g = geometry(puzzle.layout);
  const s = newGame(puzzle);
  const locked = [...s.locked];
  for (const line of lines) {
    for (const cell of g.lines[line].cells) locked[cell] = 'x';
  }
  const solved = g.lines.map((l) => l.cells.every((c) => locked[c] !== null));
  return { ...s, locked, solved, ...patch };
}

describe('applyGuess (task 2.5)', () => {
  it('writes one guess into the slot row and column and judges each cell once', () => {
    const { state, flashes } = applyGuess(newGame(FULL), 'carte');
    // greens: (1,5) e in abace; (4,1) t and (5,1) e in abate
    expect(state.locked[cellOf(0, 4)]).toBe('e');
    expect(state.locked[cellOf(3, 0)]).toBe('t');
    expect(state.locked[cellOf(4, 0)]).toBe('e');
    expect(state.locked.filter((x) => x !== null).length).toBe(3);
    // 9 distinct cells (diagonal once) minus 3 greens flash
    expect(flashes.size).toBe(6);
    expect(flashes.get(cellOf(0, 0))).toMatchObject({ letter: 'c' });
  });

  it('judges locked cells too: flash and ring entry, letter and lock kept', () => {
    const s = newGame(FULL);
    const locked = [...s.locked];
    locked[cellOf(0, 4)] = 'e';
    const { state, flashes } = applyGuess({ ...s, locked }, 'zzzzz');
    expect(state.locked[cellOf(0, 4)]).toBe('e');
    expect(flashes.get(cellOf(0, 4))).toMatchObject({ letter: 'z', status: 'black' });
    expect(state.rings[cellOf(0, 4)]).toMatchObject([{ letter: 'z', status: 'black', round: 0 }]);
  });

  it('gives a locked cell no flash or ring entry when the guess repeats its letter', () => {
    const s = newGame(FULL);
    const locked = [...s.locked];
    locked[cellOf(0, 4)] = 'e';
    const { state, flashes } = applyGuess({ ...s, locked }, 'zzzze');
    expect(state.locked[cellOf(0, 4)]).toBe('e');
    expect(flashes.has(cellOf(0, 4))).toBe(false);
    expect(state.rings[cellOf(0, 4)]).toEqual([]);
  });

  it('applies the guess only to the unsolved word of the slot', () => {
    const s = withLocked(FULL, [2], { slot: 2 }); // row 3 solved, slot 3 active
    const { flashes } = applyGuess(s, 'zzzzz');
    // the whole of column 3, its locked crossing cell (2,2) included, and nothing of row 3
    expect([...flashes.keys()].sort((a, b) => a - b)).toEqual(geometry('full').lines[7].cells);
  });

  it('carries a lock over to the crossing word', () => {
    const { state } = applyGuess(newGame(SMALL), 'carte'); // row 1 solved, locks (1,3) = r
    const radar = geometry('small').lines[4].cells;
    expect(state.locked[radar[0]]).toBe('r');
  });

  it('completes a word through crossing locks', () => {
    // full: column 5 (line 9) locked except (2,5); slot 2 (row 2 = babac) active
    const g = geometry('full');
    const s0 = newGame(FULL);
    const locked = [...s0.locked];
    for (const cell of g.lines[9].cells) if (cell !== cellOf(1, 4)) locked[cell] = 'x';
    const { state } = applyGuess({ ...s0, locked, slot: 1 }, 'babac');
    expect(state.solved[1]).toBe(true); // row 2
    expect(state.solved[9]).toBe(true); // column 5, via the lock at (2,5)
  });

  it.each([
    ['plain miss', 10, 'zzzzz', 9],
    ['two words completed', 3, 'carte', 4],
    ['no upper limit', 10, 'carte', 11],
  ])('lives: %s', (_, lives, guess, expected) => {
    // Small board, slot 1: column 1 (cabat) is locked except (2,1) = a.
    // "carte" solves row 1 and puts a at (2,1), which completes column 1 too.
    const g = geometry('small');
    const s0 = newGame(SMALL);
    const locked = [...s0.locked];
    for (const cell of g.lines[3].cells) if (cell !== cellOf(1, 0)) locked[cell] = 'x';
    expect(applyGuess({ ...s0, locked, lives }, guess).state.lives).toBe(expected);
  });

  it('lives: last life saved by completing a word', () => {
    const { state } = applyGuess({ ...newGame(SMALL), lives: 1 }, 'carte');
    expect(state.lives).toBe(1);
    expect(state.outcome).toBe('playing');
  });

  it('tags ring marks with their guess number', () => {
    // cell (1,2) on the small board (answer a) is only reached by slot 1 guesses
    let s = applyGuess(newGame(SMALL), 'zbzzz').state;
    s = applyGuess(s, 'zzzzz').state;
    s = applyGuess(s, 'zzzzz').state;
    s = applyGuess(s, 'zezzz').state;
    expect(s.rings[cellOf(0, 1)]).toMatchObject([
      { letter: 'b', status: 'white', round: 0 },
      { letter: 'e', status: 'yellow', round: 3 },
    ]);
    // cell (2,3) belongs to column 3 only: first reached by guess 2
    expect(s.rings[cellOf(1, 2)].map((m) => m.round)).toEqual([1]);
  });

  it('keeps only marks from the last 12 guesses', () => {
    let s: GameState = { ...newGame(SMALL), lives: 100 };
    const letters = 'ebcdfghijklmn'; // 13 rounds of 3 guesses
    for (const l of letters) {
      s = applyGuess(s, `z${l}zzz`).state; // slot 1: rounds 0, 3, 6, …, 36
      s = applyGuess(s, 'zzzzz').state; // slot 2
      s = applyGuess(s, 'zzzzz').state; // slot 3
    }
    // 39 guesses: rounds 27..38 remain
    const ring = s.rings[cellOf(0, 1)];
    expect(ring.map((m) => m.round)).toEqual([27, 30, 33, 36]);
    expect(ring.map((m) => m.letter).join('')).toBe('klmn');
  });

  it('keeps filling the ring of a locked cell, dropping old marks like any other', () => {
    let s: GameState = { ...replay(SMALL, ['zzztz']), lives: 100 }; // locks (0,3) = t in row 0 (carte)
    const cell = cellOf(0, 3);
    expect(s.locked[cell]).toBe('t');
    for (let i = 0; i < 15; i++) s = applyGuess(s, 'zzzzz').state;
    // row 0 is reached by slot 0 guesses: rounds 3, 6, …, 15; rounds 4..15 remain
    expect(s.rings[cell].map((m) => m.round)).toEqual([6, 9, 12, 15]);
    expect(s.locked[cell]).toBe('t');
  });

  it('caps flash arrow counts by the guess', () => {
    // cell (1,5) 1-based: row abace (a twice), column ecart (a once)
    expect(applyGuess(newGame(FULL), 'zzzza').flashes.get(cellOf(0, 4))).toMatchObject({ rowCount: 1, colCount: 1 });
    expect(applyGuess(newGame(FULL), 'zazza').flashes.get(cellOf(0, 4))).toMatchObject({ rowCount: 2, colCount: 1 });
  });

  it('flashes only non-green cells', () => {
    const { flashes } = applyGuess(newGame(SMALL), 'carte');
    expect([...flashes.values()].every((f) => f.status !== 'green')).toBe(true);
  });
});

describe('turns, outcome and replay (task 2.6)', () => {
  it('rotates through the small slots 1 → 2 → 3 → 1', () => {
    let s = newGame(SMALL);
    const seen = [s.slot];
    for (let i = 0; i < 3; i++) seen.push((s = applyGuess(s, 'zzzzz').state).slot);
    expect(seen).toEqual([0, 1, 2, 0]);
  });

  it('skips a slot whose two words are complete', () => {
    const s = withLocked(SMALL, [1, 4]); // slot 2 = row 3 + column 3
    expect(applyGuess(s, 'zzzzz').state.slot).toBe(2);
  });

  it('wins when the last words are completed', () => {
    let s = newGame(SMALL);
    for (const w of ['carte', 'budai', 'tarot', 'cabat', 'radar', 'edict']) s = applyGuess(s, w).state;
    expect(s.outcome).toBe('won');
    expect(s.lives).toBe(10);
    expect(s.solved.every(Boolean)).toBe(true);
  });

  it('loses at 0 lives when words remain', () => {
    const s = applyGuess({ ...newGame(FULL), lives: 1 }, 'zzzzz').state;
    expect(s.lives).toBe(0);
    expect(s.outcome).toBe('lost');
  });

  it('accepts no guess after the game ends', () => {
    const lost = applyGuess({ ...newGame(FULL), lives: 1 }, 'zzzzz').state;
    expect(() => applyGuess(lost, 'carte')).toThrow(/over/);
  });

  it('replay equals applying the guesses one by one, rings included', () => {
    const words = ['carte', 'zzzzz', 'aeiou', 'budai', 'radar'];
    let s = newGame(SMALL);
    for (const w of words) s = applyGuess(s, w).state;
    expect(replay(SMALL, words)).toEqual(s);
  });

  it('replay ignores guesses after the end of the game', () => {
    const words = ['carte', 'budai', 'tarot', 'cabat', 'radar', 'edict', 'zzzzz'];
    expect(replay(SMALL, words).guesses.length).toBe(6);
  });
});
