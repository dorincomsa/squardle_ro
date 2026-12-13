import { fnv1a, mulberry32, seeded, shuffle, shuffledBits } from './rng';

describe('rng', () => {
  it('hashes with FNV-1a', () => {
    expect(fnv1a('')).toBe(2166136261);
    expect(fnv1a('a')).toBe(0xe40c292c);
  });

  it('gives the same sequence for the same seed, different for another', () => {
    const take = (seed: number) => Array.from({ length: 5 }, mulberry32(seed));
    expect(take(42)).toEqual(take(42));
    expect(take(42)).not.toEqual(take(43));
    expect(take(7).every((x) => x >= 0 && x < 1)).toBe(true);
  });

  it('shuffles deterministically into a permutation', () => {
    const items = [...Array(50).keys()];
    const a = shuffle(items, seeded('k'));
    expect(shuffle(items, seeded('k'))).toEqual(a);
    expect([...a].sort((x, y) => x - y)).toEqual(items);
    expect(a).not.toEqual(items);
    expect(items[0]).toBe(0); // input untouched
  });

  it('lists the set bits of a mask in seeded order', () => {
    const mask = (1 << 0) | (1 << 5) | (1 << 25);
    const bits = shuffledBits(mask, seeded('b'));
    expect([...bits].sort((x, y) => x - y)).toEqual([0, 5, 25]);
    expect(shuffledBits(mask, seeded('b'))).toEqual(bits);
  });
});
