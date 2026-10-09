import { Component, inject, signal, HostListener, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { LogoComponent } from '../../../shared/components/logo/logo.component';
import { ThemePickerComponent } from '../../../shared/components/theme-picker/theme-picker.component';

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
      class="sticky top-0 z-50 w-full bg-[var(--surface-bg)]/85 backdrop-blur-md transition-all duration-200 select-none whitespace-nowrap safe-top"
      [class.border-b]="isScrolled()"
      [class.border-[var(--border)]]="isScrolled()"
      [class.border-transparent]="!isScrolled()"
      [class.shadow-sm]="isScrolled()"
      [attr.data-scrolled]="isScrolled()"
    >
      <div
        class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 h-[56px] lg:h-[64px] whitespace-nowrap"
      >
        <!-- Left: Logo & Desktop Navigation (max 4 links) -->
        <div class="flex items-center gap-6 lg:gap-8 whitespace-nowrap shrink-0">
          <a
            routerLink="/"
            class="flex items-center shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] rounded-md whitespace-nowrap"
            aria-label="InSyncHire home"
          >
            <app-logo [variant]="'horizontal'" [size]="28" [collapseOnMobile]="true"></app-logo>
          </a>

          <!-- Desktop Navigation: Full nav only at >= 1024px (Inter 500, 14px) -->
          <nav
            class="hidden lg:flex items-center gap-1 text-[14px] font-sans font-medium text-[var(--text-secondary)] whitespace-nowrap"
            aria-label="Main Navigation"
          >
            <!-- Product dropdown (Features + How it works) -->
            <div
              class="relative inline-block whitespace-nowrap"
              (mouseleave)="productMenuOpen.set(false)"
            >
              <button
                type="button"
                (click)="toggleProductMenu()"
                [attr.aria-expanded]="productMenuOpen()"
                aria-haspopup="true"
                class="flex items-center gap-1 px-3 py-2 rounded-md hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] transition-colors min-h-[44px] cursor-pointer whitespace-nowrap text-[14px] font-sans font-medium"
              >
                <span>Product</span>
                <svg
                  class="w-3.5 h-3.5 text-[var(--text-muted)] transition-transform duration-200 shrink-0"
                  [class.rotate-180]="productMenuOpen()"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>

              @if (productMenuOpen()) {
                <div
                  class="absolute top-full left-0 mt-1 w-64 p-2 rounded-xl bg-[var(--surface-card)] border border-[var(--border)] shadow-xl space-y-1 z-50 animate-scale-in"
                  role="menu"
                  aria-label="Product Features"
                >
                  <a
                    routerLink="/features"
                    (click)="productMenuOpen.set(false)"
                    class="block px-3 py-2 rounded-lg text-xs hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] transition-colors"
                    role="menuitem"
                  >
                    <div class="font-bold text-[var(--text-primary)]">Features</div>
                    <div class="text-[11px] text-[var(--text-muted)]">
                      Co-Pilot assistance, automated guardrails, and blind review.
                    </div>
                  </a>
                  <a
                    routerLink="/how-it-works"
                    (click)="productMenuOpen.set(false)"
                    class="block px-3 py-2 rounded-lg text-xs hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] transition-colors"
                    role="menuitem"
                  >
                    <div class="font-bold text-[var(--text-primary)]">How It Works</div>
                    <div class="text-[11px] text-[var(--text-muted)]">
                      A structured 4-step workflow from job posting to final decision.
                    </div>
                  </a>
                </div>
              }
            </div>

            <!-- Security link: 2px underline in primary color when active -->
            <a
              routerLink="/security"
              routerLinkActive="text-[var(--primary)] !border-[var(--primary)]"
              class="px-3 py-2 border-b-2 border-transparent hover:text-[var(--text-primary)] transition-colors min-h-[44px] inline-flex items-center whitespace-nowrap text-[14px] font-sans font-medium"
            >
              Security
            </a>

            <!-- Pricing link: 2px underline in primary color when active -->
            <a
              routerLink="/pricing"
              routerLinkActive="text-[var(--primary)] !border-[var(--primary)]"
              class="px-3 py-2 border-b-2 border-transparent hover:text-[var(--text-primary)] transition-colors min-h-[44px] inline-flex items-center whitespace-nowrap text-[14px] font-sans font-medium"
            >
              Pricing
            </a>

            <!-- About link: 2px underline in primary color when active -->
            <a
              routerLink="/about"
              routerLinkActive="text-[var(--primary)] !border-[var(--primary)]"
              class="px-3 py-2 border-b-2 border-transparent hover:text-[var(--text-primary)] transition-colors min-h-[44px] inline-flex items-center whitespace-nowrap text-[14px] font-sans font-medium"
            >
              About
            </a>
          </nav>
        </div>

        <!-- Flex Spacer -->
        <div class="flex-1"></div>

        <!-- Right: Actions (Sign in + Start free on desktop; Start free + Menu on mobile) -->
        <div class="flex items-center gap-2 sm:gap-3 shrink-0 whitespace-nowrap">
          <!-- Sign in link (Desktop only, text link in Inter 500 14px) -->
          <a
            routerLink="/contact"
            class="hidden lg:inline-flex items-center px-3 py-2 text-[14px] font-sans font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-md transition-colors min-h-[44px] whitespace-nowrap"
          >
            Sign in
          </a>

          <!-- Start free button (Always visible on mobile & desktop) -->
          <a
            routerLink="/contact"
            class="px-3.5 py-1.5 sm:px-4 sm:py-2 text-xs font-semibold bg-[var(--primary)] text-[var(--primary-contrast)] rounded-lg hover:opacity-95 shadow-sm transition-all min-h-[38px] sm:min-h-[44px] inline-flex items-center justify-center shrink-0 whitespace-nowrap cursor-pointer"
          >
            Start free
          </a>

          <!-- Mobile Drawer Hamburger Toggle (< 1024px) -->
          <button
            type="button"
            id="mobile-menu-trigger"
            data-testid="mobile-menu-trigger"
            class="lg:hidden inline-flex items-center justify-center p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] border border-[var(--border)] min-h-[38px] min-w-[38px] sm:min-h-[44px] sm:min-w-[44px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] shrink-0 cursor-pointer"
            (click)="toggleMobileDrawer()"
            [attr.aria-expanded]="mobileDrawerOpen()"
            aria-label="Toggle navigation drawer"
          >
            @if (mobileDrawerOpen()) {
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
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            } @else {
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
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            }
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
          class="relative w-80 max-w-[85vw] bg-[var(--surface-card)] border-r border-[var(--border)] h-full p-6 flex flex-col justify-between shadow-2xl safe-top safe-bottom animate-slide-up z-10 overflow-y-auto"
        >
          <div class="space-y-6">
            <div class="flex items-center justify-between pb-4 border-b border-[var(--border)]">
              <app-logo [variant]="'horizontal'" [size]="24" [collapseOnMobile]="false"></app-logo>
              <button
                type="button"
                id="mobile-menu-close"
                class="min-h-[44px] min-w-[44px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded"
                (click)="closeMobileDrawer()"
                aria-label="Close navigation"
              >
                ✕
              </button>
            </div>

            <!-- Nav Links -->
            <nav
              class="flex flex-col gap-1 text-sm font-medium"
              aria-label="Mobile Drawer Navigation"
            >
              <a
                routerLink="/"
                (click)="closeMobileDrawer()"
                class="px-3 py-2.5 rounded-lg text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] min-h-[44px] flex items-center"
              >
                Home
              </a>
              <a
                routerLink="/features"
                (click)="closeMobileDrawer()"
                class="px-3 py-2.5 rounded-lg text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] min-h-[44px] flex items-center"
              >
                Product Features
              </a>
              <a
                routerLink="/how-it-works"
                (click)="closeMobileDrawer()"
                class="px-3 py-2.5 rounded-lg text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] min-h-[44px] flex items-center"
              >
                How It Works
              </a>
              <a
                routerLink="/security"
                (click)="closeMobileDrawer()"
                class="px-3 py-2.5 rounded-lg text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] min-h-[44px] flex items-center"
              >
                Security &amp; Trust
              </a>
              <a
                routerLink="/pricing"
                (click)="closeMobileDrawer()"
                class="px-3 py-2.5 rounded-lg text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] min-h-[44px] flex items-center"
              >
                Pricing Plans
              </a>
              <a
                routerLink="/about"
                (click)="closeMobileDrawer()"
                class="px-3 py-2.5 rounded-lg text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] min-h-[44px] flex items-center"
              >
                About InSyncHire
              </a>
            </nav>
          </div>

          <div class="pt-6 border-t border-[var(--border)] space-y-4">
            <!-- Mobile Drawer Theme Control (Single Source of Truth) -->
            <div class="flex items-center justify-between">
              <span class="text-xs text-[var(--text-secondary)] font-medium">Theme:</span>
              <app-theme-picker data-testid="drawer-theme-picker"></app-theme-picker>
            </div>

            <a
              routerLink="/contact"
              (click)="closeMobileDrawer()"
              class="w-full py-3 px-4 text-center text-xs font-semibold bg-[var(--primary)] text-[var(--primary-contrast)] rounded-lg shadow-sm min-h-[44px] flex items-center justify-center cursor-pointer"
            >
              Start free
            </a>
            <a
              routerLink="/contact"
              (click)="closeMobileDrawer()"
              class="w-full py-2.5 px-4 text-center text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-lg min-h-[44px] flex items-center justify-center cursor-pointer"
            >
              Sign in
            </a>
          </div>
        </div>
      </div>
    }
  `,
})
export class MarketingHeaderComponent {
  private readonly platformId = inject(PLATFORM_ID);

  readonly isScrolled = signal<boolean>(false);
  readonly productMenuOpen = signal<boolean>(false);
  readonly mobileDrawerOpen = signal<boolean>(false);

  @HostListener('window:scroll')
  onWindowScroll(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.isScrolled.set(window.scrollY > 8);
    }
  }

  toggleProductMenu(): void {
    this.productMenuOpen.update((v) => !v);
  }

  toggleMobileDrawer(): void {
    this.mobileDrawerOpen.update((v) => !v);
  }

  closeMobileDrawer(): void {
    this.mobileDrawerOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.productMenuOpen.set(false);
    this.mobileDrawerOpen.set(false);
  }
}
