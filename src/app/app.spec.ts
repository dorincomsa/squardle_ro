import { TestBed } from '@angular/core/testing';
import { provideTestGame } from '../testing/game-providers';
import { App } from './app';
import { GameStore } from './ui/game.store';
import { TITLE } from './ui/strings.ro';

async function setup() {
  TestBed.configureTestingModule({ imports: [App], providers: provideTestGame() });
  const fixture = TestBed.createComponent(App);
  const store = TestBed.inject(GameStore);
  await vi.waitFor(() => expect(store.status()).toBe('ready'));
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, store, el };
}

const press = (key: string, init: KeyboardEventInit = {}) =>
  document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));

describe('App', () => {
  it('shows the title and the Daily board on load', async () => {
    const { el } = await setup();
    expect(el.querySelector('h1')!.textContent).toBe(TITLE);
    expect(document.title).toBe(TITLE);
    expect(el.querySelectorAll('app-cell:not(.blank)').length).toBe(21);
    expect(el.querySelector('app-keyboard')).not.toBeNull();
    // lives: right of the board, inside the same row
    const play = el.querySelector('.play')!;
    expect([...play.children].map((c) => c.tagName.toLowerCase() + (c.className ? '.' + c.className : ''))).toEqual(['app-board', 'div.lives']);
    expect(play.querySelector('.count')!.textContent).toBe('10');
  });

  it('reads "ȚARĂȘ" + Enter from the physical keyboard as the guess "taras"', async () => {
    const { store } = await setup();
    const submitted: string[] = [];
    const enter = store.enter.bind(store);
    vi.spyOn(store, 'enter').mockImplementation(() => {
      submitted.push(store.draft());
      enter();
    });
    for (const k of ['Ț', 'A', 'R', 'Ă', 'Ș']) press(k);
    press('Enter');
    expect(submitted).toEqual(['taras']);
    expect(store.message()).toBe('unknown'); // not in the list: rejected, no life lost
    expect(store.game()!.lives).toBe(10);
  });

  it('treats the on-screen keyboard the same as the physical one', async () => {
    const { store, el, fixture } = await setup();
    const key = (label: string) =>
      [...el.querySelectorAll<HTMLButtonElement>('app-keyboard button')].find((b) => b.textContent!.trim() === label)!.click();
    for (const k of 'tunel') key(k);
    key('Enter');
    await fixture.whenStable();
    expect(store.game()!.guesses).toEqual(['tunel']);
    expect(el.querySelector('.play .lives .count')!.textContent).toBe('9');
  });

  it('ignores keys with modifiers and while a dialog is open', async () => {
    const { store, el } = await setup();
    press('a', { ctrlKey: true });
    press('b', { metaKey: true });
    expect(store.draft()).toBe('');
    el.querySelector<HTMLButtonElement>('app-status-bar .help')!.click();
    expect(document.querySelector('dialog[open]')).not.toBeNull();
    press('c');
    expect(store.draft()).toBe('');
  });

  it('opens the new-game dialog when entering Free mode without a game', async () => {
    const { el, fixture, store } = await setup();
    [...el.querySelectorAll<HTMLButtonElement>('app-mode-tabs button')][2].click();
    await fixture.whenStable();
    expect(store.mode()).toBe('free');
    expect(el.querySelector('app-new-game-dialog dialog')!.hasAttribute('open')).toBe(true);
  });
});
