import type { Cell, Layout } from './rules';

/**
 * Board geometry. Lines are numbered rows first, then columns:
 * line i < size is row word i, line size + j is column word j.
 * Slot i pairs line i (row) with line size + i (column); they cross on the diagonal.
 */
export interface Line {
  readonly kind: 'row' | 'col';
  /** Index of the word within `rows` or `cols`. */
  readonly word: number;
  /** The five cells, in reading order (left→right or top→bottom). */
  readonly cells: readonly Cell[];
}

export interface Geometry {
  readonly layout: Layout;
  /** Words per direction: 3 (small) or 5 (full). */
  readonly size: number;
  readonly lines: readonly Line[];
  readonly slots: readonly (readonly [row: number, col: number])[];
  readonly letterCells: readonly Cell[];
  /** Line id of the row word through each cell, or -1. */
  readonly rowLineAt: readonly number[];
  /** Line id of the column word through each cell, or -1. */
  readonly colLineAt: readonly number[];
}

export const cellOf = (row: number, col: number): Cell => row * 5 + col;
export const rowOf = (cell: Cell): number => Math.floor(cell / 5);
export const colOf = (cell: Cell): number => cell % 5;

const cache = new Map<Layout, Geometry>();

export function geometry(layout: Layout): Geometry {
  let g = cache.get(layout);
  if (!g) cache.set(layout, (g = build(layout)));
  return g;
}

export function isLetterCell(g: Geometry, cell: Cell): boolean {
  return g.rowLineAt[cell] >= 0 || g.colLineAt[cell] >= 0;
}

/** Grid position (0..4) of word index i: small boards use 0, 2, 4. */
const positionOf = (layout: Layout, i: number): number => (layout === 'small' ? i * 2 : i);

function build(layout: Layout): Geometry {
  const size = layout === 'small' ? 3 : 5;
  const lines: Line[] = [];
  const rowLineAt = new Array<number>(25).fill(-1);
  const colLineAt = new Array<number>(25).fill(-1);

  for (let i = 0; i < size; i++) {
    const r = positionOf(layout, i);
    const cells = [0, 1, 2, 3, 4].map((c) => cellOf(r, c));
    cells.forEach((cell) => (rowLineAt[cell] = lines.length));
    lines.push({ kind: 'row', word: i, cells });
  }
  for (let j = 0; j < size; j++) {
    const c = positionOf(layout, j);
    const cells = [0, 1, 2, 3, 4].map((r) => cellOf(r, c));
    cells.forEach((cell) => (colLineAt[cell] = lines.length));
    lines.push({ kind: 'col', word: j, cells });
  }

  const slots = Array.from({ length: size }, (_, i) => [i, size + i] as const);
  const letterCells = [...Array(25).keys()].filter((c) => rowLineAt[c] >= 0 || colLineAt[c] >= 0);
  return { layout, size, lines, slots, letterCells, rowLineAt, colLineAt };
}
