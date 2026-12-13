import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Short-lived message (rejected guess); announced to screen readers. */
@Component({
  selector: 'app-toast',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'status', 'aria-live': 'polite' },
  template: `@if (text(); as t) { <span class="toast">{{ t }}</span> }`,
  styles: `
    :host { position: fixed; top: 72px; left: 0; right: 0; display: flex; justify-content: center; pointer-events: none; z-index: 10; }
    .toast { background: var(--fg); color: var(--bg); padding: 8px 14px; border-radius: 8px; font-weight: 600; }
  `,
})
export class ToastComponent {
  readonly text = input<string | null>(null);
}
