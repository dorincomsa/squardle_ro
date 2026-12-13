import { SMALL } from '../../testing/fixtures';
import { WORDS } from '../../testing/words';
import { type GameState, newGame } from '../domain/game';
import { GameSession } from './game-session';

const dictionary = new Set(WORDS);

describe('GameSession', () => {
  let saved: GameState[];
  let session: GameSession;

  beforeEach(() => {
    saved = [];
    session = new GameSession('daily', newGame(SMALL), dictionary, (s) => saved.push(s));
  });

  it('rejects a too-short guess without cost, change or save', () => {
    const before = session.state;
    expect(session.submit('cart')).toEqual({ ok: false, reason: 'short' });
    expect(session.state).toBe(before);
    expect(saved).toEqual([]);
  });

  it('rejects a word that is not in the list', () => {
    expect(session.submit('zzzzz')).toEqual({ ok: false, reason: 'unknown' });
    expect(session.state.lives).toBe(10);
    expect(saved).toEqual([]);
  });

  it('accepts a valid guess, normalising diacritics, and saves it', () => {
    const result = session.submit('CĂRTE'); // → carte
    expect(result.ok).toBe(true);
    expect(session.state.guesses).toEqual(['carte']);
    expect(saved).toEqual([session.state]);
  });

  it('refuses guesses once the game is over', () => {
    for (const w of ['carte', 'budai', 'tarot', 'cabat', 'radar', 'edict']) session.submit(w);
    expect(session.state.outcome).toBe('won');
    expect(session.submit('carte')).toEqual({ ok: false, reason: 'over' });
    expect(saved.length).toBe(6);
  });
});
