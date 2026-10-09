import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SeoService } from '../../../core/services/seo.service';
import { InterviewSimulationComponent } from './components/interview-simulation.component';
import { RoundProgressComponent } from '../../../shared/components/round-progress/round-progress.component';
import { InterviewRoundItem } from '../../../shared/components/round-progress/round-progress.types';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink, InterviewSimulationComponent, RoundProgressComponent],
  template: `
    <div class="marketing-page space-y-0">
      <!-- BLOCK 1: HERO (2-column on >= 1024px) -->
      <section
        class="relative pt-12 pb-16 lg:pt-20 lg:pb-24 border-b border-[var(--border)] overflow-hidden"
      >
        <!-- Subtle radial background glow -->
        <div
          class="absolute inset-0 pointer-events-none opacity-25"
          style="background: radial-gradient(circle at 50% 20%, var(--primary) 0%, transparent 60%);"
          aria-hidden="true"
        ></div>

        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <!-- Left Hero Content (6 cols on desktop) -->
            <div class="lg:col-span-6 space-y-6 text-left">
              <!-- Eyebrow (single line at 320px) -->
              <div
                class="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-semibold tracking-wider uppercase bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--ai)] shadow-sm whitespace-nowrap max-w-full"
              >
                <span>✦ Structured technical hiring</span>
              </div>

              <!-- Headline in Newsreader (<= 8 words) -->
              <h1
                class="text-3xl sm:text-5xl lg:text-6xl font-serif font-bold text-[var(--text-primary)] tracking-tight leading-[1.12]"
              >
                Hiring decisions humans can defend.
              </h1>

              <!-- Subline (<= 20 words) -->
              <p class="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-xl">
                Run structured interview rounds, get AI-assisted evidence, and make every decision
                yourself.
              </p>

              <!-- Two CTAs -->
              <div class="flex flex-col sm:flex-row items-center gap-4 pt-2">
                <a
                  routerLink="/contact"
                  class="w-full sm:w-auto px-6 py-3.5 rounded-lg text-sm font-semibold bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-95 shadow-md transition-all flex items-center justify-center gap-2 min-h-[48px] cursor-pointer"
                >
                  <span>Start free</span>
                  <span aria-hidden="true">&rarr;</span>
                </a>

                <a
                  routerLink="/how-it-works"
                  class="w-full sm:w-auto px-6 py-3.5 rounded-lg text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--surface-elevated)] border border-[var(--border)] hover:border-[var(--primary)] transition-all flex items-center justify-center min-h-[48px] cursor-pointer"
                >
                  See how it works
                </a>
              </div>
            </div>

            <!-- Right: Product Preview (6 cols on desktop) -->
            <div class="lg:col-span-6 w-full pt-4 lg:pt-0">
              <app-interview-simulation></app-interview-simulation>
            </div>
          </div>
        </div>
      </section>

      <!-- BLOCK 2: THREE PILLARS (3 cards) -->
      <section class="py-16 lg:py-20 bg-[var(--surface-card)] border-b border-[var(--border)]">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div class="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            <!-- Pillar 1 -->
            <a
              routerLink="/how-it-works"
              class="group p-6 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)] hover:border-[var(--primary)] transition-all shadow-sm flex flex-col justify-between space-y-4 text-decoration-none"
            >
              <div class="space-y-3">
                <div
                  class="w-10 h-10 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border)] flex items-center justify-center text-[var(--primary)] group-hover:scale-105 transition-transform"
                >
                  <svg
                    class="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                    ></path>
                  </svg>
                </div>
                <h2 class="text-lg font-serif font-bold text-[var(--text-primary)]">
                  Structured rounds
                </h2>
                <p class="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Set up to ten interview rounds per job.
                </p>
              </div>
              <span
                class="text-xs font-mono text-[var(--primary)] flex items-center gap-1 group-hover:translate-x-1 transition-transform"
              >
                <span>View workflow</span>
                <span aria-hidden="true">&rarr;</span>
              </span>
            </a>

            <!-- Pillar 2 -->
            <a
              routerLink="/features"
              class="group p-6 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)] hover:border-[var(--primary)] transition-all shadow-sm flex flex-col justify-between space-y-4 text-decoration-none"
            >
              <div class="space-y-3">
                <div
                  class="w-10 h-10 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border)] flex items-center justify-center text-[var(--ai)] group-hover:scale-105 transition-transform"
                >
                  <svg
                    class="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                    ></path>
                  </svg>
                </div>
                <h2 class="text-lg font-serif font-bold text-[var(--text-primary)]">
                  Evidence, not scores
                </h2>
                <p class="text-xs text-[var(--text-secondary)] leading-relaxed">
                  AI shows its reasoning. You make the call.
                </p>
              </div>
              <span
                class="text-xs font-mono text-[var(--primary)] flex items-center gap-1 group-hover:translate-x-1 transition-transform"
              >
                <span>View features</span>
                <span aria-hidden="true">&rarr;</span>
              </span>
            </a>

            <!-- Pillar 3 -->
            <a
              routerLink="/security"
              class="group p-6 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)] hover:border-[var(--primary)] transition-all shadow-sm flex flex-col justify-between space-y-4 text-decoration-none"
            >
              <div class="space-y-3">
                <div
                  class="w-10 h-10 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border)] flex items-center justify-center text-[var(--primary)] group-hover:scale-105 transition-transform"
                >
                  <svg
                    class="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                    ></path>
                  </svg>
                </div>
                <h2 class="text-lg font-serif font-bold text-[var(--text-primary)]">
                  Isolated by design
                </h2>
                <p class="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Each company's data lives in its own database.
                </p>
              </div>
              <span
                class="text-xs font-mono text-[var(--primary)] flex items-center gap-1 group-hover:translate-x-1 transition-transform"
              >
                <span>View security</span>
                <span aria-hidden="true">&rarr;</span>
              </span>
            </a>
          </div>
        </div>
      </section>

      <!-- BLOCK 3: HOW IT WORKS (4 steps horizontal stepper + compact progress) -->
      <section id="how-it-works" class="py-16 lg:py-20 border-b border-[var(--border)]">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div class="text-center max-w-2xl mx-auto space-y-3">
            <h2 class="text-2xl sm:text-3xl font-serif font-bold text-[var(--text-primary)]">
              Four-step evaluation lifecycle
            </h2>
            <p class="text-xs sm:text-sm text-[var(--text-secondary)]">
              From job configuration to final hiring decision with transparent accountability.
            </p>
          </div>

          <!-- Compact Progress Tracker Demo -->
          <div
            class="max-w-xl mx-auto p-4 rounded-xl bg-[var(--surface-card)] border border-[var(--border)] shadow-sm"
          >
            <app-round-progress
              [rounds]="stepperRounds"
              [currentRound]="2"
              [orientation]="'compact'"
            ></app-round-progress>
          </div>

          <!-- 4 Steps Horizontal Grid -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-4">
            @for (step of steps; track step.num) {
              <div
                class="p-5 rounded-xl bg-[var(--surface-card)] border border-[var(--border)] space-y-3"
              >
                <div class="flex items-center justify-between">
                  <span class="font-mono text-xs font-bold text-[var(--primary)]">
                    0{{ step.num }}
                  </span>
                  <span
                    class="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[var(--surface-elevated)] text-[var(--text-muted)] border border-[var(--border)]"
                  >
                    Step
                  </span>
                </div>
                <h3 class="font-serif font-bold text-base text-[var(--text-primary)]">
                  {{ step.title }}
                </h3>
                <p class="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {{ step.blurb }}
                </p>
              </div>
            }
          </div>
        </div>
      </section>

      <!-- BLOCK 4: TRUST STRIP (4 items in a clean row) -->
      <section class="py-12 bg-[var(--surface-card)] border-b border-[var(--border)]">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div
            class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-center sm:text-left"
          >
            <div
              class="p-4 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] space-y-1.5"
            >
              <span class="font-serif font-bold text-sm text-[var(--text-primary)] block">
                Tenant isolation
              </span>
              <p class="text-xs text-[var(--text-secondary)]">
                Per-tenant database boundaries enforced by PostgreSQL RLS policies.
              </p>
            </div>

            <div
              class="p-4 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] space-y-1.5"
            >
              <span class="font-serif font-bold text-sm text-[var(--text-primary)] block">
                Human approval
              </span>
              <p class="text-xs text-[var(--text-secondary)]">
                Mandatory human verification for question injection and scorecards.
              </p>
            </div>

            <div
              class="p-4 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] space-y-1.5"
            >
              <span class="font-serif font-bold text-sm text-[var(--text-primary)] block">
                Activity audit log
              </span>
              <p class="text-xs text-[var(--text-secondary)]">
                Append-only audit logs for all interview events and scorecards.
              </p>
            </div>

            <div
              class="p-4 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] space-y-1.5"
            >
              <span class="font-serif font-bold text-sm text-[var(--text-primary)] block">
                Advisory-only integrity signals
              </span>
              <p class="text-xs text-[var(--text-secondary)]">
                Advisory telemetry providing context without automated rejection.
              </p>
            </div>
          </div>
        </div>
      </section>

      <!-- BLOCK 5: CLOSING CTA BAND -->
      <section class="py-16 lg:py-20 bg-[var(--surface-bg)]">
        <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <h2
            class="text-2xl sm:text-4xl font-serif font-bold text-[var(--text-primary)] tracking-tight"
          >
            Ready to defend every hire?
          </h2>
          <p class="text-xs sm:text-sm text-[var(--text-secondary)] max-w-lg mx-auto">
            Deploy structured technical evaluations with evidence-backed reasoning and human
            sign-off.
          </p>
          <div class="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <a
              routerLink="/contact"
              class="w-full sm:w-auto px-6 py-3.5 rounded-lg text-sm font-semibold bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-95 shadow-md transition-all flex items-center justify-center gap-2 min-h-[48px] cursor-pointer"
            >
              <span>Start free</span>
              <span aria-hidden="true">&rarr;</span>
            </a>
            <a
              routerLink="/contact"
              class="w-full sm:w-auto px-6 py-3.5 rounded-lg text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--surface-elevated)] border border-[var(--border)] hover:border-[var(--primary)] transition-all flex items-center justify-center min-h-[48px] cursor-pointer"
            >
              Contact solutions
            </a>
          </div>
        </div>
      </section>
      <!-- BLOCK 6: Footer is rendered by MarketingLayoutComponent -->
    </div>
  `,
})
export class HomeComponent implements OnInit {
  private readonly seoService = inject(SeoService);

  readonly steps = [
    {
      num: 1,
      title: 'Post',
      blurb: 'Define requirements, competency rubrics, and stage gates.',
    },
    {
      num: 2,
      title: 'Review',
      blurb: 'Screen submissions with multi-tenant ranking and parsing.',
    },
    {
      num: 3,
      title: 'Interview',
      blurb: 'Conduct coding sessions with human-in-the-loop AI assistance.',
    },
    {
      num: 4,
      title: 'Decide',
      blurb: 'Generate evidence-backed scorecards with mandatory human sign-off.',
    },
  ];

  readonly stepperRounds: InterviewRoundItem[] = [
    { number: 1, name: 'Post', type: 'CUSTOM', state: 'COMPLETED' },
    { number: 2, name: 'Review', type: 'REVIEW', state: 'COMPLETED' },
    { number: 3, name: 'Interview', type: 'LIVE_CODING', state: 'CURRENT' },
    { number: 4, name: 'Decide', type: 'DECISION', state: 'UPCOMING' },
  ];

  ngOnInit(): void {
    this.seoService.setMeta({
      title: 'InSyncHire — Hiring Decisions Humans Can Defend',
      description:
        'Structured technical interview platform with per-tenant PostgreSQL isolation, 5-layer AI guardrails, and evidence-backed decisions.',
      canonicalPath: '/',
    });
  }
}
