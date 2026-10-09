import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="flex flex-col items-center justify-center text-center p-8 sm:p-12 rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-card)] max-w-lg mx-auto"
    >
      <div
        class="w-12 h-12 rounded-full bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center text-xl mb-4 text-[var(--text-muted)]"
      >
        {{ icon() }}
      </div>

      <h3 class="font-serif text-xl font-semibold text-[var(--text-primary)] mb-2">
        {{ title() }}
      </h3>

      <p class="text-sm text-[var(--text-secondary)] leading-relaxed max-w-md mb-6">
        {{ description() }}
      </p>

      <div class="flex flex-wrap items-center justify-center gap-3">
        <ng-content></ng-content>
      </div>
    </div>
  `,
})
export class EmptyStateComponent {
  title = input<string>('No records found');
  description = input<string>(
    'There are no items to display under this current view or filter configuration.',
  );
  icon = input<string>('✦');
}
