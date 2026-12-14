import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { BoardView } from '../../view-model';
import { CellComponent } from '../cell/cell';

/**
 * 5×5 grid of cells (blank cells stay in place on the small layout), with a narrow strip on the left and on top
 * where an arrow points at the active row and column. A matching empty strip on the right keeps the cells centred.
 */
@Component({
  selector: 'app-board',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CellComponent],
  host: { role: 'grid' },
  template: `
    @if (board().activeRow !== null) {
      <i class="mark row" aria-hidden="true" [style.grid-area]="board().activeRow! + 2 + ' / 1'"></i>
    }
    @if (board().activeCol !== null) {
      <i class="mark col" aria-hidden="true" [style.grid-area]="'1 / ' + (board().activeCol! + 2)"></i>
    }
    @for (c of board().cells; track c.cell) {
      <app-cell [view]="c" [style.grid-area]="area(c.cell)" />
    }
  `,
  styles: `
    :host {
      display: grid;
      grid-template: var(--mark) repeat(5, var(--cell)) / var(--mark) repeat(5, var(--cell)) var(--mark);
      gap: var(--gap);
      justify-content: center;
    }
    .mark { place-self: center; background: var(--muted); }
    .row { width: calc(var(--mark) * 0.6); height: var(--mark); clip-path: polygon(0 0, 100% 50%, 0 100%); }
    .col { width: var(--mark); height: calc(var(--mark) * 0.6); clip-path: polygon(0 0, 100% 0, 50% 100%); }
  `,
})
export class BoardComponent {
  readonly board = input.required<BoardView>();

  /** Grid area of a cell: rows and columns 2..6 (1 is the arrow strip). */
  protected area(cell: number): string {
    return `${Math.floor(cell / 5) + 2} / ${(cell % 5) + 2}`;
  }
}
