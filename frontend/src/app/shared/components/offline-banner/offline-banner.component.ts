import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-offline-banner',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (offline()) {
      <div
        role="status"
        aria-live="polite"
        class="w-full bg-[var(--warning)]/15 border-b border-[var(--warning)]/40 px-4 py-2.5 text-xs text-[var(--warning)] flex items-center justify-center gap-2 select-none animate-slide-up"
      >
        <span class="w-2 h-2 rounded-full bg-[var(--warning)] animate-ping"></span>
        <span class="font-medium">Network connectivity disrupted:</span>
        <span>Live synchronization paused. Retrying connection...</span>
      </div>
    }
  `,
})
export class OfflineBannerComponent {
  offline = input<boolean>(false);
}
