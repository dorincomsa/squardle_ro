import { TestBed } from '@angular/core/testing';
import { KeyboardComponent } from './keyboard';

describe('KeyboardComponent', () => {
  it('emits letters, enter and back, and colours the keys', async () => {
    const fixture = TestBed.createComponent(KeyboardComponent);
    fixture.componentRef.setInput('colors', new Map([['z', 'black'], ['e', 'orange'], ['a', 'white']]));
    const keys: string[] = [];
    fixture.componentInstance.key.subscribe((k) => keys.push(k));
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const buttons = [...el.querySelectorAll('button')];
    expect(buttons.length).toBe(28);
    const press = (label: string) => buttons.find((b) => b.textContent!.trim() === label)!.click();
    press('t');
    press('Enter');
    press('⌫');
    expect(keys).toEqual(['t', 'enter', 'back']);
    const colored = buttons.filter((b) => b.className.startsWith('st-')).map((b) => `${b.textContent}:${b.className}`);
    expect(colored).toEqual(['e:st-orange', 'a:st-white', 'z:st-black']);
  });
});
