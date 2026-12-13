import { TestBed } from '@angular/core/testing';
import type { CellView } from '../../view-model';
import { CellComponent } from './cell';
import globalCss from '../../../../styles.css' with { loader: 'text' };

const base: CellView = {
  cell: 0, blank: false, letter: null, status: null, arrowsH: 0, arrowsV: 0, ring: [], active: false, revealed: false,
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
      { letter: 'e', status: 'yellow' as const, box: 1 },
      { letter: 's', status: 'black' as const, box: 4 },
      { letter: 'o', status: 'white' as const, box: 11 },
    ];
    const style = Object.assign(document.createElement('style'), { textContent: globalCss });
    document.head.append(style);
    const el = await render({ ...base, ring });
    const boxes = [...el.querySelectorAll<HTMLElement>('.box')];
    expect(boxes.map((b) => b.textContent)).toEqual(['e', 's', 'o']);
    expect(boxes.map((b) => b.className)).toEqual(['box st-yellow', 'box st-black', 'box st-white']);
    // box 1 = top row, 2nd column; box 4 = right column, 2nd row; box 11 = left column, 2nd row
    expect(boxes.map((b) => b.style.gridArea)).toEqual(['1 / 2', '2 / 4', '2 / 1']);
    const border = (b: HTMLElement) => getComputedStyle(b).borderTopStyle;
    expect(boxes.map(border)).toEqual(['none', 'solid', 'solid']);
    style.remove();
  });

  it('renders nothing inside a blank cell', async () => {
    const el = await render({ ...base, blank: true });
    expect(el.classList).toContain('blank');
    expect(el.children.length).toBe(0);
  });
});
