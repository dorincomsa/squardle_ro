import { TestBed } from '@angular/core/testing';
import { provideTestGame } from '../../testing/game-providers';
import { FLASH_MS, GameStore, MESSAGE_MS } from './game.store';

async function setup(): Promise<GameStore> {
  TestBed.configureTestingModule({ providers: provideTestGame() });
  const store = TestBed.inject(GameStore);
  await store.init();
  return store;
}

function typeWord(store: GameStore, word: string): void {
  for (const ch of word) store.type(ch);
}

/** A guess that cannot complete a word on the board, so it always flashes something. */
function missGuess(store: GameStore): string {
  const answers = new Set([...store.game()!.puzzle.rows, ...store.game()!.puzzle.cols]);
  return ['tunel', 'pisic', 'zgura'].find((w) => !answers.has(w))!;
}

describe('GameStore', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('opens Daily on load', async () => {
    const store = await setup();
    expect(store.status()).toBe('ready');
    expect(store.mode()).toBe('daily');
    expect(store.game()!.lives).toBe(10);
    expect(store.periodId()).toBe('2026-12-13');
  });

  it('clears the flash after 5 s', async () => {
    const store = await setup();
    typeWord(store, missGuess(store));
    store.enter();
    expect(store.flash().size).toBeGreaterThan(0);
    vi.advanceTimersByTime(FLASH_MS - 1);
    expect(store.flash().size).toBeGreaterThan(0);
    vi.advanceTimersByTime(1);
    expect(store.flash().size).toBe(0);
  });

  it('clears the flash on the first typed letter', async () => {
    const store = await setup();
    typeWord(store, missGuess(store));
    store.enter();
    expect(store.flash().size).toBeGreaterThan(0);
    store.type('A');
    expect(store.flash().size).toBe(0);
    expect(store.draft()).toBe('a');
  });

  it('highlights a letter until the next action', async () => {
    const store = await setup();
    for (const act of [() => store.type('a'), () => store.back(), () => store.enter(), () => store.switchMode('weekly')]) {
      store.inspect('e');
      expect(store.highlight()).toBe('e');
      act();
      expect(store.highlight()).toBeNull();
    }
  });

  it('rejects an invalid guess with a message and keeps the lives', async () => {
    const store = await setup();
    typeWord(store, 'zzzzz');
    store.enter();
    expect(store.message()).toBe('unknown');
    expect(store.game()!.lives).toBe(10);
    expect(store.draft()).toBe('zzzzz');
    vi.advanceTimersByTime(MESSAGE_MS);
    expect(store.message()).toBeNull();

    store.back();
    store.enter();
    expect(store.message()).toBe('short');
  });

  it('caps the draft at 5 letters and normalises diacritics', async () => {
    const store = await setup();
    typeWord(store, 'ȚARĂȘX');
    expect(store.draft()).toBe('taras');
  });

  it('keeps Daily progress when switching to Free and back', async () => {
    const store = await setup();
    typeWord(store, 'carte');
    store.enter();
    typeWord(store, 'radar');
    store.enter();
    const daily = store.game();
    expect(daily!.guesses).toEqual(['carte', 'radar']);

    store.switchMode('free');
    expect(store.game()).toBeNull(); // no Free game yet
    store.newFree('full');
    expect(store.game()!.puzzle.layout).toBe('full');
    typeWord(store, store.game()!.puzzle.rows[0]);
    store.enter();

    store.switchMode('daily');
    expect(store.game()).toEqual(daily);
  });

  it('reports the next puzzle time for scheduled modes only', async () => {
    const store = await setup();
    expect(store.nextPuzzleAt()).toBe(new Date(2026, 11, 14).getTime());
    store.switchMode('weekly');
    expect(store.nextPuzzleAt()).toBe(new Date(2026, 11, 14).getTime());
    store.switchMode('free');
    expect(store.nextPuzzleAt()).toBeNull();
  });
});
