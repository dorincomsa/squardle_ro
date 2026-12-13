import { allWords, type Puzzle } from '../domain/puzzle';
import { ANCHOR_CANDIDATES, DAILY, GEN_VERSION, type ScheduleConfig, WEEKLY } from './config';
import { generateFull } from './full-board';
import { fnv1a, seeded, shuffle } from './rng';
import { generateSmall, type GenerateOptions } from './small-board';
import type { WordIndex } from './word-index';

type Scheduled = 'daily' | 'weekly';

/** Optional persistent cache of built boards (keys are unique per mode and period). */
export interface BoardCache {
  get(key: string): Puzzle | undefined;
  set(key: string, puzzle: Puzzle): void;
}

const MODES: Record<Scheduled, { cfg: ScheduleConfig; gen: typeof generateSmall }> = {
  daily: { cfg: DAILY, gen: generateSmall },
  weekly: { cfg: WEEKLY, gen: generateFull },
};

/**
 * Deterministic Daily/Weekly boards (design Decision 8): each period is anchored on its deck word,
 * avoids words used within the window inside its block, and Daily avoids its week's Weekly words.
 * A period is built by replaying its block from the start, so cost is bounded by one block.
 */
export class Scheduler {
  /** Counters for tests and diagnostics. */
  readonly stats = { generated: 0, anchorSkips: 0, unanchored: 0, unbanned: 0 };
  private readonly memo = new Map<string, Puzzle>();
  private readonly decks = new Map<Scheduled, number[]>();

  constructor(
    private readonly ix: WordIndex,
    private readonly cache?: BoardCache,
  ) {}

  daily(n: number): Puzzle {
    return this.period('daily', n);
  }

  weekly(w: number): Puzzle {
    return this.period('weekly', w);
  }

  /** Deck word that period n is anchored on (when usable). */
  deckWord(mode: Scheduled, n: number): string {
    const deck = this.deck(mode);
    return this.ix.words[deck[mod(n, deck.length)]];
  }

  private period(mode: Scheduled, n: number): Puzzle {
    const { block } = MODES[mode].cfg;
    const start = Math.floor(n / block) * block;
    let board: Puzzle | undefined;
    for (let q = start; q <= n; q++) board = this.lookup(mode, q) ?? this.build(mode, q, start);
    return board!;
  }

  private lookup(mode: Scheduled, q: number): Puzzle | undefined {
    const key = `${mode}/${q}`;
    const hit = this.memo.get(key) ?? this.cache?.get(key);
    if (hit) this.memo.set(key, hit);
    return hit;
  }

  /** Builds period q; every earlier period of its block is already memoised. */
  private build(mode: Scheduled, q: number, start: number): Puzzle {
    const { cfg, gen } = MODES[mode];
    const banned = new Uint8Array(this.ix.words.length);
    const ban = (p: Puzzle) => allWords(p).forEach((w) => (banned[this.ix.idOf.get(w)!] = 1));
    for (let h = Math.max(start, q - cfg.window); h < q; h++) ban(this.memo.get(`${mode}/${h}`)!);
    if (mode === 'daily') ban(this.weekly(Math.floor(q / 7)));

    const board = this.anchored(mode, q, banned, gen, cfg) ?? this.fallback(mode, q, banned, gen, cfg);
    this.stats.generated++;
    this.memo.set(`${mode}/${q}`, board);
    this.cache?.set(`${mode}/${q}`, board);
    return board;
  }

  private anchored(
    mode: Scheduled, q: number, banned: Uint8Array, gen: typeof generateSmall, cfg: ScheduleConfig,
  ): Puzzle | null {
    const deck = this.deck(mode);
    for (let s = 0; s < ANCHOR_CANDIDATES; s++) {
      const anchor = deck[s === 0 ? mod(q, deck.length) : fnv1a(`${mode}/${q}/${s}`) % deck.length];
      const p = banned[anchor] ? null : gen(this.ix, this.opts(mode, q, s, banned, cfg, anchor));
      if (p) return p;
      this.stats.anchorSkips++;
    }
    return null;
  }

  private fallback(
    mode: Scheduled, q: number, banned: Uint8Array, gen: typeof generateSmall, cfg: ScheduleConfig,
  ): Puzzle {
    this.stats.unanchored++;
    const p = gen(this.ix, this.opts(mode, q, 'free', banned, cfg));
    if (p) return p;
    this.stats.unbanned++;
    const none = new Uint8Array(banned.length);
    const last = gen(this.ix, { ...this.opts(mode, q, 'last', none, cfg), budget: cfg.budget * 100 });
    if (!last) throw new Error(`no ${mode} board for period ${q}`);
    return last;
  }

  private opts(
    mode: Scheduled, q: number, s: number | string, banned: Uint8Array, cfg: ScheduleConfig, anchor?: number,
  ): GenerateOptions {
    return { anchor, banned, budget: cfg.budget, rnd: seeded(`${mode}/${GEN_VERSION}/${q}/${s}`) };
  }

  private deck(mode: Scheduled): number[] {
    let deck = this.decks.get(mode);
    if (!deck) {
      const ids = Array.from(this.ix.words, (_, id) => id);
      this.decks.set(mode, (deck = shuffle(ids, seeded(`${mode}/deck/${GEN_VERSION}`))));
    }
    return deck;
  }
}

const mod = (a: number, n: number) => ((a % n) + n) % n;
