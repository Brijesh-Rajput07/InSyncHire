import { Component, input, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-thinking-indicator',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="border border-[var(--border)] rounded-lg p-3.5 bg-[var(--surface-card)] transition-all font-sans"
      [class.border-[var(--ai)]]="thinkingState()"
      [class.shadow-[0_0_12px_var(--ai-glow)]]="thinkingState()"
    >
      <!-- Header Bar with Pulsing Indicator -->
      <div class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-2.5">
          <!-- Pulsing Orb -->
          <div class="relative flex items-center justify-center w-5 h-5">
            <span class="ai-glyph text-base" aria-hidden="true">✦</span>
            @if (thinkingState()) {
              <span
                class="absolute inline-flex h-full w-full rounded-full bg-[var(--ai)] opacity-30 animate-ping"
              ></span>
            }
          </div>

          <span class="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
            {{ label() }}
          </span>
        </div>

        <!-- Disclosure Toggle Button -->
        @if (thoughts().length > 0 || hasContent()) {
          <button
            type="button"
            class="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-2 py-1 rounded hover:bg-[var(--surface-subtle)] transition-colors inline-flex items-center gap-1 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--focus-ring)] min-h-[36px]"
            (click)="toggleExpanded()"
            [attr.aria-expanded]="isExpanded()"
          >
            <span>{{ isExpanded() ? 'Hide Reasoning' : 'Inspect Reasoning' }}</span>
            <span
              class="text-[10px] transform transition-transform"
              [class.rotate-180]="isExpanded()"
              >▼</span
            >
          </button>
        }
      </div>

      <!-- Collapsible Thought Process Disclosure -->
      @if (isExpanded()) {
        <div
          class="mt-3 pt-3 border-t border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] leading-relaxed font-mono space-y-1.5 animate-slide-up"
        >
          @if (thoughts().length > 0) {
            @for (thought of thoughts(); track $index) {
              <div class="flex items-start gap-2">
                <span class="text-[var(--ai)] select-none">›</span>
                <span class="flex-1">{{ thought }}</span>
              </div>
            }
          }
          <ng-content></ng-content>
        </div>
      }
    </div>
  `,
})
export class ThinkingIndicatorComponent {
  label = input<string>('Synthesizing Evaluation');
  isThinking = input<boolean>(true);
  active = input<boolean | null>(null);
  thoughts = input<string[]>([]);
  hasContent = input<boolean>(false);

  isExpanded = signal<boolean>(false);

  thinkingState = computed(() => {
    if (this.active() !== null) return !!this.active();
    return this.isThinking();
  });

  toggleExpanded(): void {
    this.isExpanded.update((v) => !v);
  }
}
