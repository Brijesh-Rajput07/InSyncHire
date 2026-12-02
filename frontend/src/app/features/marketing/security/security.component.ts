import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SeoService } from '../../../core/services/seo.service';
import { CONTACT_LINK } from '../marketing-links';

@Component({
  selector: 'app-security',
  standalone: true,
  imports: [CommonModule, RouterLink],
  host: {
    class: 'flex-1 flex flex-col w-full',
  },
  template: `
    <div class="site-container page-shell space-y-7">
      <!-- SECTION 1: HEADER & 3-BOX DIAGRAM WITH ANIMATED SVG CONNECTORS -->
      <section class="space-y-5">
        <div class="max-w-2xl">
          <p
            class="text-[12px] uppercase font-semibold tracking-[0.08em] text-[var(--primary)] mt-0 mb-3"
          >
            Security Architecture
          </p>
          <h1 class="page-headline text-[var(--text-primary)] m-0">Security you can inspect</h1>
          <p class="mt-1.5 text-[15px] sm:text-base text-[var(--text-secondary)] subline-text m-0">
            Every evaluation is isolated and approved by your team.
          </p>
        </div>

        <!-- 3-box Architecture Diagram: equal top and height on desktop -->
        <div class="site-card p-6 bg-[var(--surface-card)]">
          <div
            class="flex flex-col md:grid md:grid-cols-[1fr_auto_1fr_auto_1fr] items-stretch gap-3"
          >
            <!-- Box 1 -->
            <div
              class="security-flow-box w-full p-5 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] text-center flex flex-col justify-center"
            >
              <span
                class="text-[12px] font-semibold uppercase tracking-wider text-[var(--primary)] block mb-1"
                >01 Client</span
              >
              <h2 class="text-[18px] leading-[1.3] font-semibold text-[var(--text-primary)] m-0">
                Verified session
              </h2>
              <p class="text-[15px] text-[var(--text-muted)] mt-1.5 m-0">Strict, secure cookies.</p>
            </div>

            <!-- SVG Connector 1 -> 2 -->
            <div
              class="hidden md:flex items-center justify-center w-12 shrink-0"
              aria-hidden="true"
            >
              <svg class="w-12 h-6" viewBox="0 0 48 24" fill="none">
                <line
                  x1="2"
                  y1="12"
                  x2="38"
                  y2="12"
                  stroke="var(--primary)"
                  stroke-width="2"
                  class="animate-dash-flow"
                />
                <polyline
                  points="32,6 40,12 32,18"
                  stroke="var(--primary)"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </div>
            <div
              class="flex md:hidden items-center justify-center h-8 shrink-0 py-1"
              aria-hidden="true"
            >
              <svg class="w-6 h-8" viewBox="0 0 24 32" fill="none">
                <line
                  x1="12"
                  y1="2"
                  x2="12"
                  y2="22"
                  stroke="var(--primary)"
                  stroke-width="2"
                  class="animate-dash-flow"
                />
                <polyline
                  points="6,18 12,26 18,18"
                  stroke="var(--primary)"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </div>

            <!-- Box 2 -->
            <div
              class="security-flow-box w-full p-5 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] text-center flex flex-col justify-center"
            >
              <span
                class="text-[12px] font-semibold uppercase tracking-wider text-[var(--primary)] block mb-1"
                >02 Gateway</span
              >
              <h2 class="text-[18px] leading-[1.3] font-semibold text-[var(--text-primary)] m-0">
                Sign-in checks
              </h2>
              <p class="text-[15px] text-[var(--text-muted)] mt-1.5 m-0">
                Work-email code and session checks.
              </p>
            </div>

            <!-- SVG Connector 2 -> 3 -->
            <div
              class="hidden md:flex items-center justify-center w-12 shrink-0"
              aria-hidden="true"
            >
              <svg class="w-12 h-6" viewBox="0 0 48 24" fill="none">
                <line
                  x1="2"
                  y1="12"
                  x2="38"
                  y2="12"
                  stroke="var(--primary)"
                  stroke-width="2"
                  class="animate-dash-flow"
                />
                <polyline
                  points="32,6 40,12 32,18"
                  stroke="var(--primary)"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </div>
            <div
              class="flex md:hidden items-center justify-center h-8 shrink-0 py-1"
              aria-hidden="true"
            >
              <svg class="w-6 h-8" viewBox="0 0 24 32" fill="none">
                <line
                  x1="12"
                  y1="2"
                  x2="12"
                  y2="22"
                  stroke="var(--primary)"
                  stroke-width="2"
                  class="animate-dash-flow"
                />
                <polyline
                  points="6,18 12,26 18,18"
                  stroke="var(--primary)"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </div>

            <!-- Box 3 -->
            <div
              class="security-flow-box w-full p-5 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] text-center flex flex-col justify-center"
            >
              <span
                class="text-[12px] font-semibold uppercase tracking-wider text-[var(--primary)] block mb-1"
                >03 Database</span
              >
              <h2 class="text-[18px] leading-[1.3] font-semibold text-[var(--text-primary)] m-0">
                Isolated data
              </h2>
              <p class="text-[15px] text-[var(--text-muted)] mt-1.5 m-0">
                One database per company.
              </p>
            </div>
          </div>
        </div>
      </section>

      <!-- SECTION 2: 4 PILLARS IN 2X2 GRID (title 18px, body 15px => 1.2x ratio, generous padding for >= 55% main) -->
      <section class="flex flex-col gap-5">
        <div id="security-pillars-grid" class="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div class="site-card p-6 bg-[var(--surface-card)]">
            <h2 class="text-[18px] leading-[1.3] font-semibold text-[var(--text-primary)] m-0">
              Tenant isolation
            </h2>
            <p class="mt-2 text-[15px] text-[var(--text-secondary)] m-0 leading-relaxed">
              Each company's data lives in its own database.
            </p>
          </div>

          <div class="site-card p-6 bg-[var(--surface-card)]">
            <h2 class="text-[18px] leading-[1.3] font-semibold text-[var(--text-primary)] m-0">
              Secure sessions
            </h2>
            <p class="mt-2 text-[15px] text-[var(--text-secondary)] m-0 leading-relaxed">
              Sessions live in secure cookies, never browser storage.
            </p>
          </div>

          <div class="site-card p-6 bg-[var(--surface-card)]">
            <h2 class="text-[18px] leading-[1.3] font-semibold text-[var(--text-primary)] m-0">
              Domain verification
            </h2>
            <p class="mt-2 text-[15px] text-[var(--text-secondary)] m-0 leading-relaxed">
              Companies must verify a work email domain.
            </p>
          </div>

          <div class="site-card p-6 bg-[var(--surface-card)]">
            <h2 class="text-[18px] leading-[1.3] font-semibold text-[var(--text-primary)] m-0">
              Human approval
            </h2>
            <p class="mt-2 text-[15px] text-[var(--text-secondary)] m-0 leading-relaxed">
              AI suggests. A person approves every decision.
            </p>
          </div>
        </div>

        <p id="security-roadmap-line" class="text-sm text-[var(--text-muted)] text-center my-0">
          On the roadmap: SOC 2, SSO, video, billing.
        </p>

        <div class="flex justify-center">
          <a
            id="security-talk-cta"
            [routerLink]="contactLink"
            class="inline-flex items-center justify-center px-6 py-2.5 rounded-lg bg-[var(--primary)] text-[var(--primary-contrast)] text-sm font-semibold hover:opacity-90 active:scale-95 transition-all shadow-sm min-h-[44px] cursor-pointer"
          >
            Talk to us
          </a>
        </div>
      </section>
    </div>
  `,
})
export class SecurityComponent implements OnInit {
  private readonly seo = inject(SeoService);

  readonly contactLink = CONTACT_LINK;

  ngOnInit(): void {
    this.seo.setMeta({
      title: 'Security Architecture',
      description: 'Every evaluation is isolated and approved by your team.',
      canonicalPath: '/security',
    });
  }
}
