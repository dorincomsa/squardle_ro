import { TestBed } from '@angular/core/testing';
import { FULL, SMALL } from '../../../../testing/fixtures';
import { type GameState, replay } from '../../../domain/game';
import { ResultPanelComponent } from './result-panel';

async function render(game: GameState, nextAt: number | null) {
  const fixture = TestBed.createComponent(ResultPanelComponent);
  fixture.componentRef.setInput('game', game);
  fixture.componentRef.setInput('nextAt', nextAt);
  await fixture.whenStable();
  return { fixture, el: fixture.nativeElement as HTMLElement };
}

describe('ResultPanelComponent', () => {
  afterEach(() => vi.useRealTimers());

  it('summarises a win with guesses, lives and a countdown', async () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 13, 22, 0, 0), toFake: ['Date', 'setInterval', 'clearInterval'] });
    // one miss (slot 1), then each answer as its slot comes round: 7 guesses, 10 − 7 + 6 = 9 lives
    const game = replay(SMALL, ['tunel', 'budai', 'tarot', 'carte', 'radar', 'edict', 'cabat']);
    expect(game.outcome).toBe('won');
    const { el, fixture } = await render(game, new Date(2026, 11, 14).getTime());
    expect(el.querySelector('h2')!.textContent).toBe('Ai câștigat!');
    expect(el.textContent).toContain('Încercări: 7');
    expect(el.textContent).toContain('Vieți rămase: 9');
    expect(el.querySelector('.next')!.textContent).toBe('Următorul joc în 2:00:00');
    vi.advanceTimersByTime(61_000);
    await fixture.whenStable();
    expect(el.querySelector('.next')!.textContent).toBe('Următorul joc în 1:58:59');
    expect(el.querySelector('button')).toBeNull();
  });

  it('summarises a loss and offers a new game in Free mode', async () => {
    const game = replay(FULL, Array(10).fill('tunel'));
    const { el, fixture } = await render(game, null);
    expect(el.querySelector('h2')!.textContent).toBe('Ai pierdut');
    expect(el.textContent).toContain('Încercări: 10');
    expect(el.textContent).toContain('Vieți rămase: 0');
    expect(el.querySelector('.note')).not.toBeNull();
    let clicked = 0;
    fixture.componentInstance.newGame.subscribe(() => clicked++);
    el.querySelector('button')!.click();
    expect(clicked).toBe(1);
  });
});
