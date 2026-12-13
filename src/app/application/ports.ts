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

export interface WordSource {
  /** Raw word-list text (one word per line). */
  load(): Promise<string>;
}

export interface SeedSource {
  /** A fresh random 32-bit seed. */
  next(): number;
}
