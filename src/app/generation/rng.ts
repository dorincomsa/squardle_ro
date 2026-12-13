/** Deterministic randomness: every device must make the same choices for the same seed. */

/** Uniform number in [0, 1). */
export type Rng = () => number;

/** 32-bit FNV-1a hash of a string. */
export function fnv1a(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed: number): Rng {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Rng seeded from a string key, e.g. "daily/1/42/0". */
export const seeded = (key: string): Rng => mulberry32(fnv1a(key));

/** Fisher–Yates shuffle into a new array. */
export function shuffle<T>(items: readonly T[], rnd: Rng): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Set bits of a mask (0..25 → letter codes), in random order. */
export function shuffledBits(mask: number, rnd: Rng): number[] {
  const bits: number[] = [];
  for (let m = mask; m; m &= m - 1) bits.push(31 - Math.clz32(m & -m));
  return shuffle(bits, rnd);
}
