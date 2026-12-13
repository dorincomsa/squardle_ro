import type { Puzzle } from '../app/domain/puzzle';

/**
 * Small board from the spec examples (row 1 = carte, column 3 = radar):
 *   c a r t e
 *   a . a . d
 *   b u d a i
 *   a . a . c
 *   t a r o t
 */
export const SMALL: Puzzle = {
  layout: 'small',
  rows: ['carte', 'budai', 'tarot'],
  cols: ['cabat', 'radar', 'edict'],
};

/**
 *   a b a c e
 *   b a b a c
 *   a n i n a
 *   t a l e r
 *   e l e a t
 */
export const FULL: Puzzle = {
  layout: 'full',
  rows: ['abace', 'babac', 'anina', 'taler', 'eleat'],
  cols: ['abate', 'banal', 'abile', 'canea', 'ecart'],
};
