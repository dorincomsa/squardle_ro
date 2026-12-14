import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { S } from '../../strings.ro';
import type { CellView } from '../../view-model';

/** Ring box i (0..11) sits clockwise round a 4×4 grid, starting top-left: [row, column]. */
const RING_AREA = [
  [1, 1], [1, 2], [1, 3], [1, 4], [2, 4], [3, 4],
  [4, 4], [4, 3], [4, 2], [4, 1], [3, 1], [2, 1],
].map(([r, c]) => `${r} / ${c}`);

/** One board square: background, centre letter, direction arrows, ring of earlier letters (with their arrows). */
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
        <span class="box st-{{ e.status }}" [class.hl]="e.highlight" [style.grid-area]="area[e.box]">{{ e.letter }}@if (e.arrowsV) {<span class="edge n">@for (_ of count(e.arrowsV); track $index) {<i></i>}</span><span class="edge s">@for (_ of count(e.arrowsV); track $index) {<i></i>}</span>}@if (e.arrowsH) {<span class="edge w">@for (_ of count(e.arrowsH); track $index) {<i></i>}</span><span class="edge e">@for (_ of count(e.arrowsH); track $index) {<i></i>}</span>}</span>
      }
      <span class="mid" [class.arrows]="v.arrowsH || v.arrowsV">
        @if (v.arrowsV) { <span class="arr up">@for (a of arrows('▲', v.arrowsV); track $index) {<i>{{ a }}</i>}</span> }
        @if (v.arrowsH) { <span class="arr left">@for (a of arrows('◀', v.arrowsH); track $index) {<i>{{ a }}</i>}</span> }
        @if (v.note) { <span class="note"></span> }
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
      padding: 4px;
      gap: 1px;
      /* no outline: cells stand on their background; also overrides the border of the global .st-white/.st-black */
      border: 0;
      border-radius: 6px;
      background: var(--st-bg, var(--surface));
      color: var(--st-fg, inherit);
      text-transform: uppercase;
      user-select: none;
    }
    :host(.blank) { background: var(--blank); }
    :host(.active) { background: var(--st-bg, var(--surface-active)); }
    :host(.revealed) .letter { color: var(--red); }
    /* a found letter: a bit smaller and half see-through, so the green shows through it */
    :host(.found) .letter { font-size: calc(var(--cell) * 0.36); opacity: 0.5; }
    .box {
      display: grid;
      place-items: center;
      font-size: calc(var(--cell) * 0.15);
      font-weight: 600;
      line-height: 1;
      border-radius: 2px;
      box-shadow: 0 0 0 1px rgb(0 0 0 / 0.22);
      position: relative;
    }
    /* ring entries of the letter picked on the keyboard */
    .box.hl { z-index: 1; outline: 2px solid var(--accent); outline-offset: 1px; box-shadow: 0 0 0 4px color-mix(in srgb, var(--accent) 35%, transparent); }
    /* ring arrows: small triangles flush against the box's edges, clear of the letter */
    .edge { position: absolute; display: flex; gap: 1px; justify-content: center; align-items: center; pointer-events: none; }
    .edge.n { top: 0; inset-inline: 0; }
    .edge.s { bottom: 0; inset-inline: 0; }
    .edge.w { left: 0; inset-block: 0; flex-direction: column; }
    .edge.e { right: 0; inset-block: 0; flex-direction: column; }
    .edge i { --long: calc(var(--cell) * 0.06); --short: calc(var(--cell) * 0.035); background: currentColor; }
    .n i, .s i { width: var(--long); height: var(--short); }
    .w i, .e i { width: var(--short); height: var(--long); }
    .n i { clip-path: polygon(50% 0, 100% 100%, 0 100%); }
    .s i { clip-path: polygon(0 0, 100% 0, 50% 100%); }
    .w i { clip-path: polygon(0 50%, 100% 0, 100% 100%); }
    .e i { clip-path: polygon(0 0, 100% 50%, 0 100%); }
    .mid {
      grid-area: 2 / 2 / 4 / 4;
      display: grid;
      grid-template: auto 1fr auto / auto 1fr auto;
      place-items: center;
      overflow: visible;
    }
    /* the player's note: a coloured circle behind the centre letter (green = known, blue = guess); its letter is
       half see-through, like a found one */
    .note { grid-area: 2 / 2; width: calc(var(--cell) * 0.46); height: calc(var(--cell) * 0.46); border-radius: 50%; background: var(--note-bg); }
    :host(.note-known) { --note-bg: var(--green); --note-fg: var(--on-green); }
    :host(.note-guess) { --note-bg: var(--blue); --note-fg: var(--on-blue); }
    :host(.note-known) .letter, :host(.note-guess) .letter { color: var(--note-fg); font-size: calc(var(--cell) * 0.32); opacity: 0.5; }
    /* the note target: a dashed frame in the colour of the note mode */
    :host(.noting-known) { outline: 2px dashed var(--green); outline-offset: -2px; }
    :host(.noting-guess) { outline: 2px dashed var(--blue); outline-offset: -2px; }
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
    return [
      v.status ? `st-${v.status}` : '', v.active ? 'active' : '', v.revealed ? 'revealed' : '', v.found ? 'found' : '',
      v.note ? `note-${v.note}` : '', v.noting ? `noting noting-${v.noting}` : '',
    ].join(' ');
  });

  protected readonly label = computed(() => {
    const v = this.view();
    if (v.blank) return null;
    const parts = [v.letter ?? '', v.status ? S.statusNames[v.status] : '', v.note ? S.noteNames[v.note] : ''];
    return parts.join(' ').trim() || null;
  });

  protected arrows(glyph: string, n: number): string[] {
    return Array<string>(n).fill(glyph);
  }

  protected count(n: number): null[] {
    return Array<null>(n).fill(null);
  }
}
