import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-error-state',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      role="alert"
      class="flex flex-col items-center justify-center text-center p-8 sm:p-12 rounded-xl border border-[var(--danger)]/30 bg-[var(--surface-card)] max-w-lg mx-auto shadow-sm"
    >
      <div
        class="w-12 h-12 rounded-full bg-[var(--danger)]/15 border border-[var(--danger)]/40 flex items-center justify-center text-lg mb-4 text-[var(--danger)]"
      >
        ✕
      </div>

      <div
        class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-[var(--danger)]/15 text-[var(--danger)] mb-2"
      >
        Error {{ code() }}
      </div>

      <h3 class="font-serif text-xl font-semibold text-[var(--text-primary)] mb-2">
        {{ title() }}
      </h3>

      <p class="text-sm text-[var(--text-secondary)] leading-relaxed max-w-md mb-6">
        {{ message() }}
      </p>

      <div class="flex items-center gap-3">
        @if (canRetry()) {
          <button
            type="button"
            (click)="retry.emit()"
            class="px-4 py-2 text-sm font-medium rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] min-h-[44px] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            Retry Action
          </button>
        }
        <ng-content></ng-content>
      </div>
    </div>
  `,
})
export class ErrorStateComponent {
  title = input<string>('Unable to load data');
  message = input<string>(
    'A network communication or service error occurred. Please verify your connection.',
  );
  code = input<string>('500');
  canRetry = input<boolean>(true);

  retry = output<void>();
}
