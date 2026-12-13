import type { Clock, SeedSource, WordSource } from '../application/ports';

/** Loads the word lists shipped in /public. Rejects on network or HTTP errors. */
export function fetchWords(
  urls = { answers: 'answers_five.txt', dictionary: 'all_words_five.txt' },
  fetchFn: typeof fetch = (...a) => fetch(...a),
): WordSource {
  const get = async (url: string) => {
    const res = await fetchFn(url);
    if (!res.ok) throw new Error(`word list: HTTP ${res.status}`);
    return res.text();
  };
  return {
    async load() {
      const [answers, dictionary] = await Promise.all([get(urls.answers), get(urls.dictionary)]);
      return { answers, dictionary };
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
