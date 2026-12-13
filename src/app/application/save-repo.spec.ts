import { FakeStore } from '../../testing/fakes';
import { FULL, SMALL } from '../../testing/fixtures';
import { SaveRepo } from './save-repo';

describe('SaveRepo', () => {
  let store: FakeStore;
  let repo: SaveRepo;

  beforeEach(() => {
    store = new FakeStore();
    repo = new SaveRepo(store, 'joc', 'h1');
  });

  it('round-trips Daily/Weekly guesses under versioned keys', () => {
    const key = repo.key('daily', '2026-12-13');
    expect(key).toMatch(/^joc:v1:\d+:h1:daily:2026-12-13$/);
    expect(repo.loadGuesses(key)).toEqual([]);
    repo.saveGuesses(key, ['carte', 'radar']);
    expect(repo.loadGuesses(key)).toEqual(['carte', 'radar']);
  });

  it('restores a Free board identically, whatever the day', () => {
    repo.saveFree({ puzzle: FULL, guesses: ['abace'] });
    const tomorrow = new SaveRepo(store, 'joc', 'h1');
    expect(tomorrow.loadFree()).toEqual({ puzzle: FULL, guesses: ['abace'] });
  });

  it('removes stale saves of the same mode only', () => {
    const today = repo.key('daily', '2026-12-13');
    const yesterday = repo.key('daily', '2026-12-12');
    const oldList = new SaveRepo(store, 'joc', 'h0').key('daily', '2026-12-13');
    const week = repo.key('weekly', '2026-W50');
    [today, yesterday, oldList, week].forEach((k) => repo.saveGuesses(k, ['carte']));
    repo.saveFree({ puzzle: SMALL, guesses: [] });
    repo.cleanup('daily', today);
    expect([...store.data.keys()].sort()).toEqual([today, 'joc:v1:free', week].sort());
  });

  it('ignores corrupt or malformed entries', () => {
    const key = repo.key('weekly', '2026-W50');
    store.data.set(key, '{not json');
    expect(repo.loadGuesses(key)).toEqual([]);
    store.data.set('joc:v1:free', JSON.stringify({ puzzle: { layout: 'huge' }, guesses: [] }));
    expect(repo.loadFree()).toBeNull();
  });

  it('caches boards and prunes old periods and old versions', () => {
    repo.boardCache.set('daily/5', SMALL);
    repo.boardCache.set('daily/70', SMALL);
    repo.boardCache.set('weekly/1', FULL);
    new SaveRepo(store, 'joc', 'h0').boardCache.set('daily/70', SMALL);
    expect(repo.boardCache.get('daily/5')).toEqual(SMALL);
    repo.pruneCache('daily', 64);
    expect(repo.boardCache.get('daily/5')).toBeUndefined();
    expect(repo.boardCache.get('daily/70')).toEqual(SMALL);
    expect(repo.boardCache.get('weekly/1')).toEqual(FULL);
    expect([...store.data.keys()].filter((k) => k.includes(':h0:'))).toEqual([]);
  });

  it('keeps working when storage throws', () => {
    store.failing = true;
    const key = repo.key('daily', '2026-12-13');
    expect(() => repo.saveGuesses(key, ['carte'])).not.toThrow();
    expect(repo.loadGuesses(key)).toEqual([]);
    expect(repo.loadFree()).toBeNull();
    expect(() => repo.cleanup('daily', key)).not.toThrow();
    expect(() => repo.pruneCache('daily', 0)).not.toThrow();
    expect(repo.boardCache.get('daily/1')).toBeUndefined();
  });
});
