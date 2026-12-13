import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { S } from '../../strings.ro';
import type { CellView } from '../../view-model';

/** Ring box i (0..11) sits clockwise round a 4×4 grid, starting top-left: [row, column]. */
const RING_AREA = [
  [1, 1], [1, 2], [1, 3], [1, 4], [2, 4], [3, 4],
  [4, 4], [4, 3], [4, 2], [4, 1], [3, 1], [2, 1],
].map(([r, c]) => `${r} / ${c}`);

/** One board square: background, centre letter, direction arrows, ring of earlier letters. */
@Component({
  selector: 'app-cell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'hostClass()',
    '[attr.aria-label]': 'label()',
    role: 'gridcell',
  },
  template: `
    @let v = view();
    @if (!v.blank) {
      @for (e of v.ring; track e.box) {
        <span class="box st-{{ e.status }}" [style.grid-area]="area[e.box]">{{ e.letter }}</span>
      }
      <span class="mid" [class.arrows]="v.arrowsH || v.arrowsV">
        @if (v.arrowsV) { <span class="arr up">@for (a of arrows('▲', v.arrowsV); track $index) {<i>{{ a }}</i>}</span> }
        @if (v.arrowsH) { <span class="arr left">@for (a of arrows('◀', v.arrowsH); track $index) {<i>{{ a }}</i>}</span> }
        <span class="letter">{{ v.letter }}</span>
        @if (v.arrowsH) { <span class="arr right">@for (a of arrows('▶', v.arrowsH); track $index) {<i>{{ a }}</i>}</span> }
        @if (v.arrowsV) { <span class="arr down">@for (a of arrows('▼', v.arrowsV); track $index) {<i>{{ a }}</i>}</span> }
      </span>
    }
  `,
  styles: `
    :host {
      display: grid;
      grid-template: repeat(4, 1fr) / repeat(4, 1fr);
      width: var(--cell);
      height: var(--cell);
      padding: 2px;
      gap: 1px;
      border: 2px solid var(--line);
      border-radius: 6px;
      background: var(--st-bg, var(--surface));
      color: var(--st-fg, inherit);
      text-transform: uppercase;
      user-select: none;
    }
    :host(.blank) { border-color: transparent; background: var(--blank); }
    :host(.active) { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
    :host(.revealed) .letter { color: var(--red); }
    .box {
      display: grid;
      place-items: center;
      font-size: calc(var(--cell) * 0.15);
      font-weight: 600;
      line-height: 1;
      border-radius: 2px;
      box-shadow: 0 0 0 1px rgb(0 0 0 / 0.22);
    }
    .mid {
      grid-area: 2 / 2 / 4 / 4;
      display: grid;
      grid-template: auto 1fr auto / auto 1fr auto;
      place-items: center;
      overflow: visible;
    }
    .letter { grid-area: 2 / 2; font-size: calc(var(--cell) * 0.42); font-weight: 700; line-height: 1; }
    .arrows .letter { font-size: calc(var(--cell) * 0.3); }
    .arr { font-size: calc(var(--cell) * 0.14); line-height: 1; display: flex; }
    .arr i { font-style: normal; }
    .up { grid-area: 1 / 2; }
    .down { grid-area: 3 / 2; }
    .left { grid-area: 2 / 1; flex-direction: column; }
    .right { grid-area: 2 / 3; flex-direction: column; }
  `,
})
export class CellComponent {
  readonly view = input.required<CellView>();
  protected readonly area = RING_AREA;

  protected readonly hostClass = computed(() => {
    const v = this.view();
    if (v.blank) return 'blank';
    return [v.status ? `st-${v.status}` : '', v.active ? 'active' : '', v.revealed ? 'revealed' : ''].join(' ');
  });

  protected readonly label = computed(() => {
    const v = this.view();
    return v.blank ? null : [v.letter ?? '', v.status ? S.statusNames[v.status] : ''].join(' ').trim() || null;
  });

  protected arrows(glyph: string, n: number): string[] {
    return Array<string>(n).fill(glyph);
  }
}
