import { ChangeDetectionStrategy, Component, computed, inject, viewChild } from '@angular/core';
import { Title } from '@angular/platform-browser';
import type { Mode } from './domain/rules';
import { BoardComponent } from './ui/components/board/board';
import { HelpDialogComponent } from './ui/components/help-dialog/help-dialog';
import { type Key, KeyboardComponent } from './ui/components/keyboard/keyboard';
import { ModeTabsComponent } from './ui/components/mode-tabs/mode-tabs';
import { NewGameDialogComponent } from './ui/components/new-game-dialog/new-game-dialog';
import { ResultPanelComponent } from './ui/components/result-panel/result-panel';
import { type StatusAction, StatusBarComponent } from './ui/components/status-bar/status-bar';
import { ToastComponent } from './ui/components/toast/toast';
import { GameStore } from './ui/game.store';
import { S, TITLE } from './ui/strings.ro';

/** Shell: lays out the screen and routes keys and component outputs to the store. */
@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BoardComponent, HelpDialogComponent, KeyboardComponent, ModeTabsComponent,
    NewGameDialogComponent, ResultPanelComponent, StatusBarComponent, ToastComponent,
  ],
  host: {
    '(document:keydown)': 'onKeydown($event)',
    // any click (or right-click outside the keyboard letters) ends a letter highlight;
    // a click or right-click anywhere else than the keyboard and the noted cell ends note mode
    '(document:click)': 'onClick($event)',
    '(document:contextmenu)': 'onClick($event)',
  },
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly store = inject(GameStore);
  protected readonly s = S;
  protected readonly title = TITLE;
  private readonly help = viewChild.required(HelpDialogComponent);
  private readonly newGame = viewChild.required(NewGameDialogComponent);

  protected readonly label = computed(() => {
    const game = this.store.game();
    return game ? S.period(this.store.mode(), this.store.periodId(), game.puzzle.layout) : '';
  });
  protected readonly toast = computed(() => {
    const reason = this.store.message();
    return reason && S.reject[reason];
  });
  protected readonly freeUnfinished = computed(() => this.store.mode() === 'free' && this.store.playing());

  constructor() {
    inject(Title).setTitle(TITLE);
    void this.store.init();
  }

  /** A click or right-click that reached the document (right-clicks on cells and keyboard letters stop before it). */
  protected onClick(e: Event): void {
    this.store.clearHighlight();
    // the on-screen keyboard types the note; clicking the noted cell itself keeps it
    if (!(e.target instanceof Element && e.target.closest('app-keyboard, app-cell.noting'))) this.store.endNoting();
  }

  protected onKeydown(e: KeyboardEvent): void {
    this.store.clearHighlight();
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      this.store.enter();
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      this.store.back();
    } else if (e.key === 'Escape') {
      this.store.endNoting();
    } else if (e.key.length === 1) {
      this.store.type(e.key);
    }
  }

  protected onKey(key: Key): void {
    if (key === 'enter') this.store.enter();
    else if (key === 'back') this.store.back();
    else this.store.type(key);
  }

  protected onMode(mode: Mode): void {
    this.store.switchMode(mode);
    if (mode === 'free' && !this.store.game()) this.newGame().open();
  }

  protected onAction(action: StatusAction): void {
    if (action === 'help') this.help().open();
    else this.newGame().open();
  }

  protected openNewGame(): void {
    this.newGame().open();
  }
}
