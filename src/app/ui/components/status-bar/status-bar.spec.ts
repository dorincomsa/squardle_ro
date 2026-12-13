import { TestBed } from '@angular/core/testing';
import { provideTestGame } from '../../../../testing/game-providers';
import { GameStore } from '../../game.store';
import { S } from '../../strings.ro';
import { ModeTabsComponent } from '../mode-tabs/mode-tabs';
import { ToastComponent } from '../toast/toast';
import { StatusBarComponent } from './status-bar';

describe('StatusBarComponent', () => {
  it('shows the period label of the current mode', async () => {
    TestBed.configureTestingModule({ providers: provideTestGame() });
    const store = TestBed.inject(GameStore);
    await store.init();
    const fixture = TestBed.createComponent(StatusBarComponent);
    const sync = async () => {
      fixture.componentRef.setInput('label', S.period(store.mode(), store.periodId(), store.game()!.puzzle.layout));
      await fixture.whenStable();
    };
    const el = fixture.nativeElement as HTMLElement;
    await sync();
    expect(el.querySelector('.label')!.textContent).toBe('13.12.2026');

    store.switchMode('weekly');
    await sync();
    expect(el.querySelector('.label')!.textContent).toBe('Săptămâna 50, 2026');
  });

  it('emits help, and new game only when allowed', async () => {
    const fixture = TestBed.createComponent(StatusBarComponent);
    fixture.componentRef.setInput('label', '');
    const actions: string[] = [];
    fixture.componentInstance.action.subscribe((a) => actions.push(a));
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('button').length).toBe(1);
    fixture.componentRef.setInput('canStartNew', true);
    await fixture.whenStable();
    el.querySelectorAll('button').forEach((b) => b.click());
    expect(actions).toEqual(['new', 'help']);
  });
});

describe('ModeTabsComponent', () => {
  it('marks the current mode and emits the chosen one', async () => {
    const fixture = TestBed.createComponent(ModeTabsComponent);
    fixture.componentRef.setInput('mode', 'daily');
    const chosen: string[] = [];
    fixture.componentInstance.select.subscribe((m) => chosen.push(m));
    await fixture.whenStable();
    const tabs = [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')];
    expect(tabs.map((t) => t.textContent!.trim())).toEqual(['Zilnic', 'Săptămânal', 'Liber']);
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    tabs[2].click();
    tabs[1].click();
    expect(chosen).toEqual(['free', 'weekly']);
  });
});

describe('ToastComponent', () => {
  it('shows the text only when there is one', async () => {
    const fixture = TestBed.createComponent(ToastComponent);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent!.trim()).toBe('');
    fixture.componentRef.setInput('text', S.reject.unknown);
    await fixture.whenStable();
    expect(el.textContent!.trim()).toBe(S.reject.unknown);
  });
});
