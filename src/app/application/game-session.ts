import { applyGuess, type GameState, type GuessOutcome } from '../domain/game';
import { normalizeInput } from '../domain/letters';
import type { Mode } from '../domain/rules';

export type RejectReason = 'short' | 'unknown' | 'over';
export type SubmitResult = { ok: true; outcome: GuessOutcome } | { ok: false; reason: RejectReason };

/** One playable game: validates guesses, advances the state, saves after every accepted guess. */
export class GameSession {
  private current: GameState;

  constructor(
    readonly mode: Mode,
    initial: GameState,
    private readonly dictionary: ReadonlySet<string>,
    private readonly persist: (state: GameState) => void,
  ) {
    this.current = initial;
  }

  get state(): GameState {
    return this.current;
  }

  submit(input: string): SubmitResult {
    if (this.current.outcome !== 'playing') return { ok: false, reason: 'over' };
    const word = normalizeInput(input);
    if (word.length < 5) return { ok: false, reason: 'short' };
    if (!this.dictionary.has(word)) return { ok: false, reason: 'unknown' };

    const outcome = applyGuess(this.current, word);
    this.current = outcome.state;
    this.persist(outcome.state);
    return { ok: true, outcome };
  }
}
