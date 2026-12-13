import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { cryptoSeed, fetchWords, systemClock } from './infrastructure/browser';
import { LocalStore } from './infrastructure/local-store';
import { provideGame } from './ui/providers';

/** Composition root: binds the infrastructure adapters to the ports. */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideGame({ store: new LocalStore(), clock: systemClock, seeds: cryptoSeed, words: fetchWords() }),
  ],
};
