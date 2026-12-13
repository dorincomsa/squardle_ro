import { type Puzzle, transpose } from '../domain/puzzle';
import { shuffle, shuffledBits } from './rng';
import type { GenerateOptions } from './small-board';
import { letterCode as L, type WordIndex } from './word-index';

/**
 * Full (Weekly) board: fill rows top→bottom by walking the trie, keeping one trie pointer per
 * column. Letter k of a row must be a child of both the row's node and column k's node, so when
 * row 5 is done every column is a word. With an anchor, it is tried as each row in seeded order;
 * the result is transposed half the time so the anchor can also land in a column.
 * The budget counts completed rows per attempt. Search time is heavy-tailed, so there are always
 * 5 attempts (5 anchor rows, or 5 restarts without an anchor): one 3,000-row attempt fails ~9% of
 * the time, five fail ~6 in a million. Returns null when every attempt runs out.
 */
export function generateFull(ix: WordIndex, o: GenerateOptions): Puzzle | null {
  const placements = o.anchor === undefined ? [-1, -1, -1, -1, -1] : shuffle([0, 1, 2, 3, 4], o.rnd);
  for (const anchorRow of placements) {
    const p = search(ix, o, anchorRow);
    if (p) return o.rnd() < 0.5 ? p : transpose(p);
  }
  return null;
}

function search(ix: WordIndex, o: GenerateOptions, anchorRow: number): Puzzle | null {
  const usable = (id: number) => !o.banned[id] && (!o.allow || o.allow[id] === 1);
  const anchor = anchorRow >= 0 ? ix.words[o.anchor!] : '';
  const col = new Int32Array(30); // col[r*5 + k] = trie node of column k after r rows
  const rows: number[] = [];
  let completed = 0;
  let result: Puzzle | null = null;

  const fill = (r: number, k: number, node: number): boolean => {
    if (k === 5) {
      if (completed++ >= o.budget) return true; // stop: out of budget
      const id = ix.leaf[node];
      if ((r !== anchorRow && !usable(id)) || rows.slice(0, r).includes(id)) return false;
      rows[r] = id;
      if (r < 4) return fill(r + 1, 0, 0);
      const cols = [0, 1, 2, 3, 4].map((j) => ix.leaf[col[25 + j]]);
      const all = [...rows, ...cols];
      if (cols.some((id) => !usable(id)) || new Set(all).size !== 10) return false;
      result = { layout: 'full', rows: rows.map((i) => ix.words[i]), cols: cols.map((i) => ix.words[i]) };
      return true;
    }
    let m = ix.mask[node] & ix.mask[col[r * 5 + k]];
    if (r === anchorRow) m &= 1 << L(anchor, k);
    for (const l of shuffledBits(m, o.rnd)) {
      col[(r + 1) * 5 + k] = ix.child[col[r * 5 + k] * 26 + l];
      if (fill(r, k + 1, ix.child[node * 26 + l])) return true;
    }
    return false;
  };

  fill(0, 0, 0);
  return result;
}
