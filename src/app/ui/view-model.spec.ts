import { FULL, SMALL } from '../../testing/fixtures';
import { applyGuess, type GameState, newGame, replay, type RingMark } from '../domain/game';
import { cellOf } from '../domain/layout';
import { answerAt } from '../domain/puzzle';
import type { Cell, Status } from '../domain/rules';
import { toBoardView } from './view-model';

// SMALL: rows carte / budai / tarot (grid rows 0, 2, 4), cols cabat / radar / edict (grid cols 0, 2, 4)
const none = new Map();

describe('toBoardView', () => {
  it('shows the draft in the active row and column', () => {
    const v = toBoardView(newGame(SMALL), 'car', none).cells;
    expect([0, 1, 2].map((k) => v[cellOf(0, k)].letter)).toEqual(['c', 'a', 'r']); // row 0
    expect([0, 1, 2].map((k) => v[cellOf(k, 0)].letter)).toEqual(['c', 'a', 'r']); // column 0
    expect(v[cellOf(0, 3)]).toMatchObject({ letter: null, active: true });
  });

  it('writes the draft over locked cells, keeping them green', () => {
    // "zazzz" locks (0,1) = "a" in row 0; nothing is solved, slot 0 is active again after 3 guesses
    const s = replay(SMALL, ['zazzz', 'zzzzz', 'zzzzz']);
    expect(s.locked[cellOf(0, 1)]).toBe('a');
    expect(toBoardView(s, 'co', none).cells[cellOf(0, 1)]).toMatchObject({ letter: 'o', status: 'green', found: false });
    expect(toBoardView(s, 'c', none).cells[cellOf(0, 1)]).toMatchObject({ letter: 'a', status: 'green', found: true });
    expect(toBoardView(s, '', none).cells[cellOf(0, 1)]).toMatchObject({ letter: 'a', status: 'green', found: true });
  });

  it('flashes a guess over a locked cell, then shows it green again with the new ring entry', () => {
    const s0 = replay(SMALL, ['zazzz', 'zzzzz', 'zzzzz']); // locks (0,1) = a; slot 0 active again
    const { state, flashes } = applyGuess(s0, 'zzzzz');
    expect(toBoardView(state, '', flashes).cells[cellOf(0, 1)]).toMatchObject({ letter: 'z', status: 'black' });
    const after = toBoardView(state, '', none).cells[cellOf(0, 1)];
    expect(after).toMatchObject({ letter: 'a', status: 'green' });
    expect(after.ring.at(-1)).toMatchObject({ letter: 'z', status: 'black', box: 3 });
  });

  it('does not write the draft over a solved word of the slot', () => {
    const solvedCol = { ...applyGuess(newGame(SMALL), 'cabat').state, slot: 0 }; // column 0 solved, row 0 not
    const v = toBoardView(solvedCol, 'zyx', none).cells;
    expect(v[cellOf(0, 0)]).toMatchObject({ letter: 'z', status: 'green' }); // diagonal: still in row 0
    expect(v[cellOf(0, 1)]).toMatchObject({ letter: 'y', status: 'green' }); // locked in row 0
    expect(v[cellOf(0, 2)]).toMatchObject({ letter: 'x', status: null });
    expect(v[cellOf(1, 0)]).toMatchObject({ letter: 'a', status: 'green', active: true }); // solved column keeps its letters
    expect(v[cellOf(2, 0)]).toMatchObject({ letter: 'b', status: 'green', active: true });
  });

  it('shows no centre letter outside the active slot', () => {
    const v = toBoardView(newGame(FULL), 'abc', none).cells;
    expect(v[cellOf(2, 3)]).toMatchObject({ letter: null, active: false, status: null });
  });

  it('flashes the status with its arrows', () => {
    const { state, flashes } = applyGuess(newGame(SMALL), 'cabat');
    const v = toBoardView(state, '', flashes).cells;
    expect(v[cellOf(0, 2)]).toMatchObject({ letter: 'b', status: 'white', arrowsH: 0, arrowsV: 0 });
    expect(v[cellOf(0, 3)]).toMatchObject({ letter: 'a', status: 'yellow', arrowsH: 1, arrowsV: 0 });
    expect(v[cellOf(0, 4)]).toMatchObject({ letter: 't', status: 'orange', arrowsH: 1, arrowsV: 1 });

    const after = toBoardView(state, '', none).cells[cellOf(0, 3)];
    expect(after).toMatchObject({ letter: null, status: null, arrowsH: 0, ring: [{ letter: 'a', status: 'yellow', box: 0, arrowsH: 1, arrowsV: 0, highlight: false }] });
  });

  it('highlights the ring entries of the picked letter only', () => {
    const s = replay(SMALL, ['zezzz', 'zzzzz', 'zzzzz', 'zyzzz']); // cell (0,1): e, then y
    const ring = (h: string | null) => toBoardView(s, '', none, h).cells[cellOf(0, 1)].ring.map((e) => `${e.letter}:${e.highlight}`);
    expect(ring('e')).toEqual(['e:true', 'y:false']);
    expect(ring(null)).toEqual(['e:false', 'y:false']);
    const anyZ = toBoardView(s, '', none, 'z').cells.flatMap((c) => c.ring).filter((e) => e.letter === 'z');
    expect(anyZ.length).toBeGreaterThan(0);
    expect(anyZ.every((e) => e.highlight)).toBe(true);
  });

  it('puts each ring letter in the box of its guess number', () => {
    // cell (1,2) belongs to column 2 only, so the 1st guess (slot 0) never reaches it
    const s = replay(SMALL, ['zzzzz', 'zzzzz']);
    expect(toBoardView(s, '', none).cells[cellOf(1, 2)].ring).toEqual([{ letter: 'z', status: 'black', box: 1, arrowsH: 0, arrowsV: 0, highlight: false }]);
  });

  it('wraps ring boxes after 12 guesses and drops older letters', () => {
    let s = { ...newGame(SMALL), lives: 100 };
    for (let i = 0; i < 14; i++) s = applyGuess(s, 'zzzzz').state;
    // cell (1,2) is reached by slot 1 guesses: rounds 1, 4, 7, 10, 13 → round 1 is too old
    const boxes = toBoardView(s, '', none).cells[cellOf(1, 2)].ring.map((e) => e.box);
    expect(boxes).toEqual([4, 7, 10, 1]);
  });

  it('keeps green cells and the ring of a cell that turned green', () => {
    const state = replay(SMALL, ['cabat', 'budai', 'tarot', 'carte']);
    const ring = state.rings[cellOf(0, 3)];
    expect(ring.length).toBeGreaterThan(0);
    const v = toBoardView(state, '', none).cells;
    expect(v[cellOf(0, 3)]).toMatchObject({ letter: 't', status: 'green' });
    expect(v[cellOf(0, 3)].ring).toEqual(ring.map((m) => ({
      letter: m.letter, status: m.status, box: m.round % 12, arrowsH: m.rowCount, arrowsV: m.colCount, highlight: false,
    })));
  });

  it('gives the grid row and column of the active slot for the arrows', () => {
    expect(toBoardView(newGame(FULL), '', none)).toMatchObject({ activeRow: 0, activeCol: 0 });
    expect(toBoardView({ ...newGame(FULL), slot: 3 }, '', none)).toMatchObject({ activeRow: 3, activeCol: 3 });
    // small boards use grid lines 0, 2, 4
    expect(toBoardView({ ...newGame(SMALL), slot: 1 }, '', none)).toMatchObject({ activeRow: 2, activeCol: 2 });
    expect(toBoardView({ ...newGame(SMALL), outcome: 'lost' }, '', none)).toMatchObject({ activeRow: null, activeCol: null });
    // a solved word of the slot gets no arrow: column 0 (cabat) solved, row 0 not
    const solvedCol = { ...applyGuess(newGame(SMALL), 'cabat').state, slot: 0 };
    expect(toBoardView(solvedCol, '', none)).toMatchObject({ activeRow: 0, activeCol: null });
  });

  it('marks the four blanks of the small layout', () => {
    const v = toBoardView(newGame(SMALL), '', none);
    expect(v.cells.filter((c) => c.blank).map((c) => c.cell)).toEqual([6, 8, 16, 18]);
  });

  describe('keyColors (active slot 0 = row 0 + column 0)', () => {
    const mark = (letter: string, status: Status) => ({ letter, status, rowCount: 0, colCount: 0, round: 0 });
    /** SMALL with hand-placed ring entries: [cell, letter, status]. */
    function withRings(entries: [Cell, string, Status][], slot = 0): GameState {
      const rings = Array.from({ length: 25 }, () => [] as RingMark[]);
      for (const [cell, letter, status] of entries) rings[cell].push(mark(letter, status));
      return { ...newGame(SMALL), rings, slot };
    }
    const keys = (s: GameState) => Object.fromEntries(toBoardView(s, '', none).keyColors);

    it('yellow from a cell of the active row, red from a cell of the active column', () => {
      expect(keys(withRings([[cellOf(0, 3), 'e', 'yellow'], [cellOf(3, 0), 'd', 'red']]))).toEqual({ e: 'yellow', d: 'red' });
    });

    it('orange when the row and the column each prove it', () => {
      expect(keys(withRings([[cellOf(0, 3), 'e', 'yellow'], [cellOf(3, 0), 'e', 'red']]))).toEqual({ e: 'orange' });
    });

    it('an orange ring entry in the active row counts for the row only (its column is another word)', () => {
      expect(keys(withRings([[cellOf(0, 4), 't', 'orange']]))).toEqual({ t: 'yellow' });
    });

    it('white when both are ruled out; neutral when only one is', () => {
      expect(keys(withRings([[cellOf(0, 1), 'o', 'red'], [cellOf(1, 0), 'o', 'yellow']]))).toEqual({ o: 'white' });
      expect(keys(withRings([[cellOf(0, 1), 'o', 'white']]))).toEqual({});
    });

    it('black comes from any ring; other colours follow the active slot', () => {
      const s = withRings([[cellOf(0, 3), 'e', 'yellow'], [cellOf(4, 4), 'z', 'black']]);
      expect(keys(s)).toEqual({ e: 'yellow', z: 'black' });
      expect(keys({ ...s, slot: 1 })).toEqual({ z: 'black' });
    });

    it('works from real guesses', () => {
      // "cabat" in slot 0: (0,3) a yellow, (0,4) t orange (row 0 = carte); column 0 is solved
      const s = { ...applyGuess(newGame(SMALL), 'cabat').state, slot: 0 };
      expect(keys(s)).toEqual({ a: 'yellow', t: 'yellow' });
    });
  });

  describe('notes', () => {
    const notes = new Map([
      [cellOf(0, 1), { letter: 'a', kind: 'known' as const }],
      [cellOf(0, 2), { letter: 'r', kind: 'guess' as const }],
      [cellOf(2, 1), { letter: 'u', kind: 'guess' as const }],
    ]);

    it('shows a note on an empty cell as its letter on a circle', () => {
      const v = toBoardView(newGame(SMALL), '', none, null, notes).cells;
      expect(v[cellOf(0, 1)]).toMatchObject({ letter: 'a', note: 'known', status: null });
      expect(v[cellOf(2, 1)]).toMatchObject({ letter: 'u', note: 'guess' });
      expect(v[cellOf(0, 3)]).toMatchObject({ letter: null, note: null });
    });

    it('lets the draft hide a note of either kind', () => {
      const v = toBoardView(newGame(SMALL), 'zyx', none, null, notes).cells;
      expect(v[cellOf(0, 1)]).toMatchObject({ letter: 'y', note: null });
      expect(v[cellOf(0, 2)]).toMatchObject({ letter: 'x', note: null });
    });

    it('shows the note target over the draft, framed in its mode', () => {
      const noting = { cell: cellOf(0, 2), kind: 'guess' as const };
      const v = toBoardView(newGame(SMALL), 'zyx', none, null, notes, noting).cells;
      expect(v[cellOf(0, 2)]).toMatchObject({ letter: 'r', note: 'guess', noting: 'guess' });
      expect(v[cellOf(0, 1)].noting).toBeNull();
    });

    it('hides notes on locked cells and during the flash', () => {
      const s = replay(SMALL, ['zazzz', 'zzzzz', 'zzzzz']); // locks (0,1) = a
      expect(toBoardView(s, '', none, null, notes).cells[cellOf(0, 1)]).toMatchObject({ letter: 'a', note: null, found: true });
      const { state, flashes } = applyGuess(newGame(SMALL), 'zzzzz');
      expect(toBoardView(state, '', flashes, null, notes).cells[cellOf(0, 2)]).toMatchObject({ letter: 'z', note: null });
    });
  });

  it('reveals every answer after a loss, even under the last flash', () => {
    const { state, flashes } = applyGuess(replay(FULL, Array(9).fill('zzzzz')), 'zzzzz');
    expect(state.outcome).toBe('lost');
    expect(flashes.size).toBeGreaterThan(0);
    const v = toBoardView(state, 'ab', flashes).cells;
    for (const c of v) expect(c.letter).toBe(answerAt(FULL, c.cell));
    expect(v.every((c) => c.revealed && !c.active)).toBe(true);
  });
});
