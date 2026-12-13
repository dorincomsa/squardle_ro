import type { Clock, KeyValueStore, SeedSource } from '../app/application/ports';

/** In-memory KeyValueStore; `failing` makes every call throw like a blocked localStorage. */
export class FakeStore implements KeyValueStore {
  readonly data = new Map<string, string>();
  failing = false;

  get(key: string): string | null {
    this.check();
    return this.data.get(key) ?? null;
  }
  set(key: string, value: string): void {
    this.check();
    this.data.set(key, value);
  }
  remove(key: string): void {
    this.check();
    this.data.delete(key);
  }
  keys(): string[] {
    this.check();
    return [...this.data.keys()];
  }
  private check(): void {
    if (this.failing) throw new Error('storage unavailable');
  }
}

export class FakeClock implements Clock {
  constructor(public current: Date) {}
  now(): Date {
    return this.current;
  }
}

export class FakeSeeds implements SeedSource {
  private n = 0;
  next(): number {
    return (this.n += 7919);
  }
}
