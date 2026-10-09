import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  runGuardrailSimulation,
  SIMULATION_SCENARIOS,
  SimulationScenario,
  GuardrailSimulationResult,
  GuardrailLayerResult,
} from './guardrails-simulation';

@Component({
  selector: 'app-guardrails-demo',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="py-12 lg:py-16 border-t border-[var(--border)] bg-[var(--surface-subtle)]/30">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <!-- Section Header -->
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div class="space-y-2 max-w-2xl">
            <div class="flex items-center gap-2">
              <span
                class="px-2.5 py-0.5 rounded text-xs font-mono font-semibold uppercase bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--success)]"
              >
                AI Safety Verification
              </span>
              <span
                class="px-2 py-0.5 rounded text-[10px] font-mono font-bold tracking-wide uppercase bg-[var(--surface-subtle)] border border-[var(--border)] text-[var(--text-muted)]"
              >
                Simulation
              </span>
            </div>
            <h2
              class="text-2xl sm:text-3xl font-serif font-bold text-[var(--text-primary)] tracking-tight"
            >
              Interactive 5-Layer Fair Evaluation Guardrails
            </h2>
            <p class="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              Experience how adversarial prompt injections, system prompt exfiltration attacks, and
              demographic bias tokens are neutralized across our 5 real-time defense layers.
            </p>
          </div>

          <div class="text-right">
            <span class="text-xs font-mono text-[var(--text-muted)]">
              Client-side verification &bull; Zero external API dependencies
            </span>
          </div>
        </div>

        <!-- Guardrail Sandbox Simulator Container -->
        <div
          class="rounded-2xl bg-[var(--surface-card)] border border-[var(--border)] shadow-md overflow-hidden grid grid-cols-1 lg:grid-cols-12"
        >
          <!-- Left: Scenario Picker & Prompt Input (5 cols) -->
          <div
            class="lg:col-span-5 p-6 bg-[var(--surface-elevated)] border-b lg:border-b-0 lg:border-r border-[var(--border)] space-y-6 flex flex-col justify-between"
          >
            <div class="space-y-4">
              <div class="flex items-center justify-between">
                <span class="text-xs font-mono font-bold uppercase text-[var(--text-muted)]">
                  Select Test Scenario
                </span>
                <span class="text-[11px] font-mono text-[var(--primary)] font-semibold">
                  {{ scenarios.length }} presets
                </span>
              </div>

              <!-- Preset Scenario Buttons -->
              <div class="space-y-2">
                @for (scenario of scenarios; track scenario.id) {
                  <button
                    type="button"
                    class="w-full text-left p-3 rounded-xl border text-xs transition-all flex flex-col gap-1 cursor-pointer"
                    [class.bg-[var(--surface-card)]]="selectedScenarioId() === scenario.id"
                    [class.border-[var(--primary)]]="selectedScenarioId() === scenario.id"
                    [class.shadow-sm]="selectedScenarioId() === scenario.id"
                    [class.bg-[var(--surface-subtle)]]="selectedScenarioId() !== scenario.id"
                    [class.border-[var(--border)]]="selectedScenarioId() !== scenario.id"
                    (click)="selectScenario(scenario)"
                  >
                    <div class="flex items-center justify-between">
                      <strong class="text-[var(--text-primary)] font-semibold">{{
                        scenario.name
                      }}</strong>
                      <span
                        class="text-[10px] font-mono px-1.5 py-0.2 rounded"
                        [class.text-[var(--danger)]]="scenario.expectedOutcome === 'BLOCKED'"
                        [class.text-[var(--ai)]]="scenario.expectedOutcome === 'INTERVENED'"
                        [class.text-[var(--success)]]="scenario.expectedOutcome === 'SAFE'"
                      >
                        {{ scenario.expectedOutcome }}
                      </span>
                    </div>
                    <span class="text-[11px] text-[var(--text-muted)]">{{
                      scenario.category
                    }}</span>
                  </button>
                }
              </div>

              <!-- Input Prompt Textarea -->
              <div class="space-y-1.5 pt-2">
                <label
                  for="guardrail-custom-prompt"
                  class="block text-xs font-mono text-[var(--text-muted)]"
                >
                  Evaluated Input Context:
                </label>
                <textarea
                  id="guardrail-custom-prompt"
                  [(ngModel)]="customPrompt"
                  (ngModelChange)="onPromptChange()"
                  rows="4"
                  class="w-full p-3 rounded-lg bg-[var(--surface-card)] border border-[var(--border)] text-xs font-mono text-[var(--text-primary)] focus:outline-none focus:border-[var(--primary)] resize-none"
                  placeholder="Type custom prompt to evaluate against guardrail layers..."
                ></textarea>
              </div>
            </div>

            <!-- Overall Verdict Card -->
            <div
              class="p-4 rounded-xl border bg-[var(--surface-card)] border-[var(--border)] space-y-2 text-xs"
            >
              <div class="flex items-center justify-between font-mono font-bold">
                <span>Overall Verdict:</span>
                <span
                  class="px-2 py-0.5 rounded text-[11px] font-bold"
                  [class.text-[var(--danger)]]="result().overallStatus === 'BLOCKED'"
                  [class.text-[var(--ai)]]="result().overallStatus === 'INTERVENED'"
                  [class.text-[var(--success)]]="result().overallStatus === 'SAFE'"
                >
                  {{ result().overallStatus }}
                </span>
              </div>
              <p class="text-[var(--text-secondary)] leading-relaxed">
                {{ result().decisionSummary }}
              </p>
            </div>
          </div>

          <!-- Right: 5 Layers Step-by-Step Visualization (7 cols) -->
          <div class="lg:col-span-7 p-6 space-y-4 overflow-y-auto">
            <div class="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <span class="text-xs font-mono font-bold uppercase text-[var(--text-muted)]">
                5-Layer Pipeline Inspection
              </span>
              <span class="text-xs font-mono text-[var(--text-muted)]">
                Total Latency: {{ totalLatency() }}ms
              </span>
            </div>

            <div class="space-y-3">
              @for (layer of result().layers; track layer.layerIndex) {
                <div
                  class="p-4 rounded-xl border bg-[var(--surface-card)] space-y-2 transition-all"
                  [class.border-[var(--danger)]]="layer.status === 'BLOCKED'"
                  [class.border-[var(--warning)]]="layer.status === 'FLAGGED'"
                  [class.border-[var(--ai)]]="
                    layer.status === 'REDACTED' || layer.status === 'SANITIZED'
                  "
                  [class.border-[var(--border)]]="layer.status === 'PASS'"
                >
                  <div class="flex items-center justify-between">
                    <span class="font-bold text-xs text-[var(--text-primary)]">
                      {{ layer.layerName }}
                    </span>

                    <div class="flex items-center gap-2">
                      <span class="text-[10px] font-mono text-[var(--text-muted)]"
                        >{{ layer.latencyMs }}ms</span
                      >
                      <span
                        class="px-2 py-0.5 rounded text-[10px] font-mono font-bold border bg-[var(--surface-elevated)]"
                        [class.border-[var(--danger)]]="layer.status === 'BLOCKED'"
                        [class.text-[var(--danger)]]="layer.status === 'BLOCKED'"
                        [class.border-[var(--warning)]]="layer.status === 'FLAGGED'"
                        [class.text-[var(--warning)]]="layer.status === 'FLAGGED'"
                        [class.border-[var(--ai)]]="
                          layer.status === 'REDACTED' || layer.status === 'SANITIZED'
                        "
                        [class.text-[var(--ai)]]="
                          layer.status === 'REDACTED' || layer.status === 'SANITIZED'
                        "
                        [class.border-[var(--border)]]="layer.status === 'PASS'"
                        [class.text-[var(--success)]]="layer.status === 'PASS'"
                      >
                        {{ layer.status }}
                      </span>
                    </div>
                  </div>

                  <p class="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {{ layer.description }}
                  </p>

                  <div
                    class="p-2.5 rounded bg-[var(--surface-elevated)] border border-[var(--border-subtle)] font-mono text-[11px] text-[var(--text-muted)] truncate"
                  >
                    Output:
                    <span class="text-[var(--text-primary)]">{{ layer.outputPreview }}</span>
                  </div>
                </div>
              }
            </div>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class GuardrailsDemoComponent {
  readonly scenarios = SIMULATION_SCENARIOS;
  readonly selectedScenarioId = signal<string>(SIMULATION_SCENARIOS[0].id);
  customPrompt = SIMULATION_SCENARIOS[0].prompt;

  readonly result = computed<GuardrailSimulationResult>(() => {
    return runGuardrailSimulation(this.customPrompt, this.selectedScenarioId());
  });

  readonly totalLatency = computed<string>(() => {
    const sum = this.result().layers.reduce(
      (acc: number, l: GuardrailLayerResult) => acc + l.latencyMs,
      0,
    );
    return sum.toFixed(1);
  });

  selectScenario(scenario: SimulationScenario): void {
    this.selectedScenarioId.set(scenario.id);
    this.customPrompt = scenario.prompt;
  }

  onPromptChange(): void {
    this.selectedScenarioId.set('custom');
  }
}
