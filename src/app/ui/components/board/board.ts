import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { BoardView } from '../../view-model';
import { CellComponent } from '../cell/cell';

/** 5×5 grid of cells (blank cells stay in place on the small layout). */
@Component({
  selector: 'app-board',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CellComponent],
  host: { role: 'grid' },
  template: `
    @for (c of board().cells; track c.cell) {
      <app-cell [view]="c" />
    }
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: repeat(5, var(--cell));
      gap: var(--gap);
      justify-content: center;
    }
  `,
})
export class BoardComponent {
  readonly board = input.required<BoardView>();
}
