import type { Puzzle } from '../domain/puzzle';
import type { Layout } from '../domain/rules';
import { FREE_BUDGET } from './config';
import { generateFull } from './full-board';
import { mulberry32 } from './rng';
import { generateSmall } from './small-board';
import type { WordIndex } from './word-index';

/** Random board for Free mode (no anchor, no schedule); never uses a banned word. */
export function generateFree(ix: WordIndex, layout: Layout, banned: Uint8Array, seed: number): Puzzle {
  const gen = layout === 'small' ? generateSmall : generateFull;
  const rnd = mulberry32(seed);
  const budget = FREE_BUDGET[layout];
  const p = gen(ix, { banned, rnd, budget }) ?? gen(ix, { banned, rnd, budget: budget * 100 });
  if (!p) throw new Error(`no free ${layout} board`);
  return p;
}
