import type { Clock, SeedSource, WordSource } from '../application/ports';

/** Loads the word list shipped in /public. Rejects on network or HTTP errors. */
export function fetchWords(url = 'all_words_five.txt', fetchFn: typeof fetch = (...a) => fetch(...a)): WordSource {
  return {
    async load() {
      const res = await fetchFn(url);
      if (!res.ok) throw new Error(`word list: HTTP ${res.status}`);
      return res.text();
    },
  };
}

export const systemClock: Clock = { now: () => new Date() };

/** Random 32-bit seeds from the platform CSPRNG (Math.random fallback). */
export const cryptoSeed: SeedSource = {
  next() {
    const c = globalThis.crypto;
    if (c?.getRandomValues) return c.getRandomValues(new Uint32Array(1))[0];
    return Math.floor(Math.random() * 2 ** 32);
  },
};
