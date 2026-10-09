import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-dev-nav',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    @if (mode() === 'desktop') {
      <a
        routerLink="/dev/styleguide"
        class="inline-flex items-center px-3 py-2 rounded-md hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors min-h-[36px]"
      >
        Design System
      </a>
      <a
        routerLink="/dev/brand"
        class="inline-flex items-center px-3 py-2 rounded-md hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors text-[var(--ai)] font-medium min-h-[36px]"
      >
        ✦ Brand
      </a>
    } @else {
      <a
        routerLink="/dev/styleguide"
        (click)="closeDrawer.emit()"
        class="flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] min-h-[44px]"
      >
        Design System
      </a>
      <a
        routerLink="/dev/brand"
        (click)="closeDrawer.emit()"
        class="flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium text-[var(--ai)] hover:bg-[var(--surface-subtle)] min-h-[44px]"
      >
        <span class="ai-glyph">✦</span> Brand
      </a>
    }
  `,
})
export class DevNavComponent {
  readonly mode = input<'desktop' | 'mobile'>('desktop');
  readonly closeDrawer = output<void>();
}
