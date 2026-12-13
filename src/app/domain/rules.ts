/** Game-wide constants and shared types. */

export const LIVES = 10;
export const RING_MAX = 12;

/** small = the Daily layout (3+3 words), full = the Weekly layout (5+5 words). */
export type Layout = 'small' | 'full';
export type Mode = 'daily' | 'weekly' | 'free';
export type Status = 'green' | 'orange' | 'yellow' | 'red' | 'white' | 'black';

/** Cell index: row * 5 + column, both 0-based (0..24). */
export type Cell = number;
