import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MotionService } from '../../../core/services/motion.service';
import { CookieConsentService } from '../../../core/services/cookie-consent.service';
import { LogoComponent } from '../../../shared/components/logo/logo.component';
import { ThemePickerComponent } from '../../../shared/components/theme-picker/theme-picker.component';

@Component({
  selector: 'app-marketing-footer',
  standalone: true,
  imports: [CommonModule, RouterLink, LogoComponent, ThemePickerComponent],
  template: `
    <footer
      class="border-t border-[var(--border)] bg-[var(--surface-card)] text-[var(--text-secondary)] py-10 lg:py-16 safe-bottom select-none text-xs"
      role="contentinfo"
    >
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <!-- Brand & Tagline Header (Logo + One line blurb) -->
        <div class="space-y-3 max-w-xl">
          <app-logo [variant]="'horizontal'" [size]="24" [collapseOnMobile]="false"></app-logo>
          <p class="text-xs text-[var(--text-muted)] leading-relaxed">
            Structured interviews with AI-assisted evidence and human decisions.
          </p>
        </div>

        <!-- Desktop: 4 Columns / Mobile: 2 Compact Columns with no empty space -->
        <div class="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8 lg:gap-12">
          <!-- Col 1: Product -->
          <div class="space-y-3">
            <h3
              class="font-bold font-mono uppercase tracking-wider text-[var(--text-primary)] text-xs"
            >
              Product
            </h3>
            <ul class="space-y-2">
              <li>
                <a
                  routerLink="/features"
                  class="hover:text-[var(--text-primary)] transition-colors py-1 inline-block"
                >
                  Features
                </a>
              </li>
              <li>
                <a
                  routerLink="/how-it-works"
                  class="hover:text-[var(--text-primary)] transition-colors py-1 inline-block"
                >
                  How It Works
                </a>
              </li>
              <li>
                <a
                  routerLink="/pricing"
                  class="hover:text-[var(--text-primary)] transition-colors py-1 inline-block"
                >
                  Preview Pricing
                </a>
              </li>
              <li>
                <a
                  routerLink="/features"
                  class="hover:text-[var(--text-primary)] transition-colors py-1 inline-block"
                >
                  Configurable Rounds
                </a>
              </li>
            </ul>
          </div>

          <!-- Col 2: Security & Trust -->
          <div class="hidden sm:block space-y-3">
            <h3
              class="font-bold font-mono uppercase tracking-wider text-[var(--text-primary)] text-xs"
            >
              Security
            </h3>
            <ul class="space-y-2">
              <li>
                <a
                  routerLink="/security"
                  class="hover:text-[var(--text-primary)] transition-colors py-1 inline-block"
                >
                  Tenant Isolation
                </a>
              </li>
              <li>
                <a
                  routerLink="/security"
                  class="hover:text-[var(--text-primary)] transition-colors py-1 inline-block"
                >
                  PostgreSQL RLS
                </a>
              </li>
              <li>
                <a
                  routerLink="/security"
                  class="hover:text-[var(--text-primary)] transition-colors py-1 inline-block"
                >
                  5-Layer Guardrails
                </a>
              </li>
              <li>
                <a
                  routerLink="/security"
                  class="hover:text-[var(--text-primary)] transition-colors py-1 inline-block"
                >
                  Activity Audit Log
                </a>
              </li>
            </ul>
          </div>

          <!-- Col 3: Company -->
          <div class="space-y-3">
            <h3
              class="font-bold font-mono uppercase tracking-wider text-[var(--text-primary)] text-xs"
            >
              Company
            </h3>
            <ul class="space-y-2">
              <li>
                <a
                  routerLink="/about"
                  class="hover:text-[var(--text-primary)] transition-colors py-1 inline-block"
                >
                  About
                </a>
              </li>
              <li>
                <a
                  routerLink="/jobs"
                  class="hover:text-[var(--text-primary)] transition-colors py-1 inline-flex items-center gap-1.5"
                >
                  <span>Open Roles</span>
                  <span
                    class="text-[9px] font-mono px-1 py-0.2 rounded bg-[var(--surface-elevated)] text-[var(--ai)] border border-[var(--border)]"
                  >
                    Hiring
                  </span>
                </a>
              </li>
              <li>
                <a
                  routerLink="/contact"
                  class="hover:text-[var(--text-primary)] transition-colors py-1 inline-block"
                >
                  Contact
                </a>
              </li>
              <li>
                <a
                  routerLink="/maintenance"
                  class="hover:text-[var(--text-primary)] transition-colors py-1 inline-block"
                >
                  Status
                </a>
              </li>
            </ul>
          </div>

          <!-- Col 4: Legal (Desktop only) -->
          <div class="hidden sm:block space-y-3">
            <h3
              class="font-bold font-mono uppercase tracking-wider text-[var(--text-primary)] text-xs"
            >
              Legal
            </h3>
            <ul class="space-y-2">
              <li>
                <a
                  routerLink="/privacy"
                  class="hover:text-[var(--text-primary)] transition-colors py-1 inline-block"
                >
                  Privacy Policy
                </a>
              </li>
              <li>
                <a
                  routerLink="/terms"
                  class="hover:text-[var(--text-primary)] transition-colors py-1 inline-block"
                >
                  Terms of Service
                </a>
              </li>
              <li>
                <a
                  routerLink="/cookie-policy"
                  class="hover:text-[var(--text-primary)] transition-colors py-1 inline-block"
                >
                  Cookie Policy
                </a>
              </li>
              <li>
                <button
                  type="button"
                  class="text-left hover:text-[var(--text-primary)] transition-colors py-1 min-h-[32px] cursor-pointer"
                  (click)="cookieService.openPreferences()"
                  aria-label="Open cookie preferences modal"
                >
                  Cookies
                </button>
              </li>
            </ul>
          </div>
        </div>

        <!-- Single Row for Mobile Legal Links -->
        <div
          class="flex sm:hidden flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-[var(--text-muted)] pt-2 border-t border-[var(--border)]"
        >
          <a routerLink="/privacy" class="hover:text-[var(--text-primary)]">Privacy</a>
          <span>&bull;</span>
          <a routerLink="/terms" class="hover:text-[var(--text-primary)]">Terms</a>
          <span>&bull;</span>
          <button
            type="button"
            class="hover:text-[var(--text-primary)] cursor-pointer text-left"
            (click)="cookieService.openPreferences()"
            aria-label="Open cookie preferences modal"
          >
            Cookies
          </button>
        </div>

        <!-- Bottom Controls & Copyright Bar -->
        <div
          class="pt-6 border-t border-[var(--border)] flex flex-col md:flex-row items-center justify-between gap-6"
        >
          <!-- Controls (Theme Picker & Motion) -->
          <div class="flex flex-wrap items-center gap-4 text-xs font-mono">
            <!-- Theme Picker component (Single source of truth) -->
            <div class="flex items-center gap-2">
              <span class="text-[var(--text-muted)]">Theme:</span>
              <app-theme-picker data-testid="footer-theme-picker"></app-theme-picker>
            </div>

            <!-- Reduced Motion Toggle -->
            <button
              type="button"
              class="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] hover:border-[var(--border-subtle)] transition-colors cursor-pointer min-h-[44px]"
              (click)="motionService.toggleReducedMotion()"
              [attr.aria-pressed]="motionService.isReduced()"
              aria-label="Toggle reduced motion preference"
            >
              <span>Motion:</span>
              <span
                class="font-semibold"
                [class.text-[var(--primary)]]="!motionService.isReduced()"
                [class.text-[var(--ai)]]="motionService.isReduced()"
              >
                {{ motionService.isReduced() ? 'Reduced' : 'Full' }}
              </span>
            </button>
          </div>

          <!-- Copyright and Compliance Info -->
          <div class="text-[11px] text-[var(--text-muted)] text-center md:text-right space-y-1">
            <div>
              &copy; 2026 InSyncHire Inc. All rights reserved. Self-Hosted Fonts &bull; WCAG 2.2 AA.
            </div>
            <div>Humans decide; AI assists. Structured hiring infrastructure.</div>
          </div>
        </div>
      </div>
    </footer>
  `,
})
export class MarketingFooterComponent {
  readonly motionService = inject(MotionService);
  readonly cookieService = inject(CookieConsentService);
}
