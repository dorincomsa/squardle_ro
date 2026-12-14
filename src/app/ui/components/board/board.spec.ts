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

  it('places the cells past the arrow strips and points at the active row and column', async () => {
    const fixture = TestBed.createComponent(BoardComponent);
    fixture.componentRef.setInput('board', toBoardView({ ...newGame(FULL), slot: 2 }, '', new Map()));
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const cells = [...el.querySelectorAll<HTMLElement>('app-cell')];
    expect([cells[0], cells[24]].map((c) => c.style.gridArea)).toEqual(['2 / 2', '6 / 6']);
    expect(el.querySelector<HTMLElement>('.mark.row')!.style.gridArea).toBe('4 / 1');
    expect(el.querySelector<HTMLElement>('.mark.col')!.style.gridArea).toBe('1 / 4');

    fixture.componentRef.setInput('board', toBoardView({ ...newGame(FULL), outcome: 'won' }, '', new Map()));
    await fixture.whenStable();
    expect(el.querySelectorAll('.mark').length).toBe(0);
  });

  it('moves note mode on at the press of a right mouse button, once; a long press (contextmenu alone) too', async () => {
    const fixture = TestBed.createComponent(BoardComponent);
    fixture.componentRef.setInput('board', toBoardView(newGame(SMALL), '', new Map()));
    await fixture.whenStable();
    const notes: number[] = [];
    fixture.componentInstance.note.subscribe((c) => notes.push(c));
    const cell = (fixture.nativeElement as HTMLElement).querySelectorAll('app-cell')[11];
    const menu = () => new MouseEvent('contextmenu', { bubbles: true, cancelable: true });

    cell.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 2, pointerType: 'mouse' }));
    expect(notes).toEqual([11]); // on press, before the menu event
    const afterPress = menu();
    cell.dispatchEvent(afterPress);
    expect(notes).toEqual([11]);
    expect(afterPress.defaultPrevented).toBe(true);

    cell.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse' }));
    expect(notes).toEqual([11]); // a left press is not a note
    cell.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'touch' }));
    cell.dispatchEvent(menu()); // long press
    expect(notes).toEqual([11, 11]);
  });

  it('renders 25 letter cells for the full layout', async () => {
    const el = await render(FULL);
    expect(el.querySelectorAll('app-cell:not(.blank)').length).toBe(25);
  });
});
