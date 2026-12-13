import { FakeClock, FakeSeeds, FakeStore } from '../../testing/fakes';
import { ANSWERS, WORDS } from '../../testing/words';
import { allWords } from '../domain/puzzle';
import { GameService } from './game-service';

const LIST = ANSWERS.join('\n');
const DICTIONARY = WORDS.join('\n');
const DAY = new Date(2026, 11, 13, 10, 0); // Sunday 13 Dec 2026
const NEXT_DAY = new Date(2026, 11, 14, 10, 0);

function setup(now = DAY, store = new FakeStore()) {
  const clock = new FakeClock(now);
  const service = new GameService({ store, clock, seeds: new FakeSeeds(), prefix: 'joc' });
  service.init(LIST, DICTIONARY);
  return { service, store, clock };
}

/** Plays the board's own answers in slot order until the game ends. */
function finish(session: ReturnType<GameService['open']>): void {
  const p = session.state.puzzle;
  for (let i = 0; i < 40 && session.state.outcome === 'playing'; i++) {
    const [row, col] = [p.rows[session.state.slot], p.cols[session.state.slot]];
    const rowDone = session.state.solved[session.state.slot];
    session.submit(rowDone ? col : row);
  }
}

describe('GameService', () => {
  it('opens the same Daily board for the same day, and a different one the next day', () => {
    const a = setup().service.open('daily').state.puzzle;
    const b = setup().service.open('daily').state.puzzle;
    const c = setup(NEXT_DAY).service.open('daily').state.puzzle;
    expect(a).toEqual(b);
    expect(c).not.toEqual(a);
  });

  it('resumes progress after a reload within the period', () => {
    const { service, store } = setup();
    const daily = service.open('daily');
    daily.submit(daily.state.puzzle.rows[0]);
    daily.submit('zzzzz'); // rejected, not saved
    const again = setup(DAY, store).service.open('daily');
    expect(again.state).toEqual(daily.state);
  });

  it('shows a finished Daily as finished on reopening', () => {
    const { service, store } = setup();
    finish(service.open('daily'));
    const again = setup(DAY, store).service.open('daily');
    expect(again.state.outcome).toBe('won');
    expect(again.submit(again.state.puzzle.rows[0])).toEqual({ ok: false, reason: 'over' });
  });

  it("ignores yesterday's save and starts fresh with 10 lives", () => {
    const { service, store } = setup();
    service.open('daily').submit('carte');
    const today = setup(NEXT_DAY, store).service.open('daily');
    expect(today.state.guesses).toEqual([]);
    expect(today.state.lives).toBe(10);
    expect([...store.data.keys()].filter((k) => k.includes(':daily:'))).toEqual([]);
  });

  it('keeps Daily, Weekly and Free games independent', () => {
    const { service } = setup();
    const daily = service.open('daily');
    daily.submit(daily.state.puzzle.rows[0]);
    const free = service.startFree('small');
    free.submit(free.state.puzzle.rows[0]);
    expect(service.open('daily').state).toEqual(daily.state);
    expect(service.open('weekly').state.guesses).toEqual([]);
  });

  it('builds Free boards that avoid today’s Daily and Weekly answers', () => {
    const { service } = setup();
    const spoilers = new Set([
      ...allWords(service.open('daily').state.puzzle),
      ...allWords(service.open('weekly').state.puzzle),
    ]);
    for (const layout of ['small', 'full', 'small', 'full'] as const) {
      const p = service.startFree(layout).state.puzzle;
      expect(p.layout).toBe(layout);
      for (const w of allWords(p)) expect(spoilers.has(w)).toBe(false);
    }
  });

  it('resumes the same Free board on another day', () => {
    const { service, store } = setup();
    expect(service.resumeFree()).toBeNull();
    const free = service.startFree('full');
    free.submit(free.state.puzzle.cols[0]);
    const later = setup(NEXT_DAY, store).service.resumeFree();
    expect(later?.state).toEqual(free.state);
  });

  it('accepts any dictionary word as a guess but builds boards only from answers', () => {
    const rare = WORDS.find((w) => !ANSWERS.includes(w))!;
    const { service } = setup();
    const daily = service.open('daily');
    expect(daily.submit(rare).ok).toBe(true);
    for (const layout of ['small', 'full', 'small', 'full'] as const) {
      for (const w of allWords(service.startFree(layout).state.puzzle)) expect(ANSWERS).toContain(w);
    }
  });

  it('labels periods by local date and ISO week', () => {
    const { service } = setup();
    expect(service.periodId('daily')).toBe('2026-12-13');
    expect(service.periodId('weekly')).toBe('2026-W50');
  });
});
