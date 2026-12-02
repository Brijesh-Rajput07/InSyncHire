import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CookieConsentService } from '../../../core/services/cookie-consent.service';
import { LogoComponent } from '../../../shared/components/logo/logo.component';
import { ThemePickerComponent } from '../../../shared/components/theme-picker/theme-picker.component';
import { CONTACT_LINK } from '../marketing-links';

@Component({
  selector: 'app-marketing-footer',
  standalone: true,
  imports: [CommonModule, RouterLink, LogoComponent, ThemePickerComponent],
  template: `
    <footer
      class="border-t border-[var(--border)] bg-[var(--surface-bg)] text-[var(--text-secondary)] safe-bottom select-none text-[14px]"
      role="contentinfo"
    >
      <div
        class="site-container pt-2 pb-4 grid grid-cols-2 lg:grid-cols-[1fr_auto_1fr] items-center"
      >
        <!-- Left (Row 1 Col 1): Logo + Desktop copyright stacked underneath -->
        <div class="col-start-1 row-start-1 justify-self-start flex flex-col items-start gap-0.5">
          <a
            routerLink="/"
            class="inline-flex items-center shrink-0 min-h-[44px] lg:min-h-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] rounded"
            aria-label="InSyncHire footer home"
          >
            <app-logo [variant]="'horizontal'" [size]="18" [collapseOnMobile]="false"></app-logo>
          </a>
          <p
            class="hidden lg:block text-[12px] leading-[16px] text-[var(--text-muted)] tracking-wide m-0"
          >
            &copy; 2026 InSyncHire
          </p>
        </div>

        <!-- Center (Mobile Row 2 spanning 2 cols | Desktop Col 2 Row 1): Single shared nav -->
        <nav
          class="col-span-2 row-start-2 lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:justify-self-center w-full max-w-[290px] md:max-w-none mx-auto lg:mx-0 flex flex-wrap lg:flex-nowrap items-center justify-center gap-y-0 gap-x-[20px] lg:gap-6 text-[14px]"
          aria-label="Footer navigation"
        >
          <a
            routerLink="/features"
            class="min-h-[44px] lg:min-h-0 inline-flex items-center hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
          >
            Features
          </a>
          <a
            routerLink="/pricing"
            class="min-h-[44px] lg:min-h-0 inline-flex items-center hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
          >
            Pricing
          </a>
          <a
            routerLink="/security"
            class="min-h-[44px] lg:min-h-0 inline-flex items-center hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
          >
            Security
          </a>
          <a
            [routerLink]="contactLink"
            class="min-h-[44px] lg:min-h-0 inline-flex items-center hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
          >
            Contact
          </a>
          <a
            routerLink="/privacy"
            class="min-h-[44px] lg:min-h-0 inline-flex items-center hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
          >
            Privacy
          </a>
          <a
            routerLink="/terms"
            class="min-h-[44px] lg:min-h-0 inline-flex items-center hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
          >
            Terms
          </a>
          <button
            type="button"
            (click)="openCookies()"
            class="min-h-[44px] lg:min-h-0 inline-flex items-center hover:text-[var(--text-primary)] transition-colors whitespace-nowrap cursor-pointer text-inherit p-0 bg-transparent border-0 font-normal text-[14px]"
          >
            Cookies
          </button>
        </nav>

        <!-- Right (Row 1 Col 2 on mobile | Col 3 Row 1 on desktop): Single Theme button -->
        <div
          class="col-start-2 row-start-1 lg:col-start-3 lg:row-start-1 justify-self-end flex items-center justify-end"
        >
          <app-theme-picker [iconOnly]="true" data-testid="footer-theme-picker"></app-theme-picker>
        </div>

        <!-- Mobile Row 3: Copyright centered -->
        <div class="col-span-2 row-start-3 text-center pt-1 lg:hidden">
          <p class="text-[12px] text-[var(--text-muted)] tracking-wide m-0">
            &copy; 2026 InSyncHire
          </p>
        </div>
      </div>
    </footer>
  `,
})
export class MarketingFooterComponent {
  private readonly cookieService = inject(CookieConsentService);

  readonly contactLink = CONTACT_LINK;

  openCookies(): void {
    this.cookieService.openPreferences();
  }
}
