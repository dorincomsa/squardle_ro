import { type Puzzle, transpose } from '../domain/puzzle';
import { type Rng, shuffle, shuffledBits } from './rng';
import { letterCode as L, sig, type WordIndex } from './word-index';

export interface GenerateOptions {
  /** Word id that must be an answer. */
  readonly anchor?: number;
  /** banned[id] = 1 → never used. */
  readonly banned: Uint8Array;
  /** If given, only ids with allow[id] = 1 are used. */
  readonly allow?: Uint8Array;
  readonly rnd: Rng;
  /** Max attempts before giving up (small: V2 tries; full: completed rows). */
  readonly budget: number;
}

/**
 * Small (Daily) board. Junction letters (letters 1, 3, 5 of each word):
 *   a . b . c     H1=(a,b,c) H2=(d,e,f) H3=(g,h,i)
 *   d . e . f     V1=(a,d,g) V2=(b,e,h) V3=(c,f,i)
 *   g . h . i
 * Pick H1, V1, V2; then f and i come from two mask ANDs; H2, H3, V3 from the signature map.
 * Returns null when the budget runs out.
 */
export function generateSmall(ix: WordIndex, o: GenerateOptions): Puzzle | null {
  const usable = (id: number) => !o.banned[id] && (!o.allow || o.allow[id] === 1);
  const firsts =
    o.anchor !== undefined ? [o.anchor] : shuffle(Array.from(ix.words, (_, id) => id), o.rnd);
  let tries = 0;

  for (const h1 of firsts) {
    if (o.anchor === undefined && !usable(h1)) continue;
    const w1 = ix.words[h1];
    const [a, b, c] = [L(w1, 0), L(w1, 2), L(w1, 4)];
    for (const v1 of shuffle(ix.byFirst[a], o.rnd)) {
      if (v1 === h1 || !usable(v1)) continue;
      const [d, g] = [L(ix.words[v1], 2), L(ix.words[v1], 4)];
      for (const v2 of shuffle(ix.byFirst[b], o.rnd)) {
        if (tries++ >= o.budget) return null;
        if (v2 === h1 || v2 === v1 || !usable(v2)) continue;
        const [e, h] = [L(ix.words[v2], 2), L(ix.words[v2], 4)];
        const gh = ix.pairMask[g * 26 + h];
        if (!gh) continue;
        for (const f of shuffledBits(ix.pairMask[d * 26 + e], o.rnd)) {
          for (const i of shuffledBits(gh & ix.pairMask[c * 26 + f], o.rnd)) {
            const used = [h1, v1, v2];
            const h2 = pick(ix, sig(d, e, f), used, usable, o.rnd);
            const h3 = h2 < 0 ? -1 : pick(ix, sig(g, h, i), [...used, h2], usable, o.rnd);
            const v3 = h3 < 0 ? -1 : pick(ix, sig(c, f, i), [...used, h2, h3], usable, o.rnd);
            if (v3 < 0) continue;
            const w = (id: number) => ix.words[id];
            const p: Puzzle = { layout: 'small', rows: [h1, h2, h3].map(w), cols: [v1, v2, v3].map(w) };
            return o.rnd() < 0.5 ? p : transpose(p);
          }
        }
      }
    }
  }
  return null;
}

/** Random usable word with the given signature, not in `used`; -1 if none. */
function pick(ix: WordIndex, s: number, used: number[], usable: (id: number) => boolean, rnd: Rng): number {
  const group = ix.bySig.get(s) ?? [];
  return shuffle(group, rnd).find((id) => usable(id) && !used.includes(id)) ?? -1;
}
