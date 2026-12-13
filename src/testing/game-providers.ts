import type { Provider } from '@angular/core';
import { provideGame } from '../app/ui/providers';
import { FakeClock, FakeSeeds, FakeStore } from './fakes';
import { ANSWERS, WORDS } from './words';

/** Sunday 13 Dec 2026, 10:00 local. */
export const TEST_NOW = new Date(2026, 11, 13, 10, 0);

/** Game providers over in-memory fakes and the real word lists. */
export function provideTestGame(store = new FakeStore(), now = TEST_NOW): Provider[] {
  const lists = { answers: ANSWERS.join('\n'), dictionary: WORDS.join('\n') };
  return provideGame({ store, clock: new FakeClock(now), seeds: new FakeSeeds(), words: { load: async () => lists } });
}
