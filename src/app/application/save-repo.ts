import type { Puzzle } from '../domain/puzzle';
import { GEN_VERSION } from '../generation/config';
import type { BoardCache } from '../generation/schedule';
import type { KeyValueStore } from './ports';

type Scheduled = 'daily' | 'weekly';

export interface FreeSave {
  readonly puzzle: Puzzle;
  readonly guesses: readonly string[];
}

/**
 * Storage layout (design Decision 4):
 *   <prefix>:v1:<gen>:<listHash>:<mode>:<periodId>  → string[] guesses (Daily/Weekly)
 *   <prefix>:v1:free                                → FreeSave
 *   <prefix>:cache:<gen>:<listHash>:<mode>/<n>      → Puzzle (built boards)
 * Unreadable or malformed entries are treated as absent.
 */
export class SaveRepo {
  readonly boardCache: BoardCache;
  private readonly cachePrefix: string;

  constructor(
    private readonly store: KeyValueStore,
    private readonly prefix: string,
    private readonly listHash: string,
  ) {
    this.cachePrefix = `${prefix}:cache:${GEN_VERSION}:${listHash}:`;
    this.boardCache = {
      get: (k) => this.read(this.cachePrefix + k, isPuzzle),
      set: (k, p) => this.write(this.cachePrefix + k, p),
    };
  }

  key(mode: Scheduled, periodId: string): string {
    return `${this.prefix}:v1:${GEN_VERSION}:${this.listHash}:${mode}:${periodId}`;
  }

  loadGuesses(key: string): string[] {
    return this.read(key, isStringArray) ?? [];
  }

  saveGuesses(key: string, guesses: readonly string[]): void {
    this.write(key, guesses);
  }

  loadFree(): FreeSave | null {
    return this.read(`${this.prefix}:v1:free`, isFreeSave) ?? null;
  }

  saveFree(save: FreeSave): void {
    this.write(`${this.prefix}:v1:free`, save);
  }

  /** Removes saved games of this mode other than `keepKey` (older periods, versions or lists). */
  cleanup(mode: Scheduled, keepKey: string): void {
    const mine = (k: string) => k.startsWith(`${this.prefix}:v1:`) && k.split(':')[4] === mode;
    this.removeWhere((k) => mine(k) && k !== keepKey);
  }

  /** Removes cached boards of this mode before `minPeriod`, and every cache from other versions/lists. */
  pruneCache(mode: Scheduled, minPeriod: number): void {
    this.removeWhere((k) => {
      if (!k.startsWith(`${this.prefix}:cache:`)) return false;
      if (!k.startsWith(this.cachePrefix)) return true;
      const [kMode, n] = k.slice(this.cachePrefix.length).split('/');
      return kMode === mode && Number(n) < minPeriod;
    });
  }

  private removeWhere(test: (key: string) => boolean): void {
    try {
      this.store.keys().filter(test).forEach((k) => this.store.remove(k));
    } catch {
      // storage unavailable: nothing to clean
    }
  }

  private read<T>(key: string, valid: (v: unknown) => v is T): T | undefined {
    try {
      const raw = this.store.get(key);
      const value: unknown = raw === null ? undefined : JSON.parse(raw);
      return valid(value) ? value : undefined;
    } catch {
      return undefined;
    }
  }

  private write(key: string, value: unknown): void {
    try {
      this.store.set(key, JSON.stringify(value));
    } catch {
      // storage full or unavailable: play on without persistence
    }
  }
}

const isStringArray = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');

const isPuzzle = (v: unknown): v is Puzzle => {
  const p = v as Puzzle | null;
  return !!p && (p.layout === 'small' || p.layout === 'full') && isStringArray(p.rows) && isStringArray(p.cols);
};

const isFreeSave = (v: unknown): v is FreeSave => {
  const s = v as FreeSave | null;
  return !!s && isPuzzle(s.puzzle) && isStringArray(s.guesses);
};
