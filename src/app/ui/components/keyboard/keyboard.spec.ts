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

  it('emits a right-clicked letter as inspect, without the browser menu, and marks its key', async () => {
    const fixture = TestBed.createComponent(KeyboardComponent);
    fixture.componentRef.setInput('colors', new Map([['e', 'orange']]));
    const inspected: string[] = [];
    const keys: string[] = [];
    fixture.componentInstance.inspect.subscribe((k) => inspected.push(k));
    fixture.componentInstance.key.subscribe((k) => keys.push(k));
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const button = (label: string) => [...el.querySelectorAll('button')].find((b) => b.textContent!.trim() === label)!;
    const menu = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    let reachedDocument = false;
    const onDoc = () => (reachedDocument = true);
    document.addEventListener('contextmenu', onDoc);
    button('e').dispatchEvent(menu);
    document.removeEventListener('contextmenu', onDoc);
    expect(inspected).toEqual(['e']);
    expect(keys).toEqual([]);
    expect(menu.defaultPrevented).toBe(true);
    expect(reachedDocument).toBe(false);

    fixture.componentRef.setInput('highlight', 'e');
    await fixture.whenStable();
    expect(button('e').className.split(' ').sort()).toEqual(['hl', 'st-orange']);
    expect(el.querySelectorAll('button.hl').length).toBe(1);
  });
});
