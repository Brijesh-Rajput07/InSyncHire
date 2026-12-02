import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

interface Scenario {
  id: string;
  name: string;
  resultText: string;
}

@Component({
  selector: 'app-guardrails-demo',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="w-full h-full p-5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)] flex flex-col min-w-0"
    >
      <!-- Uniform preview header: Label left, Sample badge right -->
      <div
        class="flex items-center justify-between border-b border-[var(--border)] pb-2.5 shrink-0"
      >
        <span class="text-[13px] font-medium text-[var(--text-primary)]">Guardrails</span>
        <span
          class="px-2 py-0.5 rounded text-[12px] font-sans font-medium uppercase tracking-wide bg-[var(--surface-subtle)] border border-[var(--border)] text-[var(--text-muted)]"
        >
          Sample
        </span>
      </div>

      <!-- ONE body group, vertically centered in remaining space, 12px gaps -->
      <div class="flex-1 flex flex-col justify-center gap-3 py-2 min-w-0">
        <!-- Five bars labelled "5 safety layers" -->
        <div class="space-y-1.5">
          <div class="flex items-center justify-between text-[12px] text-[var(--text-muted)]">
            <span class="font-medium text-[var(--text-secondary)]">5 safety layers</span>
          </div>
          <div class="flex items-center gap-2" aria-label="5 safety layers">
            @for (bar of [1, 2, 3, 4, 5]; track bar) {
              <div class="flex-1 h-2.5 rounded-full bg-[var(--primary)]"></div>
            }
          </div>
        </div>

        <!-- Scenario chips -->
        <div class="flex flex-wrap gap-2" role="group" aria-label="Guardrail Scenarios">
          @for (s of scenarios; track s.id) {
            <button
              type="button"
              (click)="selectScenario(s)"
              class="px-2.5 py-1 rounded-md text-[12px] font-sans font-medium transition-colors cursor-pointer border min-h-[32px] whitespace-nowrap"
              [class.bg-[var(--primary)]]="selectedScenario().id === s.id"
              [class.text-[var(--primary-contrast)]]="selectedScenario().id === s.id"
              [class.border-[var(--primary)]]="selectedScenario().id === s.id"
              [class.bg-[var(--surface-card)]]="selectedScenario().id !== s.id"
              [class.text-[var(--text-secondary)]]="selectedScenario().id !== s.id"
              [class.border-[var(--border)]]="selectedScenario().id !== s.id"
            >
              {{ s.name }}
            </button>
          }
        </div>

        <!-- Result text -->
        <div
          class="px-3 py-2 rounded-lg bg-[var(--surface-card)] border border-[var(--border)] text-[14px] text-[var(--text-primary)] font-sans"
        >
          {{ selectedScenario().resultText }}
        </div>
      </div>
    </div>
  `,
})
export class GuardrailsDemoComponent {
  readonly scenarios: Scenario[] = [
    {
      id: 'injection',
      name: 'Injection',
      resultText: 'Instruction override blocked.',
    },
    {
      id: 'bias',
      name: 'Bias',
      resultText: 'Age-related wording blocked.',
    },
    {
      id: 'pii',
      name: 'Personal data',
      resultText: 'Email address redacted.',
    },
  ];

  readonly selectedScenario = signal<Scenario>(this.scenarios[0]);

  selectScenario(s: Scenario): void {
    this.selectedScenario.set(s);
  }
}
