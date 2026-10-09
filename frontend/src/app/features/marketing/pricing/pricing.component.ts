import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { SeoService } from '../../../core/services/seo.service';
import { FaqAccordionComponent } from './faq-accordion.component';

export interface PricingTier {
  id: string;
  name: string;
  tagline: string;
  pricePerMonth: string;
  includedSeats: number;
  includedInterviews: number;
  features: string[];
}

@Component({
  selector: 'app-pricing',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, FaqAccordionComponent],
  template: `
    <div class="pricing-page max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-16">
      <!-- Page Header -->
      <div class="text-center max-w-3xl mx-auto space-y-4">
        <div class="flex items-center justify-center gap-2">
          <span
            class="px-2.5 py-0.5 rounded text-xs font-mono font-semibold uppercase bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--primary)]"
          >
            Preview Pricing
          </span>
          <span
            class="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-[var(--surface-subtle)] border border-[var(--border)] text-[var(--text-muted)]"
          >
            Non-Binding &bull; No Payment Required
          </span>
        </div>
        <h1
          class="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-[var(--text-primary)] tracking-tight"
        >
          Predictable Infrastructure Tiers
        </h1>
        <p class="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
          Technical hiring infrastructure built for defensible engineering decisions. Review
          standard plans or model capacity requirements below.
        </p>
      </div>

      <!-- SECTION 1: THREE TIER CARDS (Identical presentation, no 'Most popular' badge, no billing toggle) -->
      <section class="grid grid-cols-1 md:grid-cols-3 gap-8">
        @for (tier of tiers; track tier.id) {
          <div
            class="p-6 sm:p-8 rounded-2xl bg-[var(--surface-card)] border border-[var(--border)] shadow-md flex flex-col justify-between space-y-6"
          >
            <div class="space-y-5">
              <div>
                <h2 class="text-xl font-bold font-serif text-[var(--text-primary)]">
                  {{ tier.name }}
                </h2>
                <p class="text-xs text-[var(--text-muted)] mt-1">{{ tier.tagline }}</p>
              </div>

              <!-- Identical Price Heading: Large number + /mo suffix on all 3 -->
              <div class="space-y-1 border-b border-[var(--border)] pb-5">
                <div class="flex items-baseline gap-1.5">
                  <span class="text-4xl font-serif font-bold text-[var(--text-primary)]">
                    {{ tier.pricePerMonth }}
                  </span>
                  <span class="text-xs text-[var(--text-muted)] font-mono">/mo</span>
                </div>
                <div class="text-[11px] font-mono text-[var(--text-muted)]">
                  {{ tier.includedSeats }} seats &bull; {{ tier.includedInterviews }} interviews/mo
                </div>
              </div>

              <!-- Feature List -->
              <ul class="space-y-2.5 text-xs text-[var(--text-secondary)]">
                @for (feat of tier.features; track feat) {
                  <li class="flex items-start gap-2.5">
                    <span class="text-[var(--primary)] font-bold shrink-0">✓</span>
                    <span>{{ feat }}</span>
                  </li>
                }
              </ul>
            </div>

            <a
              routerLink="/contact"
              class="w-full py-3 px-4 rounded-lg text-xs font-semibold text-center transition-all min-h-[44px] flex items-center justify-center bg-[var(--surface-elevated)] text-[var(--text-primary)] border border-[var(--border)] hover:border-[var(--primary)] hover:bg-[var(--surface-subtle)]"
            >
              Sign Up for {{ tier.name }} Preview
            </a>
          </div>
        }
      </section>

      <!-- SECTION 2: INTERACTIVE USAGE ESTIMATOR -->
      <section
        class="p-6 sm:p-10 rounded-2xl bg-[var(--surface-card)] border border-[var(--border)] shadow-md space-y-8"
      >
        <div class="max-w-2xl space-y-2">
          <span class="text-xs font-mono font-bold uppercase text-[var(--primary)]">
            Capacity Modeling
          </span>
          <h2 class="text-2xl font-serif font-bold text-[var(--text-primary)]">
            Interactive Usage Estimator
          </h2>
          <p class="text-xs sm:text-sm text-[var(--text-secondary)]">
            Model infrastructure requirements based on active hiring manager seats and monthly
            interview volume.
          </p>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <!-- Sliders Left Pane (7 cols) -->
          <div class="lg:col-span-7 space-y-6">
            <!-- Slider 1: Active Interviewer Seats -->
            <div class="space-y-2">
              <div class="flex items-center justify-between text-xs font-mono">
                <label for="seats-slider" class="font-bold text-[var(--text-primary)]">
                  Active Interviewers &amp; Evaluators:
                </label>
                <span class="text-sm font-bold text-[var(--primary)]"> {{ seats() }} seats </span>
              </div>
              <input
                id="seats-slider"
                type="range"
                min="1"
                max="50"
                step="1"
                [ngModel]="seats()"
                (ngModelChange)="seats.set($event)"
                class="w-full accent-[var(--primary)] cursor-pointer"
              />
              <div class="flex justify-between text-[10px] font-mono text-[var(--text-muted)]">
                <span>1 seat</span>
                <span>25 seats</span>
                <span>50 seats</span>
              </div>
            </div>

            <!-- Slider 2: Monthly Technical Interviews -->
            <div class="space-y-2">
              <div class="flex items-center justify-between text-xs font-mono">
                <label for="interviews-slider" class="font-bold text-[var(--text-primary)]">
                  Monthly Technical Interviews:
                </label>
                <span class="text-sm font-bold text-[var(--primary)]">
                  {{ interviews() }} sessions
                </span>
              </div>
              <input
                id="interviews-slider"
                type="range"
                min="10"
                max="300"
                step="5"
                [ngModel]="interviews()"
                (ngModelChange)="interviews.set($event)"
                class="w-full accent-[var(--primary)] cursor-pointer"
              />
              <div class="flex justify-between text-[10px] font-mono text-[var(--text-muted)]">
                <span>10 sessions</span>
                <span>150 sessions</span>
                <span>300 sessions</span>
              </div>
            </div>
          </div>

          <!-- Dynamic Output Card Right Pane (5 cols) -->
          <div
            class="lg:col-span-5 p-6 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)] space-y-4"
          >
            <div class="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <span class="text-xs font-mono text-[var(--text-muted)] uppercase">
                Recommended Tier
              </span>
              <span
                class="text-xs font-mono font-bold px-2 py-0.5 rounded bg-[var(--surface-subtle)] border border-[var(--border)] text-[var(--primary)] uppercase"
              >
                {{ recommendedTier() }}
              </span>
            </div>

            <div class="space-y-1">
              <span class="text-xs text-[var(--text-muted)] font-mono block">Estimated Cost:</span>
              <div class="flex items-baseline gap-2">
                <span class="text-4xl font-serif font-bold text-[var(--text-primary)]">
                  {{ estimatedPrice() }}
                </span>
                <span class="text-xs text-[var(--text-muted)] font-mono">/mo</span>
              </div>
            </div>

            <div
              class="pt-2 border-t border-[var(--border)] text-xs text-[var(--text-secondary)] space-y-1"
            >
              <div class="flex items-center justify-between">
                <span>Effective cost per interview:</span>
                <span class="font-mono font-bold text-[var(--text-primary)]">
                  \${{ costPerInterview() }}
                </span>
              </div>
              <div class="text-[11px] text-[var(--text-muted)]">
                Preview estimates are illustrative. No billing info collected.
              </div>
            </div>

            <a
              routerLink="/contact"
              class="w-full py-2.5 px-4 rounded-lg text-xs font-semibold bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-95 text-center shadow-sm block min-h-[44px] flex items-center justify-center"
            >
              Request Infrastructure Access
            </a>
          </div>
        </div>
      </section>

      <!-- SECTION 3: FAQ ACCORDION (Relocated from Home) -->
      <section class="space-y-8">
        <div class="text-center max-w-2xl mx-auto space-y-3">
          <span class="text-xs font-mono font-bold uppercase text-[var(--primary)]">
            Frequently Asked Questions
          </span>
          <h2 class="text-2xl sm:text-3xl font-serif font-bold text-[var(--text-primary)]">
            Platform &amp; Pricing FAQ
          </h2>
          <p class="text-xs sm:text-sm text-[var(--text-secondary)]">
            Details on our security isolation, human-in-the-loop controls, and preview tiers.
          </p>
        </div>

        <app-faq-accordion></app-faq-accordion>
      </section>
    </div>
  `,
})
export class PricingComponent implements OnInit {
  private readonly seo = inject(SeoService);

  readonly tiers: PricingTier[] = [
    {
      id: 'seed',
      name: 'Seed',
      tagline: 'Foundational infrastructure for early engineering teams',
      pricePerMonth: '$199',
      includedSeats: 5,
      includedInterviews: 25,
      features: [
        '5 active interviewer seats',
        '25 monthly structured interviews',
        'Up to 5 configurable rounds per pipeline',
        'PostgreSQL Row-Level Security isolation',
        'Standard 5-layer AI guardrails',
        'Advisory integrity signals & audit logs',
      ],
    },
    {
      id: 'growth',
      name: 'Growth',
      tagline: 'High-throughput scaling for growing engineering departments',
      pricePerMonth: '$499',
      includedSeats: 20,
      includedInterviews: 100,
      features: [
        '20 active interviewer seats',
        '100 monthly structured interviews',
        'Full 1 to 10 configurable round pipelines',
        'PostgreSQL RLS with dedicated schema partition',
        '5-layer AI guardrails with custom rule presets',
        'Multi-evaluator consensus & blind calibration',
      ],
    },
    {
      id: 'enterprise',
      name: 'Enterprise',
      tagline: 'Custom isolation and dedicated infrastructure clusters',
      pricePerMonth: '$1,299',
      includedSeats: 50,
      includedInterviews: 300,
      features: [
        '50+ active interviewer seats',
        'Custom interview volume budgeting',
        'Custom pipeline templates & rubric schemas',
        'Dedicated database cluster & VPC peering roadmap',
        'Enterprise compliance policies & custom guardrails',
        'Dedicated technical account manager',
      ],
    },
  ];

  readonly seats = signal<number>(10);
  readonly interviews = signal<number>(50);

  readonly recommendedTier = computed(() => {
    if (this.seats() <= 5 && this.interviews() <= 25) return 'Seed';
    if (this.seats() <= 20 && this.interviews() <= 100) return 'Growth';
    return 'Enterprise';
  });

  readonly estimatedPrice = computed(() => {
    const tier = this.recommendedTier();
    if (tier === 'Seed') return '$199';
    if (tier === 'Growth') return '$499';
    return '$1,299';
  });

  readonly costPerInterview = computed(() => {
    const count = this.interviews();
    if (count <= 0) return '0.00';
    const priceNum =
      this.recommendedTier() === 'Seed' ? 199 : this.recommendedTier() === 'Growth' ? 499 : 1299;
    return (priceNum / count).toFixed(2);
  });

  ngOnInit(): void {
    this.seo.setMeta({
      title: 'Preview Pricing — Seed, Growth & Enterprise Tiers',
      description:
        'Preview infrastructure tiers for InSyncHire. $199, $499, and $1,299/mo plans with interactive usage modeling and platform FAQ.',
      canonicalPath: '/pricing',
    });
  }
}
