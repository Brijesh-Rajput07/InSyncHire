import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SeoService } from '../../../core/services/seo.service';
import { AUTH_LINKS, CONTACT_LINK } from '../marketing-links';

export interface PricingPlan {
  name: string;
  price: string;
  bullets: string[];
  cta: string;
  link: string;
}

@Component({
  selector: 'app-pricing',
  standalone: true,
  imports: [CommonModule, RouterLink],
  host: {
    class: 'flex-1 flex flex-col w-full',
  },
  template: `
    <div class="site-container page-shell space-y-8">
      <!-- SECTION 1: HEADER & 3 EQUAL PRICING CARDS -->
      <section class="space-y-8">
        <div class="max-w-2xl">
          <p
            class="text-[12px] uppercase font-semibold tracking-[0.08em] text-[var(--primary)] mt-0 mb-3"
          >
            Pricing Plans
          </p>
          <h1 class="page-headline text-[var(--text-primary)] m-0">Simple, transparent pricing</h1>
          <p class="mt-2 text-[15px] sm:text-base text-[var(--text-secondary)] subline-text m-0">
            Choose a tier suited for your current hiring needs.
          </p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          @for (plan of plans; track plan.name) {
            <div
              class="pricing-card site-card p-8 flex flex-col h-full md:min-h-[430px] transition-colors"
              [style.border-width.px]="1"
              [style.border-style]="'solid'"
              [style.border-color]="plan.name === 'Growth' ? 'var(--primary)' : 'var(--border)'"
              [style.box-shadow]="
                plan.name === 'Growth' ? '0 0 0 1px var(--primary) inset' : 'none'
              "
              [style.background]="
                plan.name === 'Growth'
                  ? 'color-mix(in srgb, var(--primary) 6%, var(--surface-card))'
                  : 'var(--surface-card)'
              "
            >
              <div>
                <h2
                  class="pricing-title text-[20px] leading-[28px] font-semibold text-[var(--text-primary)] m-0"
                >
                  {{ plan.name }}
                </h2>
                <div class="mt-3 flex items-baseline gap-1.5">
                  <span
                    class="pricing-price text-[56px] leading-none font-serif font-semibold text-[var(--text-primary)]"
                    >{{ plan.price }}</span
                  >
                  <span class="text-sm text-[var(--text-muted)]">/month</span>
                </div>
              </div>

              <ul
                class="pt-4 pb-2 border-t border-[var(--border)] text-[15px] text-[var(--text-secondary)] list-none p-0 my-5"
              >
                @for (bullet of plan.bullets; track bullet) {
                  <li class="flex items-center gap-2.5 min-h-[44px]">
                    <span class="text-[var(--primary)] text-sm font-bold" aria-hidden="true"
                      >&check;</span
                    >
                    <span>{{ bullet }}</span>
                  </li>
                }
              </ul>

              <a
                [routerLink]="plan.link"
                class="pricing-cta w-full py-2.5 px-4 rounded-lg text-sm font-medium text-center transition-colors min-h-[44px] flex items-center justify-center mt-auto"
                [class.bg-[var(--primary)]]="plan.name === 'Growth'"
                [class.text-[var(--primary-contrast)]]="plan.name === 'Growth'"
                [class.bg-[var(--surface-elevated)]]="plan.name !== 'Growth'"
                [class.text-[var(--text-primary)]]="plan.name !== 'Growth'"
                [class.border]="plan.name !== 'Growth'"
                [class.border-[var(--border)]]="plan.name !== 'Growth'"
                [class.hover:border-[var(--primary)]]="plan.name !== 'Growth'"
              >
                {{ plan.cta }}
              </a>
            </div>
          }
        </div>

        <p class="text-sm text-[var(--text-muted)] text-center m-0">
          Preview pricing, billing is not live yet.
        </p>
      </section>
    </div>
  `,
})
export class PricingComponent implements OnInit {
  private readonly seo = inject(SeoService);

  readonly plans: PricingPlan[] = [
    {
      name: 'Starter',
      price: '$49',
      bullets: [
        '10 active interview rounds',
        '1 team administrator seat',
        'Automated rubric scorecards',
        'Standard email support',
      ],
      cta: 'Start free',
      link: AUTH_LINKS.signup,
    },
    {
      name: 'Growth',
      price: '$129',
      bullets: [
        '50 active interview rounds',
        '5 team administrator seats',
        'Custom evaluation rubrics',
        'Priority support response',
      ],
      cta: 'Start free',
      link: AUTH_LINKS.signup,
    },
    {
      name: 'Scale',
      price: '$299',
      bullets: [
        'Unlimited active interview rounds',
        'Unlimited team seats',
        'Priority onboarding',
        'Dedicated account manager',
      ],
      cta: 'Contact us',
      link: CONTACT_LINK,
    },
  ];

  ngOnInit(): void {
    this.seo.setMeta({
      title: 'Pricing Plans',
      description:
        'Simple, transparent pricing: Starter $49, Growth $129, and Scale $299 per month.',
      canonicalPath: '/pricing',
    });
  }
}
