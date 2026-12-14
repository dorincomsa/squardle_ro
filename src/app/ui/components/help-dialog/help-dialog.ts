import { ChangeDetectionStrategy, Component, ElementRef, viewChild } from '@angular/core';
import type { Status } from '../../../domain/rules';
import { S } from '../../strings.ro';
import { closeDialog, openDialog } from '../dialog';

/** "How to play" (native modal dialog). */
@Component({
  selector: 'app-help-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dlg aria-labelledby="help-title">
      <h2 id="help-title">{{ s.help }}</h2>
      @for (p of t.modes; track $index) { <p>{{ p }}</p> }
      <p>{{ t.turns }}</p>
      <ul>
        @for (st of statuses; track st) {
          <li><span class="chip st-{{ st }}">{{ s.statusNames[st] }}</span> {{ t.colours[st] }}</li>
        }
      </ul>
      <p>{{ t.arrows }}</p>
      <p>{{ t.ring }}</p>
      <p>{{ t.notes }}</p>
      <p>{{ t.lives }}</p>
      <p>{{ t.input }}</p>
      <button type="button" (click)="close()">{{ s.close }}</button>
    </dialog>
  `,
  styles: `
    dialog { max-width: min(560px, 92vw); border: 1px solid var(--line); border-radius: 12px; background: var(--surface); color: var(--fg); }
    dialog::backdrop { background: rgb(0 0 0 / 0.45); }
    h2 { margin-top: 0; }
    ul { padding: 0; list-style: none; display: grid; gap: 6px; }
    .chip { display: inline-block; min-width: 6.5em; padding: 2px 6px; border-radius: 4px; font-weight: 600; text-align: center; }
    button { padding: 8px 16px; border-radius: 6px; border: 1px solid var(--line); background: var(--bg); cursor: pointer; }
  `,
})
export class HelpDialogComponent {
  private readonly dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');
  protected readonly s = S;
  protected readonly t = S.helpText;
  protected readonly statuses: readonly Status[] = ['green', 'orange', 'yellow', 'red', 'white', 'black'];

  open(): void {
    openDialog(this.dlg().nativeElement);
  }

  close(): void {
    closeDialog(this.dlg().nativeElement);
  }
}
