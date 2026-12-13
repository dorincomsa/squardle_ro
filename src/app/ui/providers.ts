import { InjectionToken, type Provider } from '@angular/core';
import type { Clock, KeyValueStore, SeedSource, WordSource } from '../application/ports';

export const KEY_VALUE_STORE = new InjectionToken<KeyValueStore>('KeyValueStore');
export const CLOCK = new InjectionToken<Clock>('Clock');
export const SEED_SOURCE = new InjectionToken<SeedSource>('SeedSource');
export const WORD_SOURCE = new InjectionToken<WordSource>('WordSource');

export interface GameAdapters {
  readonly store: KeyValueStore;
  readonly clock: Clock;
  readonly seeds: SeedSource;
  readonly words: WordSource;
}

/** Binds the ports; the composition root (app.config.ts) or a test supplies the adapters. */
export function provideGame(a: GameAdapters): Provider[] {
  return [
    { provide: KEY_VALUE_STORE, useValue: a.store },
    { provide: CLOCK, useValue: a.clock },
    { provide: SEED_SOURCE, useValue: a.seeds },
    { provide: WORD_SOURCE, useValue: a.words },
  ];
}
