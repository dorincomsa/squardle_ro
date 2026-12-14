import { TestBed } from '@angular/core/testing';
import type { CellView } from '../../view-model';
import { CellComponent } from './cell';
import globalCss from '../../../../styles.css' with { loader: 'text' };

const base: CellView = {
  cell: 0, blank: false, letter: null, status: null, arrowsH: 0, arrowsV: 0, ring: [], active: false, revealed: false, found: false,
  note: null, noting: null,
};

async function render(view: CellView): Promise<HTMLElement> {
  const fixture = TestBed.createComponent(CellComponent);
  fixture.componentRef.setInput('view', view);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

const count = (el: HTMLElement, glyph: string) => (el.textContent!.match(new RegExp(glyph, 'g')) ?? []).length;

describe('CellComponent', () => {
  it('renders 2 + 2 + 1 + 1 arrows for orange with counts 2/1', async () => {
    const el = await render({ ...base, letter: 'a', status: 'orange', arrowsH: 2, arrowsV: 1 });
    expect(el.classList).toContain('st-orange');
    expect([count(el, '◀'), count(el, '▶'), count(el, '▲'), count(el, '▼')]).toEqual([2, 2, 1, 1]);
    expect(el.querySelector('.letter')!.textContent).toBe('a');
  });

  it('shows no arrows when the counts are zero', async () => {
    const el = await render({ ...base, letter: 'b', status: 'white' });
    expect(el.querySelectorAll('.arr').length).toBe(0);
  });

  it('draws the ring with status boxes; white and black boxes have borders', async () => {
    const ring = [
      { letter: 'e', status: 'yellow' as const, box: 1, arrowsH: 0, arrowsV: 0, highlight: false },
      { letter: 's', status: 'black' as const, box: 4, arrowsH: 0, arrowsV: 0, highlight: true },
      { letter: 'o', status: 'white' as const, box: 11, arrowsH: 0, arrowsV: 0, highlight: false },
    ];
    const style = Object.assign(document.createElement('style'), { textContent: globalCss });
    document.head.append(style);
    const el = await render({ ...base, ring });
    const boxes = [...el.querySelectorAll<HTMLElement>('.box')];
    expect(boxes.map((b) => b.textContent)).toEqual(['e', 's', 'o']);
    expect(boxes.map((b) => b.className)).toEqual(['box st-yellow', 'box st-black hl', 'box st-white']);
    // box 1 = top row, 2nd column; box 4 = right column, 2nd row; box 11 = left column, 2nd row
    expect(boxes.map((b) => b.style.gridArea)).toEqual(['1 / 2', '2 / 4', '2 / 1']);
    const border = (b: HTMLElement) => getComputedStyle(b).borderTopStyle;
    expect(boxes.map(border)).toEqual(['none', 'solid', 'solid']);
    style.remove();
  });

  it('keeps the arrows on a ring box, against its edges', async () => {
    const ring = [
      { letter: 'a', status: 'orange' as const, box: 0, arrowsH: 2, arrowsV: 1, highlight: false },
      { letter: 'b', status: 'white' as const, box: 1, arrowsH: 0, arrowsV: 0, highlight: false },
    ];
    const el = await render({ ...base, ring });
    const [orange, white] = [...el.querySelectorAll<HTMLElement>('.box')];
    const n = (side: string) => orange.querySelectorAll(`.edge.${side} i`).length;
    expect([n('w'), n('e'), n('n'), n('s')]).toEqual([2, 2, 1, 1]);
    expect(orange.textContent).toBe('a');
    expect(white.querySelectorAll('.edge').length).toBe(0);
    const edge = (side: string) => getComputedStyle(orange.querySelector(`.edge.${side}`)!);
    expect([edge('n').top, edge('s').bottom, edge('w').left, edge('e').right]).toEqual(['0px', '0px', '0px', '0px']);
  });

  it('draws a found letter smaller and at half opacity', async () => {
    const letter = async (view: CellView) => getComputedStyle((await render(view)).querySelector('.letter')!);
    const typed = await letter({ ...base, letter: 'a', status: 'green' });
    const found = await letter({ ...base, letter: 'a', status: 'green', found: true });
    expect(found.opacity).toBe('0.5');
    expect(typed.opacity).not.toBe('0.5');
    expect(found.fontSize).not.toBe(typed.fontSize);
  });

  it('draws a note as a circle behind the letter, and frames the note target', async () => {
    const known = await render({ ...base, letter: 'a', note: 'known', noting: 'known' });
    expect(known.classList).toContain('note-known');
    expect(known.classList).toContain('noting-known');
    expect(known.querySelector('.note')).not.toBeNull();
    expect(known.getAttribute('aria-label')).toContain('a');
    const guess = await render({ ...base, letter: 'b', note: 'guess' });
    expect(guess.classList).toContain('note-guess');
    expect(guess.classList).not.toContain('noting-guess');
    expect((await render({ ...base, letter: 'c' })).querySelector('.note')).toBeNull();
  });

  it('draws a note letter at half opacity, and other letters opaque', async () => {
    const opacity = async (view: CellView) => getComputedStyle((await render(view)).querySelector('.letter')!).opacity;
    expect(await opacity({ ...base, letter: 'a', note: 'guess' })).toBe('0.5');
    expect(await opacity({ ...base, letter: 'a', note: 'known' })).toBe('0.5');
    expect(await opacity({ ...base, letter: 'a' })).not.toBe('0.5');
  });

  it('renders nothing inside a blank cell', async () => {
    const el = await render({ ...base, blank: true });
    expect(el.classList).toContain('blank');
    expect(el.children.length).toBe(0);
  });
});
