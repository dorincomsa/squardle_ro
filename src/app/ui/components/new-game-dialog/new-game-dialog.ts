import { ChangeDetectionStrategy, Component, ElementRef, input, output, signal, viewChild } from '@angular/core';
import type { Layout } from '../../../domain/rules';
import { S } from '../../strings.ro';
import { closeDialog, openDialog } from '../dialog';

/** Free mode: pick a layout; confirms first when that would abandon an unfinished game. */
@Component({
  selector: 'app-new-game-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dlg aria-labelledby="new-title" (close)="pending.set(null)">
      <h2 id="new-title">{{ t.title }}</h2>
      @if (pending()) {
        <p class="confirm">{{ t.confirm }}</p>
        <div class="row">
          <button type="button" class="danger" (click)="startNow(pending()!)">{{ t.abandon }}</button>
          <button type="button" (click)="pending.set(null)">{{ t.cancel }}</button>
        </div>
      } @else {
        <p>{{ t.choose }}</p>
        <div class="col">
          @for (l of layouts; track l) {
            <button type="button" class="layout" (click)="choose(l)">{{ names[l] }}</button>
          }
          <button type="button" (click)="close()">{{ t.cancel }}</button>
        </div>
      }
    </dialog>
  `,
  styles: `
    dialog { max-width: min(420px, 92vw); border: 1px solid var(--line); border-radius: 12px; background: var(--surface); color: var(--fg); }
    dialog::backdrop { background: rgb(0 0 0 / 0.45); }
    h2 { margin-top: 0; }
    .row, .col { display: flex; gap: 8px; }
    .col { flex-direction: column; }
    button { padding: 10px 16px; border-radius: 6px; border: 1px solid var(--line); background: var(--bg); cursor: pointer; }
    .layout { font-weight: 600; }
    .danger { background: var(--red); color: var(--on-red); border-color: var(--red); }
  `,
})
export class NewGameDialogComponent {
  /** True when a Free game is in progress (starting a new one abandons it). */
  readonly unfinished = input(false);
  readonly start = output<Layout>();
  private readonly dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');
  protected readonly pending = signal<Layout | null>(null);
  protected readonly t = S.newGameDialog;
  protected readonly names = S.layouts;
  protected readonly layouts: readonly Layout[] = ['small', 'full'];

  open(): void {
    this.pending.set(null);
    openDialog(this.dlg().nativeElement);
  }

  close(): void {
    this.pending.set(null);
    closeDialog(this.dlg().nativeElement);
  }

  protected choose(layout: Layout): void {
    if (this.unfinished()) this.pending.set(layout);
    else this.startNow(layout);
  }

  protected startNow(layout: Layout): void {
    this.close();
    this.start.emit(layout);
  }
}
