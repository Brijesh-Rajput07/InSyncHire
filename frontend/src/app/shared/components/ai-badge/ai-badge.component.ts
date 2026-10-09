import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-ai-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span
      class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-[var(--surface-elevated)] border border-[var(--ai)] text-[var(--ai)] shadow-[0_0_8px_var(--ai-glow)] select-none"
    >
      <span class="ai-glyph" aria-hidden="true">✦</span>
      <ng-content></ng-content>
    </span>
  `,
  styles: [
    `
      :host {
        display: inline-flex;
      }
    `,
  ],
})
export class AiBadgeComponent {
  glow = input<boolean>(true);
}
