import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SeoService } from '../../../core/services/seo.service';
import { GuardrailsDemoComponent } from './guardrails-demo.component';

interface FeatureTab {
  id: string;
  name: string;
  badge: string;
  title: string;
  description: string;
  bulletPoints: string[];
  codePreview: string;
}

@Component({
  selector: 'app-features',
  standalone: true,
  imports: [CommonModule, RouterLink, GuardrailsDemoComponent],
  template: `
    <div class="features-page max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-16">
      <!-- Header -->
      <div class="text-center max-w-3xl mx-auto space-y-4">
        <span
          class="px-2.5 py-0.5 rounded text-xs font-mono font-semibold uppercase bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--primary)]"
        >
          Platform Architecture Deep Dives
        </span>
        <h1
          class="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-[var(--text-primary)] tracking-tight"
        >
          Engineered for High-Stakes Technical Rigor
        </h1>
        <p class="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
          Explore the core subsystems powering InSyncHire's interview rooms, fairness guardrails,
          and verifiable scoring pipelines.
        </p>
      </div>

      <!-- Tab Navigation Buttons -->
      <div
        class="flex flex-wrap items-center justify-center gap-2 p-1.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)] max-w-3xl mx-auto"
        role="tablist"
        aria-label="Features Deep Dive Tabs"
      >
        @for (tab of tabs; track tab.id) {
          <button
            type="button"
            role="tab"
            [id]="'tab-btn-' + tab.id"
            [attr.aria-selected]="activeTabId() === tab.id"
            [attr.aria-controls]="'tab-panel-' + tab.id"
            class="px-4 py-2.5 rounded-lg text-xs font-semibold transition-all min-h-[44px] cursor-pointer flex items-center gap-2"
            [class.bg-[var(--surface-card)]]="activeTabId() === tab.id"
            [class.text-[var(--primary)]]="activeTabId() === tab.id"
            [class.shadow-sm]="activeTabId() === tab.id"
            [class.text-[var(--text-secondary)]]="activeTabId() !== tab.id"
            [class.hover:text-[var(--text-primary)]]="activeTabId() !== tab.id"
            (click)="selectTab(tab.id)"
          >
            <span>{{ tab.name }}</span>
            <span
              class="text-[10px] font-mono px-1.5 py-0.2 rounded bg-[var(--surface-subtle)] border border-[var(--border)]"
            >
              {{ tab.badge }}
            </span>
          </button>
        }
      </div>

      <!-- Active Tab Panel -->
      @if (activeTab(); as tab) {
        <div
          [id]="'tab-panel-' + tab.id"
          role="tabpanel"
          [attr.aria-labelledby]="'tab-btn-' + tab.id"
          class="p-6 sm:p-10 rounded-2xl bg-[var(--surface-card)] border border-[var(--border)] shadow-md grid grid-cols-1 lg:grid-cols-12 gap-8 items-center animate-fade-in"
        >
          <!-- Left Text Details (6 cols) -->
          <div class="lg:col-span-6 space-y-6">
            <div class="space-y-2">
              <span class="text-xs font-mono font-bold uppercase text-[var(--ai)]">
                ✦ {{ tab.badge }}
              </span>
              <h2 class="text-2xl sm:text-3xl font-serif font-bold text-[var(--text-primary)]">
                {{ tab.title }}
              </h2>
              <p class="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                {{ tab.description }}
              </p>
            </div>

            <ul class="space-y-3 text-xs sm:text-sm text-[var(--text-secondary)]">
              @for (bullet of tab.bulletPoints; track bullet) {
                <li class="flex items-start gap-3">
                  <span class="text-[var(--primary)] font-bold">✓</span>
                  <span>{{ bullet }}</span>
                </li>
              }
            </ul>

            <div class="pt-2">
              <a
                routerLink="/contact"
                class="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-95 shadow-sm min-h-[44px]"
              >
                <span>Test Live Architecture</span>
                <span aria-hidden="true">&rarr;</span>
              </a>
            </div>
          </div>

          <!-- Right Technical Preview (6 cols) -->
          <div class="lg:col-span-6">
            <div
              class="rounded-xl bg-[#090b10] border border-[#1e293b] p-5 font-mono text-xs text-[#e2e8f0] shadow-inner space-y-3 overflow-x-auto focus:outline-none focus:ring-1 focus:ring-[var(--focus-ring)]"
              tabindex="0"
              role="region"
              aria-label="Feature telemetry log"
            >
              <div
                class="flex items-center justify-between text-[11px] text-[#94a3b8] border-b border-[#1e293b] pb-2"
              >
                <span>{{ tab.name.toLowerCase().replace(' ', '-') }}.telemetry.log</span>
                <span class="text-[#4ade80]">● Active Session</span>
              </div>
              <pre
                class="leading-relaxed text-[11px] whitespace-pre-wrap"
              ><code>{{ tab.codePreview }}</code></pre>
            </div>
          </div>
        </div>
      }

      <!-- Interactive 5-Layer Fairness Guardrails Demo (Relocated from Home) -->
      <app-guardrails-demo></app-guardrails-demo>
    </div>
  `,
})
export class FeaturesComponent implements OnInit {
  private readonly seo = inject(SeoService);

  readonly tabs: FeatureTab[] = [
    {
      id: 'live-coding',
      name: 'Live Coding Room',
      badge: 'Real-Time Telemetry',
      title: 'Monaco Editor with Contextual AI Co-Pilot',
      description:
        'A distraction-free, low-latency live interview IDE with background syntax pattern profiling and concurrency analysis.',
      bulletPoints: [
        'Sandboxed code compilation across TypeScript, Python 3, Go, Rust, and Java.',
        'Interviewer-only Co-Pilot panel with non-blocking suggestions and probe questions.',
        'Human question approval gate: zero AI prompts injected without explicit click.',
        'Advisory integrity signals only (e.g. window blur notifications never trigger automated penalties).',
      ],
      codePreview: `[SESSION_INIT] candidate_id="cand_4892" lang="typescript"
[CONTAINER_READY] isolated_runner_v4 latency=18ms
[TEST_EXEC] 8/8 test suites passing (time=24ms, mem=14.2MB)
[CO_PILOT_SUGGESTION] id="prb_1092" status="AWAITING_HUMAN_APPROVAL"
[HUMAN_GATE] interviewer_id="usr_881" ACTION="APPROVE_QUESTION"
[DISPATCH] Question sent to candidate room: "How does eviction handle lock contention?"`,
    },
    {
      id: 'rounds-pipeline',
      name: 'Configurable Pipelines',
      badge: '1 to 10 Stages',
      title: 'Custom Multi-Round Hiring Pipelines',
      description:
        'Adapt the hiring funnel to your specific organizational needs with 1 to 10 configurable round stages.',
      bulletPoints: [
        'Screening, Live Coding, System Design, Technical Deep Dive, and Hiring Manager stages.',
        'Standardized enum mapping with zero raw database strings rendered in UI.',
        'Stage duration budgeting and calendar scheduling integration.',
        'Audit-locked rubrics to prevent retro-active goalpost shifting.',
      ],
      codePreview: `[PIPELINE_CONFIG] job_id="job_staff_backend" tenant="tech_corp"
[ROUND_1] type="SCREENING" duration=30m rubric="architecture_breadth"
[ROUND_2] type="LIVE_CODING" duration=60m rubric="concurrency_datastructures"
[ROUND_3] type="SYSTEM_DESIGN" duration=60m rubric="distributed_consensus"
[ROUND_4] type="TECHNICAL_DEEP_DIVE" duration=45m rubric="production_incidents"
[ROUND_5] type="HIRING_MANAGER" duration=45m rubric="leadership_calibration"`,
    },
    {
      id: 'scorecard-synthesis',
      name: 'Scorecard Synthesis',
      badge: 'Evidence Citations',
      title: 'Structured Multi-Modal Scorecards',
      description:
        'Unify timestamped code diffs, unit test outputs, and verbal architectural arguments into defensible markdown summaries.',
      bulletPoints: [
        'Every score citation links directly to verified timestamped candidate actions.',
        'Interviewer edits, dissenting opinions, and custom ratings fully preserved.',
        'Hiring committee debrief view with automatic evaluator variance detection.',
        'Tamper-evident verification signature attached to completed dossiers.',
      ],
      codePreview: `## Evaluation Scorecard: Staff Backend Engineer
- Candidate ID: cand_anon_8829 (Blind Review Mode)
- Evaluator: Staff Infrastructure Engineer
- Overall Recommendation: STRONG HIRE (Score: 4.8 / 5.0)

### Competency 1: Concurrency & Lock-Free Structures (5.0/5.0)
> Citation [14:22]: Candidate correctly avoided global mutex contention by 
> partitioning cache buckets across 16 independent ring buffers.
> Test Suite: 12/12 passed (Stress Test: 100,000 concurrent ops in 14ms).`,
    },
    {
      id: 'blind-ranking',
      name: 'Blind Ranking',
      badge: 'Zero-Bias Review',
      title: 'Anonymized Blind Candidate Evaluation',
      description:
        'Quarantine demographic identifiers, candidate names, photos, and institutional markers during technical calibration.',
      bulletPoints: [
        'Automated PII redaction engine strips names, emails, and demographic mentions.',
        'Evidence-backed scorecards ensure evaluations are grounded in code metrics.',
        'Aggregated hiring diversity telemetry with zero reverse-deanonymization risk.',
        'Seamless transition from blind review to hiring manager debrief.',
      ],
      codePreview: `[BLIND_GATE] Mode="ANONYMIZED_ACTIVE"
[REDACT] candidate_name -> "Candidate #8829"
[REDACT] candidate_email -> "[REDACTED: WORK_EMAIL]"
[REDACT] university_info -> "[REDACTED: INSTITUTION]"
[VERIFIED_SKILLS] Rust=Expert, DistributedSystems=Senior, Raft=Advanced
[EVALUATION_ACCESS] Calibration committee granted access to evidence dossier.`,
    },
  ];

  readonly activeTabId = signal<string>(this.tabs[0].id);

  readonly activeTab = () => {
    return this.tabs.find((t) => t.id === this.activeTabId()) || this.tabs[0];
  };

  ngOnInit(): void {
    this.seo.setMeta({
      title: 'Technical Features & Co-Pilot Architecture',
      description:
        'Deep dive into InSyncHire live coding rooms, configurable 1-10 round pipelines, structured scorecard synthesis, and blind candidate ranking.',
      canonicalPath: '/features',
    });
  }

  selectTab(id: string): void {
    this.activeTabId.set(id);
  }
}
