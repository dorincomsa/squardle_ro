import { LocalStore } from './local-store';

/** Minimal Storage stub; `failOn` names the method that throws. */
function stubStorage(failOn?: 'getItem' | 'setItem'): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    key: (i: number) => [...data.keys()][i] ?? null,
    getItem: (k: string) => {
      if (failOn === 'getItem') throw new Error('blocked');
      return data.get(k) ?? null;
    },
    setItem: (k: string, v: string) => {
      if (failOn === 'setItem') throw new DOMException('full', 'QuotaExceededError');
      data.set(k, v);
    },
    removeItem: (k: string) => void data.delete(k),
    clear: () => data.clear(),
  };
}

describe('LocalStore', () => {
  it('reads, writes, lists and removes through Web Storage', () => {
    const store = new LocalStore(stubStorage());
    store.set('a', '1');
    store.set('b', '2');
    expect(store.get('a')).toBe('1');
    expect(store.keys().sort()).toEqual(['a', 'b']);
    store.remove('a');
    expect(store.get('a')).toBeNull();
    expect(store.inMemory).toBe(false);
  });

  it('falls back to memory when getItem throws', () => {
    const store = new LocalStore(stubStorage('getItem'));
    expect(store.get('a')).toBeNull();
    expect(store.inMemory).toBe(true);
    store.set('a', '1');
    expect(store.get('a')).toBe('1');
  });

  it('falls back to memory when setItem throws (e.g. quota)', () => {
    const store = new LocalStore(stubStorage('setItem'));
    store.set('a', '1');
    expect(store.inMemory).toBe(true);
    expect(store.get('a')).toBe('1');
    expect(store.keys()).toEqual(['a']);
  });

  it('uses memory when no storage exists at all', () => {
    const store = new LocalStore(null);
    store.set('k', 'v');
    expect(store.get('k')).toBe('v');
  });
});
