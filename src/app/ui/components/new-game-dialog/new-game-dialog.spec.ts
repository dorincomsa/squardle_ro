import { TestBed } from '@angular/core/testing';
import { HelpDialogComponent } from '../help-dialog/help-dialog';
import { NewGameDialogComponent } from './new-game-dialog';

async function setup(unfinished: boolean) {
  const fixture = TestBed.createComponent(NewGameDialogComponent);
  fixture.componentRef.setInput('unfinished', unfinished);
  const started: string[] = [];
  fixture.componentInstance.start.subscribe((l) => started.push(l));
  await fixture.whenStable();
  fixture.componentInstance.open();
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const click = async (text: string) => {
    [...el.querySelectorAll('button')].find((b) => b.textContent!.includes(text))!.click();
    await fixture.whenStable();
  };
  return { el, started, click, dialog: el.querySelector('dialog')! };
}

describe('NewGameDialogComponent', () => {
  it('starts right away when nothing would be abandoned', async () => {
    const { started, click, dialog } = await setup(false);
    expect(dialog.open).toBe(true);
    await click('Grilă mare');
    expect(started).toEqual(['full']);
    expect(dialog.open).toBe(false);
  });

  it('asks before abandoning an unfinished game', async () => {
    const { el, started, click, dialog } = await setup(true);
    await click('Grilă mică');
    expect(started).toEqual([]);
    expect(el.querySelector('.confirm')).not.toBeNull();

    await click('Anulează');
    expect(started).toEqual([]);
    expect(el.querySelector('.confirm')).toBeNull();

    await click('Grilă mică');
    await click('Abandonează');
    expect(started).toEqual(['small']);
    expect(dialog.open).toBe(false);
  });
});

describe('HelpDialogComponent', () => {
  it('explains all six colours', async () => {
    const fixture = TestBed.createComponent(HelpDialogComponent);
    await fixture.whenStable();
    fixture.componentInstance.open();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('dialog')!.open).toBe(true);
    expect(el.querySelectorAll('li .chip').length).toBe(6);
  });
});
