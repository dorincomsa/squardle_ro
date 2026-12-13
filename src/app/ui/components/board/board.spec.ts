import { TestBed } from '@angular/core/testing';
import { FULL, SMALL } from '../../../../testing/fixtures';
import { newGame } from '../../../domain/game';
import type { Puzzle } from '../../../domain/puzzle';
import { toBoardView } from '../../view-model';
import { BoardComponent } from './board';

async function render(p: Puzzle): Promise<HTMLElement> {
  const fixture = TestBed.createComponent(BoardComponent);
  fixture.componentRef.setInput('board', toBoardView(newGame(p), '', new Map()));
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('BoardComponent', () => {
  it('renders 21 letter cells and 4 blanks for the small layout', async () => {
    const el = await render(SMALL);
    expect(el.querySelectorAll('app-cell').length).toBe(25);
    expect(el.querySelectorAll('app-cell:not(.blank)').length).toBe(21);
  });

  it('renders 25 letter cells for the full layout', async () => {
    const el = await render(FULL);
    expect(el.querySelectorAll('app-cell:not(.blank)').length).toBe(25);
  });
});
