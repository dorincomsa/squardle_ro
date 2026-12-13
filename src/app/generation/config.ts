/**
 * Generation tuning. Changing any value (or the word list) changes every scheduled board:
 * bump GEN_VERSION so saved games and caches from the old boards are ignored.
 */
export const GEN_VERSION = 3;

export interface ScheduleConfig {
  /** Periods per block; history never crosses a block boundary. */
  readonly block: number;
  /** A word may not repeat within this many periods (inside a block). */
  readonly window: number;
  /** Search budget per anchor attempt (small: V2 tries; full: completed rows). */
  readonly budget: number;
}

export const DAILY: ScheduleConfig = { block: 64, window: 60, budget: 400 };
export const WEEKLY: ScheduleConfig = { block: 26, window: 26, budget: 1500 };

/** Anchor candidates tried per period before generating without an anchor. */
export const ANCHOR_CANDIDATES = 40;

/** Budgets for Free boards (no anchor, so a board is found almost immediately). */
export const FREE_BUDGET = { small: 400, full: 3000 } as const;
