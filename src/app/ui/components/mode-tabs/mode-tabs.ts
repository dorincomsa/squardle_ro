import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import type { Mode } from '../../../domain/rules';
import { S } from '../../strings.ro';

/** Daily / Weekly / Free switcher. */
@Component({
  selector: 'app-mode-tabs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'tablist' },
  template: `
    @for (m of modes; track m) {
      <button type="button" role="tab" [attr.aria-selected]="m === mode()" [class.on]="m === mode()" (click)="select.emit(m)">
        {{ names[m] }}
      </button>
    }
  `,
  styles: `
    :host { display: flex; gap: 4px; background: var(--surface); border: 1px solid var(--line); border-radius: 10px; padding: 3px; }
    button { flex: 1; border: 0; background: transparent; border-radius: 7px; padding: 8px 4px; cursor: pointer; font-weight: 600; }
    .on { background: var(--accent); color: #fff; }
  `,
})
export class ModeTabsComponent {
  readonly mode = input.required<Mode>();
  readonly select = output<Mode>();
  protected readonly modes: readonly Mode[] = ['daily', 'weekly', 'free'];
  protected readonly names = S.modes;
}
