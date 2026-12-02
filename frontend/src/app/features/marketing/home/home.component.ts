import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SeoService } from '../../../core/services/seo.service';
import { InterviewSimulationComponent } from './components/interview-simulation.component';
import { AUTH_LINKS } from '../marketing-links';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink, InterviewSimulationComponent],
  host: {
    class: 'flex-1 flex flex-col w-full',
  },
  template: `
    <div class="marketing-page flex-1 flex flex-col">
      <!-- SECTION 1: HERO (>= 1024px: two columns 48/52; absorbs extra viewport height on 1920x1080) -->
      <section
        class="relative flex-1 flex items-center border-b border-[var(--border)] bg-[var(--surface-bg)] overflow-x-clip py-8 lg:py-12"
      >
        <div class="site-container relative z-10 w-full">
          <div
            class="flex flex-col lg:flex-row items-center justify-between gap-8 lg:gap-12 w-full"
          >
            <!-- Left Column: 48% width on desktop, eyebrow, balanced 2-line H1, subline, buttons -->
            <div
              id="hero-left-col"
              class="w-full lg:w-[48%] flex flex-col items-start text-left shrink-0 relative z-10"
            >
              <!-- Eyebrow (12px) -->
              <div
                class="animate-hero-eyebrow inline-flex items-center gap-2 px-3 py-1 rounded-full text-[12px] font-sans font-medium bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--ai)] whitespace-nowrap mb-4"
              >
                <span>Structured technical hiring</span>
              </div>

              <!-- Balanced H1 without narrow cap -->
              <h1
                class="fluid-headline text-[var(--text-primary)] m-0 animate-hero-headline mb-4"
                style="text-wrap: balance;"
              >
                Hiring decisions humans can defend.
              </h1>

              <!-- Subline -->
              <p
                class="text-[15px] sm:text-base text-[var(--text-secondary)] subline-text leading-relaxed m-0 animate-hero-subline mb-6"
              >
                Structured interview rounds, AI-assisted evidence, and human decisions at every
                stage.
              </p>

              <!-- Primary CTA -->
              <div class="flex flex-wrap items-center gap-3 animate-hero-buttons">
                <a
                  [routerLink]="authLinks.signup"
                  class="px-5 py-2.5 rounded-lg text-sm font-semibold bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-90 active:scale-95 transition-all shadow-sm flex items-center justify-center gap-2 min-h-[44px] cursor-pointer whitespace-nowrap"
                >
                  <span>Start free</span>
                </a>
              </div>
            </div>

            <!-- Right Column: Preview card -->
            <div class="w-full lg:w-[calc(52%-3rem)] shrink-0 animate-hero-card">
              <div class="relative z-10">
                <app-interview-simulation></app-interview-simulation>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- SECTION 2: FOUR STEPS (4 steps in ONE row, 24px gap, 1px connector aligned to badge centers) -->
      <section
        id="four-steps"
        class="scroll-mt-[72px] py-8 lg:py-10 border-b border-[var(--border)] bg-[var(--surface-bg)]"
      >
        <div class="site-container space-y-5">
          <div class="text-left">
            <h2 class="text-xl sm:text-2xl font-serif font-semibold text-[var(--text-primary)] m-0">
              Four steps. You decide.
            </h2>
          </div>

          <div class="relative">
            <!-- Single 1px connector line on desktop spanning center of card 1 to center of card 4 at badge center y -->
            <div
              id="steps-connector-line"
              class="hidden lg:block absolute top-[39px] left-[calc(12.5%-9px)] right-[calc(12.5%-9px)] h-[1px] bg-[var(--border)] z-0 pointer-events-none"
              aria-hidden="true"
            ></div>

            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
              @for (step of steps; track step.num) {
                <div class="site-card flex flex-col items-center text-center space-y-2.5 p-5">
                  <div
                    class="step-badge w-9 h-9 rounded-full bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--primary)] flex items-center justify-center font-bold text-[12px] shadow-xs shrink-0"
                  >
                    0{{ step.num }}
                  </div>
                  <h3 class="font-serif font-bold text-base text-[var(--text-primary)] m-0">
                    {{ step.title }}
                  </h3>
                  <p class="text-[14px] text-[var(--text-secondary)] leading-snug m-0">
                    {{ step.body }}
                  </p>
                </div>
              }
            </div>
          </div>
        </div>
      </section>

      <!-- SECTION 3: CLOSING BAND (flush to footer, no blank gap) -->
      <section class="py-6 lg:py-8 bg-[var(--surface-card)]">
        <div class="site-container text-center space-y-3">
          <h2 class="text-xl sm:text-2xl font-serif font-semibold text-[var(--text-primary)] m-0">
            Ready to start?
          </h2>
          <div class="flex justify-center">
            <a
              [routerLink]="authLinks.signup"
              class="px-6 py-2.5 rounded-lg text-sm font-semibold bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-90 active:scale-95 transition-all shadow-sm inline-flex items-center justify-center min-h-[44px] cursor-pointer"
            >
              Start free
            </a>
          </div>
        </div>
      </section>
    </div>
  `,
})
export class HomeComponent implements OnInit {
  private readonly seoService = inject(SeoService);

  readonly authLinks = AUTH_LINKS;

  readonly steps = [
    { num: 1, title: 'Post', body: 'Define role requirements and interview rounds.' },
    { num: 2, title: 'Review', body: 'Screen candidate resumes with blind assessments.' },
    { num: 3, title: 'Interview', body: 'Run live technical sessions with assistance.' },
    { num: 4, title: 'Decide', body: 'Review evidence to make final decisions.' },
  ];

  ngOnInit(): void {
    this.seoService.setMeta({
      title: 'Hiring decisions humans can defend',
      description:
        'Structured interview rounds, AI-assisted evidence, and human decisions at every stage.',
      canonicalPath: '/',
    });
  }
}
