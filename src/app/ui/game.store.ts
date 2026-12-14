import { computed, inject, Injectable, signal } from '@angular/core';
import { msUntilNext } from '../application/calendar';
import { GameService } from '../application/game-service';
import type { GameSession, RejectReason } from '../application/game-session';
import type { Feedback } from '../domain/feedback';
import type { GameState } from '../domain/game';
import { normalizeInput } from '../domain/letters';
import type { Cell, Layout, Mode } from '../domain/rules';
import { CLOCK, KEY_VALUE_STORE, SEED_SOURCE, WORD_SOURCE } from './providers';
import { PREFIX } from './strings.ro';
import { toBoardView } from './view-model';

export const FLASH_MS = 5000;
export const MESSAGE_MS = 2000;

/** The only mutable UI state: one session per mode, the typed draft, the status flash, the highlighted letter. */
@Injectable({ providedIn: 'root' })
export class GameStore {
  private readonly words = inject(WORD_SOURCE);
  private readonly clock = inject(CLOCK);
  private readonly service = new GameService({
    store: inject(KEY_VALUE_STORE),
    clock: this.clock,
    seeds: inject(SEED_SOURCE),
    prefix: PREFIX,
  });
  private readonly sessions = new Map<Mode, GameSession>();
  private flashTimer?: ReturnType<typeof setTimeout>;
  private messageTimer?: ReturnType<typeof setTimeout>;

  readonly status = signal<'loading' | 'ready' | 'error'>('loading');
  readonly mode = signal<Mode>('daily');
  /** State of the current mode's game; null in Free mode before a game is started. */
  readonly game = signal<GameState | null>(null);
  readonly draft = signal('');
  readonly flash = signal<ReadonlyMap<Cell, Feedback>>(new Map());
  readonly message = signal<RejectReason | null>(null);
  /** Letter whose ring entries are highlighted (picked on the keyboard), or null. */
  readonly highlight = signal<string | null>(null);
  /** Period id of the current Daily/Weekly game ("2026-12-13", "2026-W50"); '' in Free mode. */
  readonly periodId = signal('');

  readonly board = computed(() => {
    const game = this.game();
    return game && toBoardView(game, this.draft(), this.flash(), this.highlight());
  });
  readonly playing = computed(() => this.game()?.outcome === 'playing');
  /** Epoch ms of the next Daily/Weekly puzzle (recomputed when the game changes); null in Free mode. */
  readonly nextPuzzleAt = computed(() => {
    const mode = this.mode();
    this.game();
    if (mode === 'free') return null;
    const now = this.clock.now();
    return now.getTime() + msUntilNext(mode, now);
  });

  async init(): Promise<void> {
    this.status.set('loading');
    try {
      const { answers, dictionary } = await this.words.load();
      this.service.init(answers, dictionary);
      this.sessions.clear();
      this.status.set('ready');
      this.switchMode(this.mode());
    } catch {
      this.status.set('error');
    }
  }

  /** Highlights every ring entry of this letter, until the next action. */
  inspect(letter: string): void {
    this.highlight.set(letter);
  }

  clearHighlight(): void {
    this.highlight.set(null);
  }

  type(key: string): void {
    this.clearHighlight();
    const letter = normalizeInput(key);
    if (letter.length !== 1 || !this.playing()) return;
    this.clearFlash();
    this.draft.update((d) => (d.length < 5 ? d + letter : d));
  }

  back(): void {
    this.clearHighlight();
    if (this.playing()) this.draft.update((d) => d.slice(0, -1));
  }

  enter(): void {
    this.clearHighlight();
    const session = this.sessions.get(this.mode());
    if (!session || !this.playing()) return;
    const result = session.submit(this.draft());
    if (!result.ok) {
      this.showMessage(result.reason);
      return;
    }
    this.draft.set('');
    this.game.set(result.outcome.state);
    this.flash.set(result.outcome.flashes);
    clearTimeout(this.flashTimer);
    this.flashTimer = setTimeout(() => this.clearFlash(), FLASH_MS);
  }

  switchMode(mode: Mode): void {
    this.clearHighlight();
    this.clearFlash();
    this.draft.set('');
    this.message.set(null);
    this.mode.set(mode);
    if (this.status() !== 'ready') return;
    let session = this.sessions.get(mode);
    if (!session) {
      session = mode === 'free' ? (this.service.resumeFree() ?? undefined) : this.service.open(mode);
      if (session) this.sessions.set(mode, session);
    }
    this.periodId.set(mode === 'free' ? '' : this.service.periodId(mode));
    this.game.set(session?.state ?? null);
  }

  /** Starts a new Free game (abandoning the current one) and shows it. */
  newFree(layout: Layout): void {
    this.sessions.set('free', this.service.startFree(layout));
    this.switchMode('free');
  }


  private clearFlash(): void {
    clearTimeout(this.flashTimer);
    if (this.flash().size) this.flash.set(new Map());
  }

  private showMessage(reason: RejectReason): void {
    this.message.set(reason);
    clearTimeout(this.messageTimer);
    this.messageTimer = setTimeout(() => this.message.set(null), MESSAGE_MS);
  }
}
