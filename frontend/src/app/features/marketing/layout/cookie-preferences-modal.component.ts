import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CookieConsentService } from '../../../core/services/cookie-consent.service';

@Component({
  selector: 'app-cookie-preferences-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (cookieService.showPreferencesModal()) {
      <div
        class="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cookie-modal-title"
      >
        <!-- Backdrop -->
        <div
          class="fixed inset-0 bg-black/60 backdrop-blur-sm animate-fade-in"
          (click)="cookieService.closePreferences()"
          aria-hidden="true"
        ></div>

        <!-- Dialog Card -->
        <div
          class="relative w-full max-w-lg bg-[var(--surface-card)] border border-[var(--border)] rounded-xl shadow-2xl p-6 space-y-6 z-10 animate-scale-in"
        >
          <div class="flex items-start justify-between border-b border-[var(--border)] pb-4">
            <div>
              <h2
                id="cookie-modal-title"
                class="text-lg font-serif font-bold text-[var(--text-primary)]"
              >
                Cookie &amp; Storage Preferences
              </h2>
              <p class="text-xs text-[var(--text-muted)] mt-1">
                InSyncHire operates on a strict zero-ad-tracking and essential-only architecture.
              </p>
            </div>
            <button
              type="button"
              class="min-h-[44px] min-w-[44px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded"
              (click)="cookieService.closePreferences()"
              aria-label="Close cookie preferences modal"
            >
              ✕
            </button>
          </div>

          <div class="space-y-4 text-xs">
            <!-- Essential Cookies (Locked Active) -->
            <div
              class="p-3.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] space-y-1.5"
            >
              <div class="flex items-center justify-between">
                <span class="font-bold text-sm text-[var(--text-primary)]"
                  >Strictly Essential Cookies</span
                >
                <span
                  class="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-[var(--surface-subtle)] border border-[var(--border)] text-[var(--primary)]"
                >
                  Always Active
                </span>
              </div>
              <p class="text-[var(--text-secondary)] leading-relaxed">
                Required for core authentication (httpOnly SameSite=Strict cookies), encrypted CSRF
                tokens, session fingerprint validation, and your selected theme choice. The site
                cannot function safely without these.
              </p>
            </div>

            <!-- Analytics Trackers (Disabled / None) -->
            <div
              class="p-3.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] opacity-70 space-y-1.5"
            >
              <div class="flex items-center justify-between">
                <span class="font-bold text-sm text-[var(--text-primary)]"
                  >Behavioral &amp; Third-Party Analytics</span
                >
                <span
                  class="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-[var(--surface-subtle)] text-[var(--text-muted)]"
                >
                  None Deployed
                </span>
              </div>
              <p class="text-[var(--text-secondary)] leading-relaxed">
                We do not embed Google Analytics, Meta Pixels, or third-party trackers. All
                technical performance audits are measured through self-hosted, aggregate telemetry.
              </p>
            </div>

            <!-- Marketing Cookies (Disabled / None) -->
            <div
              class="p-3.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] opacity-70 space-y-1.5"
            >
              <div class="flex items-center justify-between">
                <span class="font-bold text-sm text-[var(--text-primary)]"
                  >Targeted Advertising &amp; Marketing</span
                >
                <span
                  class="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-[var(--surface-subtle)] text-[var(--text-muted)]"
                >
                  Disabled
                </span>
              </div>
              <p class="text-[var(--text-secondary)] leading-relaxed">
                InSyncHire does not sell data, engage in ad re-targeting, or profile candidate
                evaluations across third parties.
              </p>
            </div>
          </div>

          <div class="pt-2 flex items-center justify-end gap-3 border-t border-[var(--border)]">
            <button
              type="button"
              class="px-4 py-2 rounded-md text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] min-h-[44px]"
              (click)="cookieService.closePreferences()"
            >
              Cancel
            </button>
            <button
              type="button"
              class="px-5 py-2 rounded-md text-xs font-semibold bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-95 shadow-sm min-h-[44px]"
              (click)="cookieService.savePreferences({})"
            >
              Save Preferences
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class CookiePreferencesModalComponent {
  readonly cookieService = inject(CookieConsentService);
}
