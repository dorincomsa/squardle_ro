import type { KeyValueStore } from '../application/ports';

/**
 * KeyValueStore over Web Storage. On the first exception (blocked, private mode, quota) it
 * switches to an in-memory map for the rest of the session, so the game stays playable.
 */
export class LocalStore implements KeyValueStore {
  private memory: Map<string, string> | null = null;

  constructor(private readonly storage: Storage | null = browserStorage()) {
    if (!storage) this.memory = new Map();
  }

  get(key: string): string | null {
    return this.attempt((s) => s.getItem(key), (m) => m.get(key) ?? null);
  }

  set(key: string, value: string): void {
    this.attempt((s) => s.setItem(key, value), (m) => void m.set(key, value));
  }

  remove(key: string): void {
    this.attempt((s) => s.removeItem(key), (m) => void m.delete(key));
  }

  keys(): string[] {
    return this.attempt(
      (s) => Array.from({ length: s.length }, (_, i) => s.key(i)).filter((k): k is string => k !== null),
      (m) => [...m.keys()],
    );
  }

  /** True once storage failed and data lives only in memory. */
  get inMemory(): boolean {
    return this.memory !== null;
  }

  private attempt<T>(onStorage: (s: Storage) => T, onMemory: (m: Map<string, string>) => T): T {
    if (!this.memory) {
      try {
        return onStorage(this.storage!);
      } catch {
        this.memory = new Map();
      }
    }
    return onMemory(this.memory);
  }
}

function browserStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null; // accessing localStorage itself can throw (e.g. blocked cookies)
  }
}
