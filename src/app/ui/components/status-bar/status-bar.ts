import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { S } from '../../strings.ro';

export type StatusAction = 'help' | 'new';

/** Period label, help and (Free only) "new game". */
@Component({
  selector: 'app-status-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="label">{{ label() }}</span>
    <span class="actions">
      @if (canStartNew()) {
        <button type="button" (click)="action.emit('new')">{{ s.newGame }}</button>
      }
      <button type="button" class="help" [attr.aria-label]="s.help" (click)="action.emit('help')">?</button>
    </span>
  `,
  styles: `
    :host { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 40px; }
    .label { color: var(--muted); font-size: 0.95rem; flex: 1; }
    .actions { display: flex; gap: 6px; min-width: 3.5em; justify-content: flex-end; }
    button { border: 1px solid var(--line); background: var(--surface); border-radius: 6px; padding: 4px 10px; cursor: pointer; }
    .help { border-radius: 50%; width: 32px; height: 32px; padding: 0; font-weight: 700; }
  `,
})
export class StatusBarComponent {
  readonly label = input.required<string>();
  readonly canStartNew = input(false);
  readonly action = output<StatusAction>();
  protected readonly s = S;
}
