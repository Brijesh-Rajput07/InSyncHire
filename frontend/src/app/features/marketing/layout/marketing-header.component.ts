import { Component, inject, signal, HostListener, PLATFORM_ID, OnDestroy } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { LogoComponent } from '../../../shared/components/logo/logo.component';
import { ThemePickerComponent } from '../../../shared/components/theme-picker/theme-picker.component';
import { AUTH_LINKS, CONTACT_LINK } from '../marketing-links';

@Component({
  selector: 'app-marketing-header',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, LogoComponent, ThemePickerComponent],
  host: {
    class: 'sticky top-0 z-50 w-full block',
  },
  template: `
    <header
      id="app-header"
      class="sticky top-0 z-50 w-full h-[56px] lg:h-[64px] bg-[var(--surface-bg)]/85 backdrop-blur-md border-b border-[var(--border)] transition-shadow duration-200 select-none whitespace-nowrap safe-top"
      [class.shadow-sm]="isScrolled()"
      [attr.data-scrolled]="isScrolled()"
    >
      <div
        class="site-container h-full flex items-center justify-between gap-2 sm:gap-4 whitespace-nowrap"
      >
        <!-- Left: Logo & Desktop Navigation -->
        <div class="flex items-center gap-6 lg:gap-8 whitespace-nowrap shrink-0">
          <a
            routerLink="/"
            class="header-logo-wrap flex items-center shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] rounded-md whitespace-nowrap"
            aria-label="InSyncHire home"
          >
            <app-logo [variant]="'horizontal'" [size]="28" [collapseOnMobile]="true"></app-logo>
          </a>

          <!-- Desktop Navigation: Full nav only at >= 1024px (Inter 500 fixed, 14px) -->
          <nav
            class="hidden lg:flex items-center gap-1 text-[14px] font-sans font-medium text-[var(--text-secondary)] whitespace-nowrap"
            aria-label="Main Navigation"
          >
            <!-- Features link -->
            <a
              routerLink="/features"
              routerLinkActive="nav-link-active text-[var(--text-primary)]"
              class="px-3 py-2 rounded-md hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors min-h-[44px] inline-flex items-center whitespace-nowrap text-[14px] font-sans font-medium"
            >
              <span
                class="nav-link-text relative inline-flex items-center py-1 after:content-[''] after:absolute after:left-0 after:right-0 after:-bottom-0.5 after:h-[2px] after:rounded-none"
              >
                Features
              </span>
            </a>

            <!-- Security link -->
            <a
              routerLink="/security"
              routerLinkActive="nav-link-active text-[var(--text-primary)]"
              class="px-3 py-2 rounded-md hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors min-h-[44px] inline-flex items-center whitespace-nowrap text-[14px] font-sans font-medium"
            >
              <span
                class="nav-link-text relative inline-flex items-center py-1 after:content-[''] after:absolute after:left-0 after:right-0 after:-bottom-0.5 after:h-[2px] after:rounded-none"
              >
                Security
              </span>
            </a>

            <!-- Pricing link -->
            <a
              routerLink="/pricing"
              routerLinkActive="nav-link-active text-[var(--text-primary)]"
              class="px-3 py-2 rounded-md hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors min-h-[44px] inline-flex items-center whitespace-nowrap text-[14px] font-sans font-medium"
            >
              <span
                class="nav-link-text relative inline-flex items-center py-1 after:content-[''] after:absolute after:left-0 after:right-0 after:-bottom-0.5 after:h-[2px] after:rounded-none"
              >
                Pricing
              </span>
            </a>

            <!-- About link -->
            <a
              routerLink="/about"
              routerLinkActive="nav-link-active text-[var(--text-primary)]"
              class="px-3 py-2 rounded-md hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors min-h-[44px] inline-flex items-center whitespace-nowrap text-[14px] font-sans font-medium"
            >
              <span
                class="nav-link-text relative inline-flex items-center py-1 after:content-[''] after:absolute after:left-0 after:right-0 after:-bottom-0.5 after:h-[2px] after:rounded-none"
              >
                About
              </span>
            </a>
          </nav>
        </div>

        <!-- Flex Spacer -->
        <div class="flex-1 min-w-[8px]"></div>

        <!-- Right: Actions (Desktop & Mobile) -->
        <div class="flex items-center gap-2 sm:gap-3 shrink-0 whitespace-nowrap">
          <!-- Sign In: Text Link -->
          <a
            [routerLink]="authLinks.login"
            class="hidden sm:inline-flex items-center text-[14px] font-sans font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-2 py-2 transition-colors whitespace-nowrap min-h-[44px]"
          >
            Sign in
          </a>

          <!-- Start free: Button -->
          <a
            [routerLink]="authLinks.signup"
            class="inline-flex items-center justify-center px-3.5 sm:px-4 py-2 rounded-lg text-[14px] font-sans font-semibold bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-90 active:scale-95 transition-all shadow-sm whitespace-nowrap min-h-[44px]"
          >
            Start free
          </a>

          <!-- Mobile Hamburger Menu Button (< 1024px) -->
          <button
            type="button"
            id="mobile-menu-trigger"
            data-testid="header-mobile-toggle"
            class="lg:hidden p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] rounded-lg min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer transition-colors"
            (click)="toggleMobileDrawer()"
            aria-label="Open main menu"
            [attr.aria-expanded]="mobileDrawerOpen()"
          >
            <svg
              class="w-6 h-6 shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>
        </div>
      </div>
    </header>

    <!-- Mobile Navigation Drawer (< 1024px) -->
    @if (mobileDrawerOpen()) {
      <div
        id="mobile-drawer"
        class="fixed inset-0 z-50 lg:hidden flex"
        role="dialog"
        aria-modal="true"
        aria-label="Mobile Navigation"
      >
        <!-- Backdrop -->
        <div
          class="fixed inset-0 bg-black/60 backdrop-blur-sm animate-fade-in"
          (click)="closeMobileDrawer()"
          aria-hidden="true"
        ></div>

        <!-- Drawer Content -->
        <div
          id="mobile-drawer-panel"
          class="relative h-full border-r border-[var(--border)] flex flex-col justify-between shadow-2xl z-10 overflow-y-auto opacity-100"
          style="width: min(320px, 85vw); background-color: var(--color-surface); backdrop-filter: none; -webkit-backdrop-filter: none;"
        >
          <div>
            <div class="h-[64px] shrink-0 px-5 flex items-center justify-between">
              <app-logo [variant]="'horizontal'" [size]="24" [collapseOnMobile]="false"></app-logo>
              <button
                type="button"
                id="mobile-menu-close"
                class="w-[44px] h-[44px] min-h-[44px] min-w-[44px] flex items-center justify-center rounded cursor-pointer hover:bg-[var(--surface-subtle)] transition-colors"
                style="color: var(--color-text);"
                (click)="closeMobileDrawer()"
                aria-label="Close navigation"
              >
                <svg
                  class="w-6 h-6"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div class="h-px bg-[var(--border)] shrink-0"></div>

            <!-- Nav Links -->
            <nav
              class="flex flex-col gap-1 px-4 py-4 text-sm font-medium"
              aria-label="Mobile Drawer Navigation"
            >
              <a
                routerLink="/features"
                (click)="closeMobileDrawer(false)"
                class="px-3 py-2.5 rounded-lg text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] min-h-[44px] flex items-center"
              >
                Features
              </a>
              <a
                routerLink="/security"
                (click)="closeMobileDrawer(false)"
                class="px-3 py-2.5 rounded-lg text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] min-h-[44px] flex items-center"
              >
                Security
              </a>
              <a
                routerLink="/pricing"
                (click)="closeMobileDrawer(false)"
                class="px-3 py-2.5 rounded-lg text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] min-h-[44px] flex items-center"
              >
                Pricing
              </a>
              <a
                routerLink="/about"
                (click)="closeMobileDrawer(false)"
                class="px-3 py-2.5 rounded-lg text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] min-h-[44px] flex items-center"
              >
                About
              </a>
              <a
                [routerLink]="contactLink"
                (click)="closeMobileDrawer(false)"
                class="px-3 py-2.5 rounded-lg text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] min-h-[44px] flex items-center"
              >
                Contact
              </a>
              <a
                [routerLink]="authLinks.login"
                (click)="closeMobileDrawer(false)"
                class="px-3 py-2.5 rounded-lg text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] min-h-[44px] flex items-center"
              >
                Sign in
              </a>
            </nav>
          </div>

          <div class="px-5 py-4 border-t border-[var(--border)] space-y-3 safe-bottom">
            <!-- Mobile Drawer Theme Control (Single Source of Truth) -->
            <div class="h-[44px] min-h-[44px] flex items-center justify-between">
              <span class="text-xs text-[var(--text-secondary)] font-medium">Theme:</span>
              <app-theme-picker data-testid="drawer-theme-picker"></app-theme-picker>
            </div>

            <a
              [routerLink]="authLinks.signup"
              (click)="closeMobileDrawer(false)"
              class="w-full min-h-[44px] py-2.5 px-4 rounded-lg bg-[var(--primary)] text-[var(--primary-contrast)] font-medium text-center text-sm flex items-center justify-center shadow-sm"
            >
              Start free
            </a>
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .nav-link-active .nav-link-text::after {
        background-color: var(--primary);
      }
    `,
  ],
})
export class MarketingHeaderComponent implements OnDestroy {
  private readonly platformId = inject(PLATFORM_ID);

  readonly authLinks = AUTH_LINKS;
  readonly contactLink = CONTACT_LINK;
  readonly isScrolled = signal<boolean>(false);
  readonly mobileDrawerOpen = signal<boolean>(false);

  private previousBodyOverflow: string | null = null;

  @HostListener('window:scroll')
  onWindowScroll(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.isScrolled.set(window.scrollY > 8);
    }
  }

  @HostListener('document:keydown', ['$event'])
  onDocumentKeydown(event: KeyboardEvent): void {
    if (!this.mobileDrawerOpen() || !isPlatformBrowser(this.platformId)) {
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      this.closeMobileDrawer(true);
      return;
    }

    if (event.key === 'Tab') {
      const panel = document.getElementById('mobile-drawer-panel');
      if (!panel) {
        return;
      }

      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null || el === document.activeElement);

      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (event.shiftKey) {
        if (!active || !panel.contains(active) || active === first) {
          event.preventDefault();
          last.focus();
        }
      } else {
        if (!active || !panel.contains(active) || active === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }
  }

  toggleMobileDrawer(): void {
    if (this.mobileDrawerOpen()) {
      this.closeMobileDrawer(true);
    } else {
      this.openMobileDrawer();
    }
  }

  openMobileDrawer(): void {
    this.mobileDrawerOpen.set(true);
    if (isPlatformBrowser(this.platformId)) {
      if (this.previousBodyOverflow === null) {
        this.previousBodyOverflow = document.body.style.overflow;
      }
      document.body.style.overflow = 'hidden';
      requestAnimationFrame(() => {
        document.getElementById('mobile-menu-close')?.focus();
      });
    }
  }

  closeMobileDrawer(restoreFocus = true): void {
    if (!this.mobileDrawerOpen()) {
      return;
    }
    this.mobileDrawerOpen.set(false);
    if (isPlatformBrowser(this.platformId)) {
      document.body.style.overflow = this.previousBodyOverflow ?? '';
      this.previousBodyOverflow = null;
      if (restoreFocus) {
        requestAnimationFrame(() => {
          document.getElementById('mobile-menu-trigger')?.focus();
        });
      }
    }
  }

  ngOnDestroy(): void {
    if (isPlatformBrowser(this.platformId) && this.previousBodyOverflow !== null) {
      document.body.style.overflow = this.previousBodyOverflow;
      this.previousBodyOverflow = null;
    }
  }
}
