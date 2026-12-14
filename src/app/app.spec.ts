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
    // lives: under the board, in the same block
    const play = el.querySelector('.play')!;
    expect([...play.children].map((c) => c.tagName.toLowerCase() + (c.className ? '.' + c.className : ''))).toEqual(['app-board', 'div.lives']);
    expect(play.querySelector('.count')!.textContent).toBe('10');
  });

  it('reads "ȚĂȚĂȘ" + Enter from the physical keyboard as the guess "tatas"', async () => {
    const { store } = await setup();
    const submitted: string[] = [];
    const enter = store.enter.bind(store);
    vi.spyOn(store, 'enter').mockImplementation(() => {
      submitted.push(store.draft());
      enter();
    });
    for (const k of ['Ț', 'Ă', 'Ț', 'Ă', 'Ș']) press(k);
    press('Enter');
    expect(submitted).toEqual(['tatas']);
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

  it('highlights ring letters on a right-click of a key, and any other action clears it', async () => {
    const { store, el, fixture } = await setup();
    for (const k of 'tunel') press(k);
    press('Enter');
    await fixture.whenStable();
    const key = (label: string) =>
      [...el.querySelectorAll<HTMLButtonElement>('app-keyboard button')].find((b) => b.textContent!.trim() === label)!;
    const rightClick = (target: Element) => target.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    const marked = async () => {
      await fixture.whenStable();
      return [...el.querySelectorAll('app-cell .box.hl')].map((b) => b.textContent);
    };
    const tBoxes = [...el.querySelectorAll('app-cell .box')].filter((b) => b.textContent === 't').length;
    expect(tBoxes).toBeGreaterThan(0);

    rightClick(key('t'));
    expect(await marked()).toEqual(Array(tBoxes).fill('t'));
    expect(key('t').classList).toContain('hl');
    el.querySelector('h1')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(await marked()).toEqual([]);

    rightClick(key('t'));
    rightClick(el.querySelector('h1')!);
    expect(await marked()).toEqual([]);

    rightClick(key('t'));
    press('Shift');
    expect(store.highlight()).toBeNull();
  });

  it('notes through right-clicks on a cell; a click or right-click anywhere else ends note mode', async () => {
    const { store, el, fixture } = await setup();
    const cell = (n: number) => el.querySelectorAll('app-cell')[n];
    const rightClick = (target: Element) => target.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    const click = (target: Element) => target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const key = (label: string) =>
      [...el.querySelectorAll<HTMLButtonElement>('app-keyboard button')].find((b) => b.textContent!.trim() === label)!;
    const noteAt11 = async () => {
      rightClick(cell(11));
      await fixture.whenStable();
    };

    await noteAt11();
    expect(store.noting()).toEqual({ cell: 11, kind: 'known' });
    expect(cell(11).classList).toContain('noting-known');
    click(key('e')); // the on-screen keyboard types the note, which ends note mode
    expect(store.notes().get(11)?.letter).toBe('e');
    expect(store.noting()).toBeNull();

    await noteAt11();
    click(cell(11)); // clicking the noted cell keeps note mode
    expect(store.noting()).not.toBeNull();

    click(el.querySelector('h1')!);
    expect(store.noting()).toBeNull();

    await noteAt11();
    rightClick(el.querySelector('h1')!);
    expect(store.noting()).toBeNull();

    await noteAt11();
    click(cell(12));
    expect(store.noting()).toBeNull();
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
