import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-kbd',
  standalone: true,
  imports: [CommonModule],
  template: `
    <kbd
      class="inline-flex items-center justify-center px-1.5 py-0.5 text-[11px] font-mono font-medium rounded bg-[var(--surface-card)] border border-[var(--border)] text-[var(--text-secondary)] shadow-sm select-none"
    >
      <ng-content></ng-content>
    </kbd>
  `,
  styles: [
    `
      :host {
        display: inline-flex;
      }
    `,
  ],
})
export class KbdComponent {}
