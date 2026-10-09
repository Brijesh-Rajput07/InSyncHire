import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SeoService } from '../../../core/services/seo.service';

interface TimelineStep {
  step: number;
  title: string;
  subtitle: string;
  description: string;
  humanRole: string;
  aiRole: string;
  timing: string;
}

@Component({
  selector: 'app-how-it-works',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="how-it-works-page max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-16">
      <!-- Page Header -->
      <div class="text-center max-w-3xl mx-auto space-y-4">
        <span
          class="px-2.5 py-0.5 rounded text-xs font-mono font-semibold uppercase bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--primary)]"
        >
          Architectural Lifecycle
        </span>
        <h1
          class="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-[var(--text-primary)] tracking-tight"
        >
          How InSyncHire Powers Technical Evaluations
        </h1>
        <p class="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
          From opening requisition definition to the final verified offer sign-off. A transparent
          step-by-step walk through the human-directed, AI-assisted process.
        </p>
      </div>

      <!-- Vertical Timeline Container -->
      <div
        class="relative max-w-4xl mx-auto space-y-12 before:absolute before:inset-0 before:left-5 sm:before:left-8 before:w-0.5 before:bg-[var(--border)]"
      >
        @for (item of steps; track item.step) {
          <div class="relative flex items-start gap-6 sm:gap-10">
            <!-- Step Number Node Circle -->
            <div
              class="relative z-10 w-10 h-10 sm:w-16 sm:h-16 rounded-2xl bg-[var(--surface-card)] border-2 border-[var(--primary)] flex items-center justify-center font-mono font-bold text-sm sm:text-lg text-[var(--primary)] shrink-0 shadow-sm"
            >
              0{{ item.step }}
            </div>

            <!-- Content Card -->
            <div
              class="flex-1 p-6 sm:p-8 rounded-2xl bg-[var(--surface-card)] border border-[var(--border)] shadow-sm space-y-4 hover:border-[var(--primary)]/60 transition-colors"
            >
              <div
                class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border)] pb-3"
              >
                <div>
                  <h2 class="text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                    {{ item.title }}
                  </h2>
                  <span class="text-xs text-[var(--text-muted)] font-mono">
                    {{ item.subtitle }}
                  </span>
                </div>
                <span
                  class="px-2.5 py-1 rounded text-[11px] font-mono bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--text-secondary)] w-fit"
                >
                  {{ item.timing }}
                </span>
              </div>

              <p class="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                {{ item.description }}
              </p>

              <!-- Dual Roles Pill Grid -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
                <div
                  class="p-3 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] space-y-1"
                >
                  <span
                    class="font-bold font-mono text-[10px] text-[var(--primary)] uppercase tracking-wider block"
                  >
                    🛡 Human Authority
                  </span>
                  <p class="text-[var(--text-secondary)] leading-relaxed">
                    {{ item.humanRole }}
                  </p>
                </div>

                <div
                  class="p-3 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] space-y-1"
                >
                  <span
                    class="font-bold font-mono text-[10px] text-[var(--ai)] uppercase tracking-wider block"
                  >
                    ✦ AI Telemetry
                  </span>
                  <p class="text-[var(--text-secondary)] leading-relaxed">
                    {{ item.aiRole }}
                  </p>
                </div>
              </div>
            </div>
          </div>
        }
      </div>

      <!-- Bottom Navigation Prompt -->
      <div class="text-center pt-8 border-t border-[var(--border)] space-y-4">
        <h3 class="text-xl font-serif font-bold text-[var(--text-primary)]">
          Ready to experience the structured evaluation flow?
        </h3>
        <div class="flex items-center justify-center gap-4">
          <a
            routerLink="/contact"
            class="px-5 py-2.5 rounded-lg text-xs font-semibold bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-95 shadow-sm min-h-[44px] flex items-center justify-center"
          >
            Start Free Evaluation
          </a>
          <a
            routerLink="/security"
            class="px-5 py-2.5 rounded-lg text-xs font-medium text-[var(--text-primary)] bg-[var(--surface-elevated)] border border-[var(--border)] hover:border-[var(--primary)] min-h-[44px] flex items-center justify-center"
          >
            Review Security Architecture
          </a>
        </div>
      </div>
    </div>
  `,
})
export class HowItWorksComponent implements OnInit {
  private readonly seo = inject(SeoService);

  readonly steps: TimelineStep[] = [
    {
      step: 1,
      title: 'Rubric Formulation & Difficulty Calibration',
      subtitle: 'Phase: Calibration & Pre-Interview Setup',
      description:
        'Engineering managers define job requisitions with explicit rubric competencies, test case criteria, and time budgets. Rubrics are locked prior to candidate intake to eliminate goalpost shifting.',
      humanRole:
        'Hiring manager defines and signs off on domain competencies and passing thresholds.',
      aiRole:
        'Recommends comprehensive edge case suites and estimates cognitive problem difficulty.',
      timing: 'Pre-Interview Setup',
    },
    {
      step: 2,
      title: 'Blind Anonymization & Candidate Intake',
      subtitle: 'Phase: Fair Ingestion',
      description:
        'Candidate profiles are ingested into the tenant PostgreSQL database with instant PII redaction. Demographic tokens, photos, and institutional affiliations are sanitized to guarantee impartial meritocracy.',
      humanRole:
        'Talent partners review anonymized work portfolios and dispatch interview invitations.',
      aiRole:
        'Matches technical repository skills against rubric competencies with source citations.',
      timing: 'Automated on Intake',
    },
    {
      step: 3,
      title: 'Structured Technical Interview Session',
      subtitle: 'Phase: Live Technical Execution',
      description:
        'Interviewer and candidate join the low-latency Monaco code room. Features isolated execution containers, real-time syntax checking, and interviewer-only private scratchpad notes.',
      humanRole:
        'Leads architectural conversation, gauges communication clarity, and probes design choices.',
      aiRole:
        'Profiles candidate code in background, executes unit tests, and measures algorithm space/time.',
      timing: '45 – 60 Minutes',
    },
    {
      step: 4,
      title: 'Non-Blocking In-Flight Probing Stream',
      subtitle: 'Phase: Interviewer Co-Pilot',
      description:
        'As the candidate writes code, the AI Co-Pilot generates contextual probe suggestions in a private sidebar. Suggestions remain completely invisible to the candidate until the human interviewer explicitly clicks "Approve Question".',
      humanRole: 'Interviewer filters or approves probe suggestions with a single click.',
      aiRole:
        'Identifies untested boundary conditions and formulates follow-up technical questions.',
      timing: 'Real-Time Streaming',
    },
    {
      step: 5,
      title: 'Evidence Scorecard Synthesis',
      subtitle: 'Phase: Evaluation Compilation',
      description:
        'Upon session completion, InSyncHire generates a structured markdown evaluation synthesizing code commits, pass/fail test runs, and spoken trade-off justifications with timestamped evidence links.',
      humanRole:
        'Interviewer reviews draft, adjusts ratings, and logs qualitative personal impressions.',
      aiRole:
        'Maps candidate milestones to rubric criteria with concrete, verifiable code citations.',
      timing: 'Instant Draft Generation',
    },
    {
      step: 6,
      title: 'Committee Debrief & Calibration Consensus',
      subtitle: 'Phase: Multi-Evaluator Alignment',
      description:
        'The hiring committee gathers in a centralized debrief dashboard. InSyncHire highlights evaluator rating variances, uncovers potential blind spots, and aggregates multi-round performance.',
      humanRole:
        'Committee debates candidate seniority level and casts final hiring recommendation votes.',
      aiRole:
        'Identifies scoring variance across rounds and cross-references historical team benchmarks.',
      timing: 'Weekly Team Debrief',
    },
    {
      step: 7,
      title: 'Binding Human Decision & Audit Archival',
      subtitle: 'Phase: Offer Sign-off & Tamper-Evident Record',
      description:
        'The VP of Engineering or Hiring Lead provides binding sign-off. The candidate evaluation dossier is securely sealed in the tenant database partition with immutable audit logging.',
      humanRole:
        'Hiring authority signs the formal offer decision. Automated rejections are forbidden.',
      aiRole: 'Generates onboarding skill focus recommendations for the incoming engineer.',
      timing: 'Permanent Audit Record',
    },
  ];

  ngOnInit(): void {
    this.seo.setMeta({
      title: 'How It Works — Full Evaluation Lifecycle',
      description:
        'Explore the 7-step engineering recruitment lifecycle: rubric calibration, blind screening, interactive live coding, and human decision sign-off.',
      canonicalPath: '/how-it-works',
    });
  }
}
