/** Input normalisation and word-list parsing. Words are lowercase a–z, no diacritics. */

const WORD5 = /^[a-z]{5}$/;

/**
 * Lowercases and strips diacritics (ă â î ș ş ț ţ → a a i s s t t); drops anything that is
 * not a–z afterwards.
 */
export function normalizeInput(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z]/g, '');
}

export function isWord5(text: string): boolean {
  return WORD5.test(text);
}

/** One word per line; keeps exact 5-letter a–z entries, deduped and sorted. */
export function parseWordList(text: string): string[] {
  const words = new Set<string>();
  for (const line of text.split(/\r?\n/)) {
    const word = line.trim();
    if (isWord5(word)) words.add(word);
  }
  return [...words].sort();
}
