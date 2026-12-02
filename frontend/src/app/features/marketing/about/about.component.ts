import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SeoService } from '../../../core/services/seo.service';
import { AUTH_LINKS } from '../marketing-links';

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [CommonModule, RouterLink],
  host: {
    class: 'flex-1 flex flex-col w-full',
  },
  template: `
    <div class="site-container page-shell space-y-10">
      <!-- SECTION 1: HEADER & 3 PRINCIPLE CARDS -->
      <section class="space-y-8">
        <div class="max-w-2xl">
          <p
            class="text-[12px] uppercase font-semibold tracking-[0.08em] text-[var(--primary)] mt-0 mb-3"
          >
            Our Mission
          </p>
          <h1 class="page-headline text-[var(--text-primary)] m-0">Why InSyncHire</h1>
          <p class="mt-2 text-[15px] sm:text-base text-[var(--text-secondary)] subline-text m-0">
            We build structured hiring tools that keep humans in control.
          </p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div
            class="site-card p-6 sm:p-7 bg-[var(--surface-card)] min-h-[240px] flex flex-col justify-center gap-3.5"
          >
            <span
              class="font-serif text-[36px] leading-none font-semibold text-[var(--primary)] block"
              >01</span
            >
            <h2
              class="text-[22px] leading-[1.3] font-semibold text-[var(--text-primary)] m-0"
              style="text-wrap: balance;"
            >
              Human decisions
            </h2>
            <p
              class="text-[16px] leading-relaxed text-[var(--text-secondary)] m-0"
              style="text-wrap: balance;"
            >
              AI surfaces evidence. People make every hiring decision.
            </p>
          </div>

          <div
            class="site-card p-6 sm:p-7 bg-[var(--surface-card)] min-h-[240px] flex flex-col justify-center gap-3.5"
          >
            <span
              class="font-serif text-[36px] leading-none font-semibold text-[var(--primary)] block"
              >02</span
            >
            <h2
              class="text-[22px] leading-[1.3] font-semibold text-[var(--text-primary)] m-0"
              style="text-wrap: balance;"
            >
              Tenant isolation
            </h2>
            <p
              class="text-[16px] leading-relaxed text-[var(--text-secondary)] m-0"
              style="text-wrap: balance;"
            >
              Each company's data lives in its own database.
            </p>
          </div>

          <div
            class="site-card p-6 sm:p-7 bg-[var(--surface-card)] min-h-[240px] flex flex-col justify-center gap-3.5"
          >
            <span
              class="font-serif text-[36px] leading-none font-semibold text-[var(--primary)] block"
              >03</span
            >
            <h2
              class="text-[22px] leading-[1.3] font-semibold text-[var(--text-primary)] m-0"
              style="text-wrap: balance;"
            >
              Defensible evidence
            </h2>
            <p
              class="text-[16px] leading-relaxed text-[var(--text-secondary)] m-0"
              style="text-wrap: balance;"
            >
              Every round leaves a structured, reviewable record.
            </p>
          </div>
        </div>
      </section>

      <!-- SECTION 2: CLOSING CTA -->
      <section
        class="site-card p-6 sm:p-8 bg-[var(--surface-card)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div>
          <h2 class="text-lg font-semibold text-[var(--text-primary)] m-0">Ready to start?</h2>
          <p class="text-[15px] text-[var(--text-secondary)] mt-1.5 m-0">
            Build a structured hiring process with your team today.
          </p>
        </div>
        <a
          [routerLink]="authLinks.signup"
          class="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[var(--primary)] text-[var(--primary-contrast)] text-sm font-semibold hover:opacity-95 transition-opacity min-h-[44px] shrink-0"
        >
          Start free
        </a>
      </section>
    </div>
  `,
})
export class AboutComponent implements OnInit {
  private readonly seo = inject(SeoService);

  readonly authLinks = AUTH_LINKS;

  ngOnInit(): void {
    this.seo.setMeta({
      title: 'Why InSyncHire',
      description: 'Why InSyncHire: We build structured hiring tools that keep humans in control.',
      canonicalPath: '/about',
    });
  }
}
