import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import type { Status } from '../../../domain/rules';
import { S } from '../../strings.ro';

export type Key = string; // 'a'..'z' | 'enter' | 'back'

const ROWS: readonly (readonly Key[])[] = [
  [...'qwertyuiop'],
  [...'asdfghjkl'],
  ['enter', ...'zxcvbnm', 'back'],
];

/**
 * On-screen keyboard: emits keys; letter keys take the colours they are given (see view-model keyColors).
 * A right-click (or long press) on a letter emits it as `inspect` instead, and marks the key as highlighted.
 */
@Component({
  selector: 'app-keyboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // keys never take focus, so a physical Enter/Space cannot re-press the last clicked key
  host: { '(mousedown)': '$event.preventDefault()' },
  template: `
    @for (row of rows; track $index) {
      <div class="row">
        @for (k of row; track k) {
          @switch (k) {
            @case ('enter') { <button type="button" class="wide" (click)="key.emit(k)">{{ s.enter }}</button> }
            @case ('back') {
              <button type="button" class="wide" [attr.aria-label]="s.backLabel" (click)="key.emit(k)">{{ s.back }}</button>
            }
            @default {
              <button
                type="button"
                [class]="colors().has(k) ? 'st-' + colors().get(k) : ''"
                [class.hl]="highlight() === k"
                (click)="key.emit(k)"
                (contextmenu)="onInspect($event, k)"
              >{{ k }}</button>
            }
          }
        }
      </div>
    }
  `,
  styles: `
    :host { display: grid; gap: 6px; max-width: 500px; margin: 0 auto; width: 100%; }
    .row { display: flex; gap: 4px; justify-content: center; }
    button {
      flex: 1 1 0;
      min-width: 0;
      height: 52px;
      border: 1px solid var(--line);
      border-radius: 6px;
      background: var(--st-bg, var(--surface));
      color: var(--st-fg, inherit);
      font-weight: 600;
      text-transform: uppercase;
      cursor: pointer;
      touch-action: manipulation;
    }
    .wide { flex-grow: 1.6; font-size: 0.8rem; }
    .hl { outline: 3px solid var(--accent); outline-offset: -3px; }
  `,
})
export class KeyboardComponent {
  readonly colors = input<ReadonlyMap<string, Status>>(new Map());
  readonly highlight = input<string | null>(null);
  readonly key = output<Key>();
  readonly inspect = output<string>();
  protected readonly rows = ROWS;
  protected readonly s = S.keys;

  protected onInspect(e: Event, letter: string): void {
    // no browser menu, and the document must not see it (a right-click anywhere else clears the highlight)
    e.preventDefault();
    e.stopPropagation();
    this.inspect.emit(letter);
  }
}
