/** I/O boundaries. Infrastructure implements these; tests pass in-memory fakes. */

export interface KeyValueStore {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
  keys(): string[];
}

export interface Clock {
  now(): Date;
}

/** Raw word-list texts, one word per line. */
export interface WordLists {
  /** Common words that boards are built from; always accepted as guesses. */
  readonly answers: string;
  /** Every word accepted as a guess. */
  readonly dictionary: string;
}

export interface WordSource {
  load(): Promise<WordLists>;
}

export interface SeedSource {
  /** A fresh random 32-bit seed. */
  next(): number;
}
