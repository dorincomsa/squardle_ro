import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import type { Cell } from '../../../domain/rules';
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
      <app-cell
        [view]="c"
        [style.grid-area]="area(c.cell)"
        (pointerdown)="onPress($event, c.cell)"
        (contextmenu)="onMenu($event, c.cell)"
      />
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
  /** Right-click (or long press) on a cell: move its note mode on. */
  readonly note = output<Cell>();
  /** The last press was a right mouse button, already handled: its contextmenu must not move the mode on again. */
  private rightPressed = false;

  /**
   * A mouse right-click acts on press: the contextmenu event comes only on release on Windows, and later still
   * when the browser first checks for a mouse gesture.
   */
  protected onPress(e: PointerEvent, cell: Cell): void {
    this.rightPressed = e.pointerType === 'mouse' && e.button === 2;
    if (this.rightPressed) this.note.emit(cell);
  }

  /** Long press on a touch screen (or a right-click whose press was not seen). */
  protected onMenu(e: Event, cell: Cell): void {
    // no browser menu, and the document must not see it (a right-click anywhere else ends note mode)
    e.preventDefault();
    e.stopPropagation();
    if (this.rightPressed) this.rightPressed = false;
    else this.note.emit(cell);
  }

  /** Grid area of a cell: rows and columns 2..6 (1 is the arrow strip). */
  protected area(cell: number): string {
    return `${Math.floor(cell / 5) + 2} / ${(cell % 5) + 2}`;
  }
}
