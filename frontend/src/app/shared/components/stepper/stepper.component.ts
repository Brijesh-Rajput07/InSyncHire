import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface StepItem {
  title: string;
  subtitle?: string;
}

@Component({
  selector: 'app-stepper',
  standalone: true,
  imports: [CommonModule],
  template: `
    <nav class="w-full" aria-label="Process Progress">
      <ol
        class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-2"
      >
        @for (step of steps(); track step.title; let idx = $index) {
          <li class="flex items-center gap-3 flex-1 w-full sm:w-auto">
            <div class="flex items-center gap-3">
              <!-- Step indicator badge -->
              <span
                class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-mono font-semibold transition-all select-none"
                [class.bg-[var(--primary)]]="idx < currentStep()"
                [class.text-[var(--primary-contrast)]]="idx < currentStep()"
                [class.ring-2]="idx === currentStep()"
                [class.ring-[var(--primary)]]="idx === currentStep()"
                [class.text-[var(--primary)]]="idx === currentStep()"
                [class.bg-[var(--surface-elevated)]]="idx >= currentStep()"
                [class.border]="idx > currentStep()"
                [class.border-[var(--border)]]="idx > currentStep()"
                [class.text-[var(--text-muted)]]="idx > currentStep()"
              >
                @if (idx < currentStep()) {
                  ✓
                } @else {
                  {{ idx + 1 }}
                }
              </span>

              <div class="flex flex-col">
                <span
                  class="text-xs font-medium"
                  [class.text-[var(--text-primary)]]="idx <= currentStep()"
                  [class.text-[var(--text-muted)]]="idx > currentStep()"
                >
                  {{ step.title }}
                </span>
                @if (step.subtitle) {
                  <span class="text-[11px] text-[var(--text-muted)]">{{ step.subtitle }}</span>
                }
              </div>
            </div>

            <!-- Connector line (except last) -->
            @if (idx < steps().length - 1) {
              <div
                class="hidden sm:block flex-1 h-0.5 mx-2 transition-colors"
                [class.bg-[var(--primary)]]="idx < currentStep()"
                [class.bg-[var(--border)]]="idx >= currentStep()"
              ></div>
            }
          </li>
        }
      </ol>
    </nav>
  `,
})
export class StepperComponent {
  steps = input.required<StepItem[]>();
  currentStep = input.required<number>(); // 0-indexed active step
}
