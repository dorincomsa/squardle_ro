/**
 * Search indexes over the word list (words are referenced by index).
 * - Small boards cross only on letters 1, 3, 5: a joint "signature" map plus pair masks.
 * - Full boards need prefix checks on every column: a trie with 26-bit child masks.
 */
export interface WordIndex {
  readonly words: readonly string[];
  readonly idOf: ReadonlyMap<string, number>;
  /** Signature (letters 1,3,5 as l1*676 + l3*26 + l5) → word ids. */
  readonly bySig: ReadonlyMap<number, readonly number[]>;
  /** (x*26 + y) → mask of z such that signature (x, y, z) exists. */
  readonly pairMask: Int32Array;
  /** First letter → word ids. */
  readonly byFirst: readonly (readonly number[])[];
  /** Trie: child[node*26 + letter] (0 = none), mask[node] = letters with a child, leaf[node] = word id or -1. */
  readonly child: Int32Array;
  readonly mask: Int32Array;
  readonly leaf: Int32Array;
  readonly nodes: number;
}

export const letterCode = (word: string, k: number): number => word.charCodeAt(k) - 97;
export const sig = (a: number, b: number, c: number): number => a * 676 + b * 26 + c;
export const sigOf = (w: string): number => sig(letterCode(w, 0), letterCode(w, 2), letterCode(w, 4));

export function buildIndex(words: readonly string[]): WordIndex {
  const bySig = new Map<number, number[]>();
  const pairMask = new Int32Array(676);
  const byFirst = Array.from({ length: 26 }, () => [] as number[]);
  const maxNodes = words.length * 5 + 1;
  const child = new Int32Array(maxNodes * 26);
  const mask = new Int32Array(maxNodes);
  const leaf = new Int32Array(maxNodes).fill(-1);
  let nodes = 1; // node 0 is the root

  words.forEach((w, id) => {
    const s = sigOf(w);
    let group = bySig.get(s);
    if (!group) bySig.set(s, (group = []));
    group.push(id);
    pairMask[Math.floor(s / 26)] |= 1 << s % 26;
    byFirst[letterCode(w, 0)].push(id);

    let node = 0;
    for (let k = 0; k < 5; k++) {
      const l = letterCode(w, k);
      if (!child[node * 26 + l]) {
        child[node * 26 + l] = nodes++;
        mask[node] |= 1 << l;
      }
      node = child[node * 26 + l];
    }
    leaf[node] = id;
  });

  const idOf = new Map(words.map((w, i) => [w, i] as const));
  return { words, idOf, bySig, pairMask, byFirst, child, mask, leaf, nodes };
}

/** Ban mask (banned[id] = 1) for the given words; unknown words are ignored. */
export function banWords(ix: WordIndex, words: Iterable<string>): Uint8Array {
  const banned = new Uint8Array(ix.words.length);
  for (const w of words) {
    const id = ix.idOf.get(w);
    if (id !== undefined) banned[id] = 1;
  }
  return banned;
}

/** Follows a word prefix down the trie; returns the node or 0 if absent (root only for ""). */
export function walk(ix: WordIndex, prefix: string): number {
  let node = 0;
  for (let k = 0; k < prefix.length; k++) {
    node = ix.child[node * 26 + letterCode(prefix, k)];
    if (!node) return 0;
  }
  return node;
}
