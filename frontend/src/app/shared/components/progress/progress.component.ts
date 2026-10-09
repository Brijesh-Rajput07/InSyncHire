import { Component, input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

export type ProgressVariant = 'primary' | 'ai' | 'success' | 'warning' | 'danger';

@Component({
  selector: 'app-progress',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="w-full flex flex-col gap-1.5">
      @if (label() || showPercentage()) {
        <div class="flex items-center justify-between text-xs">
          @if (label()) {
            <span class="font-medium text-[var(--text-secondary)]">{{ label() }}</span>
          }
          @if (showPercentage()) {
            <span class="font-mono text-[var(--text-muted)]">{{ clampedValue() }}%</span>
          }
        </div>
      }

      <div
        role="progressbar"
        [attr.aria-valuenow]="clampedValue()"
        aria-valuemin="0"
        aria-valuemax="100"
        [attr.aria-label]="label() || 'Progress'"
        class="w-full h-2 rounded-full overflow-hidden bg-[var(--surface-subtle)] border border-[var(--border-subtle)]"
      >
        <div
          class="h-full rounded-full transition-all duration-300"
          [class]="barColor()"
          [style.width.%]="clampedValue()"
        ></div>
      </div>
    </div>
  `,
})
export class ProgressComponent {
  value = input.required<number>();
  variant = input<ProgressVariant>('primary');
  label = input<string>('');
  showPercentage = input<boolean>(true);

  clampedValue = computed(() => Math.max(0, Math.min(100, Math.round(this.value()))));

  barColor = computed(() => {
    const map = {
      primary: 'bg-[var(--primary)]',
      ai: 'bg-[var(--ai)] shadow-[0_0_8px_var(--ai-glow)]',
      success: 'bg-[var(--success)]',
      warning: 'bg-[var(--warning)]',
      danger: 'bg-[var(--danger)]',
    };
    return map[this.variant()];
  });
}
