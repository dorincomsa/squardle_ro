import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, input, output, signal } from '@angular/core';
import type { GameState } from '../../../domain/game';
import { S } from '../../strings.ro';

/** End-of-game summary: win/loss, guesses, lives; countdown (Daily/Weekly) or "New game" (Free). */
@Component({
  selector: 'app-result-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'region', '[class.won]': "game().outcome === 'won'" },
  template: `
    @let g = game();
    <h2>{{ g.outcome === 'won' ? r.won : r.lost }}</h2>
    <p class="stats">
      <span>{{ r.guesses(g.guesses.length) }}</span>
      <span>{{ r.livesLeft(g.lives) }}</span>
    </p>
    @if (g.outcome === 'lost') { <p class="note">{{ r.solution }}</p> }
    @if (nextAt() !== null) {
      <p class="next">{{ countdown() }}</p>
    } @else {
      <button type="button" (click)="newGame.emit()">{{ newLabel }}</button>
    }
  `,
  styles: `
    :host { display: block; text-align: center; padding: 12px; border-radius: 12px; background: var(--surface); border: 2px solid var(--red); }
    :host(.won) { border-color: var(--green); }
    h2 { margin: 0 0 6px; }
    .stats { display: flex; gap: 16px; justify-content: center; margin: 4px 0; }
    .note, .next { color: var(--muted); margin: 4px 0; }
    .next { font-variant-numeric: tabular-nums; }
    button { margin-top: 6px; padding: 10px 18px; border-radius: 8px; border: 0; background: var(--accent); color: #fff; font-weight: 600; cursor: pointer; }
  `,
})
export class ResultPanelComponent {
  readonly game = input.required<GameState>();
  /** Epoch ms of the next scheduled puzzle; null in Free mode. */
  readonly nextAt = input<number | null>(null);
  readonly newGame = output<void>();
  protected readonly r = S.result;
  protected readonly newLabel = S.newGame;

  private readonly now = signal(Date.now());
  protected readonly countdown = computed(() => this.r.nextIn(this.nextAt()! - this.now()));

  constructor() {
    const id = setInterval(() => this.now.set(Date.now()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(id));
  }
}
