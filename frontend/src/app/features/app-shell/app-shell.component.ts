import {
  Component,
  inject,
  signal,
  computed,
  HostListener,
  OnInit,
  PLATFORM_ID,
  isDevMode,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { LogoComponent } from '../../shared/components/logo/logo.component';
import { ThemePickerComponent } from '../../shared/components/theme-picker/theme-picker.component';
import { MotionService } from '../../core/services/motion.service';
import { ThemeService } from '../../core/services/theme.service';

export type UserRole = 'candidate' | 'recruiter' | 'interviewer' | 'observer' | 'system_admin';

export interface NavItem {
  id: string;
  label: string;
  icon: string; // SVG path or identifier
  badge?: string;
  adminOnly?: boolean;
}

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [CommonModule, LogoComponent, ThemePickerComponent],
  template: `
    <div
      class="app-shell min-h-screen bg-[var(--surface-bg)] text-[var(--text-primary)] flex flex-col font-sans select-none overflow-x-hidden"
    >
      <!-- MAIN APP CONTAINER: Sidebar + Content Area -->
      <div class="flex-1 flex overflow-hidden relative">
        <!-- DESKTOP SIDEBAR (>= 1024px) -->
        <nav
          class="hidden lg:flex flex-col border-r border-[var(--border)] bg-[var(--surface-card)] transition-[width] duration-200 select-none shrink-0 z-40"
          [style.width.px]="isCollapsed() ? 64 : 248"
          aria-label="Application primary navigation"
        >
          <!-- Sidebar Header: Logo & Workspace Switcher -->
          <div
            class="p-3 border-b border-[var(--border)] flex flex-col gap-2 min-h-[64px] justify-center"
          >
            <div class="flex items-center" [class.justify-center]="isCollapsed()">
              <a
                href="#/dev/app-shell"
                class="flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] rounded"
                aria-label="InSyncHire workspace home"
              >
                @if (isCollapsed()) {
                  <app-logo [variant]="'mark'" [size]="24"></app-logo>
                } @else {
                  <app-logo
                    [variant]="'horizontal'"
                    [size]="24"
                    [collapseOnMobile]="false"
                  ></app-logo>
                }
              </a>
            </div>

            <!-- Workspace Switcher (when expanded) -->
            @if (!isCollapsed()) {
              <div
                class="px-2 py-1.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-between text-xs"
              >
                <div class="truncate">
                  <div class="font-bold text-[11px] text-[var(--text-primary)] truncate">
                    Acme Engineering
                  </div>
                  <div class="font-mono text-[9px] text-[var(--text-muted)] truncate">
                    tenant_acme_prod
                  </div>
                </div>
                <svg
                  class="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M8 9l4-4 4 4m0 6l-4 4-4-4"
                  />
                </svg>
              </div>
            }
          </div>

          <!-- Role-Specific Navigation Items -->
          <div
            class="flex-1 overflow-y-auto p-2 space-y-1"
            role="menubar"
            aria-orientation="vertical"
            tabindex="0"
            (keydown)="onNavKeydown($event)"
          >
            @for (item of currentNavItems(); track item.id; let idx = $index) {
              <button
                type="button"
                role="menuitem"
                [attr.aria-current]="activeNavId() === item.id ? 'page' : null"
                [attr.data-nav-idx]="idx"
                class="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors relative min-h-[44px] cursor-pointer text-left"
                [class.bg-[var(--primary)]/10]="activeNavId() === item.id"
                [class.text-[var(--primary)]]="activeNavId() === item.id"
                [class.font-bold]="activeNavId() === item.id"
                [class.text-[var(--text-secondary)]]="activeNavId() !== item.id"
                [class.hover:bg-[var(--surface-subtle)]]="activeNavId() !== item.id"
                [class.hover:text-[var(--text-primary)]]="activeNavId() !== item.id"
                [class.justify-center]="isCollapsed()"
                (click)="selectNav(item.id)"
                [title]="isCollapsed() ? item.label : ''"
              >
                <!-- 2px Leading Active Indicator Bar -->
                @if (activeNavId() === item.id) {
                  <span
                    class="absolute left-0 top-1 bottom-1 w-[2px] bg-[var(--primary)] rounded-r"
                    aria-hidden="true"
                  ></span>
                }

                <!-- Icon -->
                <span class="w-5 h-5 shrink-0 flex items-center justify-center">
                  @switch (item.icon) {
                    @case ('dashboard') {
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
                        />
                      </svg>
                    }
                    @case ('interviews') {
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                        />
                      </svg>
                    }
                    @case ('jobs') {
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                        />
                      </svg>
                    }
                    @case ('applicants') {
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                        />
                      </svg>
                    }
                    @case ('team') {
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                        />
                      </svg>
                    }
                    @case ('settings') {
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                        />
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                      </svg>
                    }
                    @case ('guardrails') {
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                        />
                      </svg>
                    }
                    @case ('audit') {
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
                        />
                      </svg>
                    }
                    @case ('preparation') {
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                        />
                      </svg>
                    }
                    @default {
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M13 10V3L4 14h7v7l9-11h-7z"
                        />
                      </svg>
                    }
                  }
                </span>

                <!-- Label (when expanded) -->
                @if (!isCollapsed()) {
                  <span class="flex-1 truncate">{{ item.label }}</span>
                  @if (item.badge) {
                    <span
                      class="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--primary)]"
                    >
                      {{ item.badge }}
                    </span>
                  }
                }
              </button>
            }
          </div>

          <!-- Sidebar Footer: Collapse Toggle & User Card -->
          <div class="p-2 border-t border-[var(--border)] space-y-1">
            <!-- Collapse / Expand Toggle Button -->
            <button
              type="button"
              id="sidebar-toggle-btn"
              data-testid="sidebar-toggle-btn"
              class="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-mono text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors min-h-[40px] cursor-pointer"
              [class.justify-center]="isCollapsed()"
              (click)="toggleCollapse()"
              [attr.aria-label]="isCollapsed() ? 'Expand sidebar' : 'Collapse sidebar'"
            >
              <svg
                class="w-4 h-4 shrink-0 transition-transform duration-200"
                [class.rotate-180]="isCollapsed()"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M11 19l-7-7 7-7m8 14l-7-7 7-7"
                />
              </svg>
              @if (!isCollapsed()) {
                <span>Collapse sidebar</span>
              }
            </button>

            <!-- User Profile Card (opens Preferences menu) -->
            <div class="relative">
              <button
                type="button"
                class="w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-[var(--surface-subtle)] transition-colors text-left min-h-[44px] cursor-pointer"
                [class.justify-center]="isCollapsed()"
                (click)="toggleUserMenu()"
                [attr.aria-expanded]="userMenuOpen()"
                aria-haspopup="true"
                aria-label="User preferences menu"
              >
                <!-- Avatar circle -->
                <div
                  class="w-8 h-8 rounded-full bg-[var(--primary)] text-[var(--primary-contrast)] font-mono font-bold text-xs flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  {{ currentUser().initials }}
                </div>

                @if (!isCollapsed()) {
                  <div class="flex-1 truncate">
                    <div class="text-xs font-bold text-[var(--text-primary)] truncate">
                      {{ currentUser().name }}
                    </div>
                    <div class="text-[10px] font-mono text-[var(--text-muted)] uppercase truncate">
                      {{ activeRole() }}
                    </div>
                  </div>
                  <svg
                    class="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M12 5v.01M12 12v.01M12 19v.01"
                    />
                  </svg>
                }
              </button>

              <!-- Popover Menu: Preferences, Theme, Motion, Shortcuts -->
              @if (userMenuOpen()) {
                <div
                  class="absolute bottom-full mb-2 left-0 w-64 rounded-xl bg-[var(--surface-card)] border border-[var(--border)] shadow-2xl p-2 z-50 animate-scale-in space-y-2 text-xs"
                  role="menu"
                >
                  <div class="px-2 py-1.5 border-b border-[var(--border)]">
                    <div class="font-bold text-[var(--text-primary)]">{{ currentUser().name }}</div>
                    <div class="text-[10px] font-mono text-[var(--text-muted)]">
                      {{ currentUser().email }}
                    </div>
                  </div>

                  <!-- Theme Picker Inside Menu -->
                  <div class="px-2 py-1 flex items-center justify-between">
                    <span class="text-[var(--text-secondary)]">Theme:</span>
                    <app-theme-picker></app-theme-picker>
                  </div>

                  <!-- Motion Preference -->
                  <div class="px-2 py-1 flex items-center justify-between">
                    <span class="text-[var(--text-secondary)]">Motion:</span>
                    <button
                      type="button"
                      class="px-2 py-1 rounded bg-[var(--surface-elevated)] border border-[var(--border)] text-[11px] font-mono min-h-[32px] cursor-pointer"
                      (click)="motionService.toggleReducedMotion()"
                    >
                      {{ motionService.isReduced() ? 'Reduced' : 'Full' }}
                    </button>
                  </div>

                  <!-- Keyboard Shortcuts -->
                  <button
                    type="button"
                    class="w-full text-left px-2 py-1.5 rounded hover:bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] min-h-[32px] cursor-pointer flex items-center justify-between"
                    (click)="showShortcuts = true; userMenuOpen.set(false)"
                  >
                    <span>Keyboard shortcuts</span>
                    <span class="text-[10px] font-mono text-[var(--text-muted)]">?</span>
                  </button>

                  <div class="border-t border-[var(--border)] pt-1">
                    <button
                      type="button"
                      class="w-full text-left px-2 py-1.5 rounded hover:bg-[var(--danger)]/10 text-[var(--danger)] min-h-[32px] cursor-pointer"
                      (click)="userMenuOpen.set(false)"
                    >
                      Sign out
                    </button>
                  </div>
                </div>
              }
            </div>
          </div>
        </nav>

        <!-- CONTENT AREA (Contains Top Bar + Main Page Body) -->
        <div class="flex-1 flex flex-col min-w-0 overflow-y-auto">
          <!-- TOP BAR (56px sticky, all one line, all nowrap) -->
          <header
            class="sticky top-0 z-30 bg-[var(--surface-bg)]/90 backdrop-blur-md border-b border-[var(--border)] h-[56px] px-4 sm:px-6 flex items-center justify-between gap-3 whitespace-nowrap select-none"
          >
            <!-- Left: Mobile Menu Button + Title / Breadcrumb -->
            <div class="flex items-center gap-3 shrink-0 whitespace-nowrap">
              <!-- Mobile Hamburger Button (< 1024px) -->
              <button
                type="button"
                id="app-shell-mobile-drawer-toggle"
                data-testid="app-shell-mobile-drawer-toggle"
                class="lg:hidden p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
                (click)="toggleMobileDrawer()"
                aria-label="Open navigation drawer"
                [attr.aria-expanded]="mobileDrawerOpen()"
              >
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
              </button>

              <!-- Breadcrumb / Active Page Title -->
              <div class="flex items-center gap-1.5 text-xs font-mono whitespace-nowrap">
                <span class="text-[var(--text-muted)] hidden sm:inline">{{
                  activeRoleTitle()
                }}</span>
                <span class="text-[var(--text-muted)] hidden sm:inline">/</span>
                <h1
                  class="text-xs sm:text-sm font-serif font-bold text-[var(--text-primary)] whitespace-nowrap m-0"
                >
                  {{ activeNavLabel() }}
                </h1>
              </div>
            </div>

            <!-- Middle: Global Search (Ctrl+K) -->
            <div class="flex-1 max-w-md mx-2 hidden md:block whitespace-nowrap">
              <div
                class="relative flex items-center w-full px-3 py-1.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] text-xs text-[var(--text-secondary)] focus-within:border-[var(--primary)]"
              >
                <svg
                  class="w-3.5 h-3.5 text-[var(--text-muted)] mr-2 shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
                <input
                  type="text"
                  placeholder="Search candidates, rooms, rubrics..."
                  class="bg-transparent text-xs text-[var(--text-primary)] focus:outline-none w-full"
                  aria-label="Global search input"
                />
                <kbd
                  class="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[var(--surface-card)] border border-[var(--border)] text-[var(--text-muted)] shrink-0 ml-2"
                >
                  Ctrl+K
                </kbd>
              </div>
            </div>

            <!-- Right: Search Icon (< 768px), Notification Bell, User Avatar -->
            <div class="flex items-center gap-2 shrink-0 whitespace-nowrap">
              <!-- Search Icon button for mobile (< 768px) -->
              <button
                type="button"
                class="md:hidden p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
                aria-label="Open search"
              >
                <svg
                  class="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </button>

              <!-- Notification Bell with unread badge -->
              <button
                type="button"
                class="relative p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
                aria-label="View notifications (2 unread)"
              >
                <svg
                  class="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                  />
                </svg>
                <!-- Unread indicator dot -->
                <span
                  class="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-[var(--ai)] ring-2 ring-[var(--surface-bg)]"
                  aria-hidden="true"
                ></span>
              </button>

              <!-- User Avatar -->
              <div
                class="w-7 h-7 rounded-full bg-[var(--primary)] text-[var(--primary-contrast)] font-mono font-bold text-xs flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                {{ currentUser().initials }}
              </div>
            </div>
          </header>

          <!-- MAIN BODY CONTENT -->
          <main class="flex-1 p-4 sm:p-6 lg:p-8 space-y-6" id="app-shell-main">
            <!-- Sample Content Badge -->
            <div class="flex items-center justify-between">
              <span
                class="px-2.5 py-0.5 rounded text-[10px] font-mono uppercase bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--text-muted)]"
              >
                Sample content &bull; Role: {{ activeRole() }}
              </span>
              <span class="text-xs font-mono text-[var(--text-muted)]">
                Active destination: {{ activeNavId() }}
              </span>
            </div>

            <!-- Content Card: Multi-pane layout at >= 1536px -->
            <div class="grid grid-cols-1 2xl:grid-cols-12 gap-6">
              <!-- Primary Pane (8 cols on >= 1536px) -->
              <div
                class="2xl:col-span-8 p-6 rounded-2xl bg-[var(--surface-card)] border border-[var(--border)] shadow-sm space-y-4"
              >
                <h2 class="text-xl font-serif font-bold text-[var(--text-primary)]">
                  {{ activeNavLabel() }} Workspace Overview
                </h2>
                <p class="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                  This dashboard view is dynamically scoped to the
                  <strong>{{ activeRole() }}</strong> permission envelope. All telemetry, audit
                  trails, and interview rubrics are isolated by PostgreSQL Row-Level Security.
                </p>

                <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
                  <div
                    class="p-4 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)] space-y-1"
                  >
                    <span class="text-[10px] font-mono uppercase text-[var(--text-muted)]"
                      >Active Records</span
                    >
                    <div class="text-2xl font-serif font-bold text-[var(--text-primary)]">14</div>
                    <span class="text-[11px] text-[var(--success)] font-mono">Status OK</span>
                  </div>
                  <div
                    class="p-4 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)] space-y-1"
                  >
                    <span class="text-[10px] font-mono uppercase text-[var(--text-muted)]"
                      >Pending Sign-off</span
                    >
                    <div class="text-2xl font-serif font-bold text-[var(--primary)]">3</div>
                    <span class="text-[11px] text-[var(--text-muted)] font-mono"
                      >Human Gate Active</span
                    >
                  </div>
                  <div
                    class="p-4 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)] space-y-1"
                  >
                    <span class="text-[10px] font-mono uppercase text-[var(--text-muted)]"
                      >Guardrail Status</span
                    >
                    <div class="text-2xl font-serif font-bold text-[var(--ai)]">5/5</div>
                    <span class="text-[11px] text-[var(--text-muted)] font-mono"
                      >100% Enforced</span
                    >
                  </div>
                </div>
              </div>

              <!-- Secondary Multi-Pane Content (4 cols on >= 1536px) -->
              <div
                class="2xl:col-span-4 p-6 rounded-2xl bg-[var(--surface-card)] border border-[var(--border)] shadow-sm space-y-4"
              >
                <h3 class="text-base font-serif font-bold text-[var(--text-primary)]">
                  Session Telemetry &amp; Audit
                </h3>
                <div class="space-y-3 text-xs font-mono text-[var(--text-secondary)]">
                  <div
                    class="p-2.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] space-y-1"
                  >
                    <div
                      class="flex items-center justify-between text-[11px] text-[var(--text-muted)]"
                    >
                      <span>AUDIT_LOG_ENTRY</span>
                      <span>Just now</span>
                    </div>
                    <p class="text-[var(--text-primary)]">
                      Tenant policy verified: tenant_acme_prod
                    </p>
                  </div>
                  <div
                    class="p-2.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] space-y-1"
                  >
                    <div
                      class="flex items-center justify-between text-[11px] text-[var(--text-muted)]"
                    >
                      <span>GUARDRAIL_TELEMETRY</span>
                      <span>2m ago</span>
                    </div>
                    <p class="text-[var(--text-primary)]">Bias check passed: Zero PII detected</p>
                  </div>
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>

      <!-- MOBILE DRAWER (< 1024px) -->
      @if (mobileDrawerOpen()) {
        <div
          class="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation drawer"
        >
          <!-- Backdrop -->
          <div
            class="fixed inset-0 bg-black/60 backdrop-blur-sm animate-fade-in"
            (click)="closeMobileDrawer()"
            aria-hidden="true"
          ></div>

          <!-- Drawer Slide Container -->
          <div
            class="relative w-72 max-w-[80vw] h-full bg-[var(--surface-card)] border-r border-[var(--border)] shadow-2xl flex flex-col justify-between p-4 z-10 animate-slide-in"
          >
            <div class="space-y-6">
              <div class="flex items-center justify-between border-b border-[var(--border)] pb-3">
                <app-logo
                  [variant]="'horizontal'"
                  [size]="22"
                  [collapseOnMobile]="false"
                ></app-logo>
                <button
                  type="button"
                  class="p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
                  (click)="closeMobileDrawer()"
                  aria-label="Close navigation drawer"
                >
                  ✕
                </button>
              </div>

              <!-- Role Selector Inside Drawer -->
              <div class="space-y-1.5">
                <span class="text-[10px] font-mono uppercase text-[var(--text-muted)]"
                  >Active Role</span
                >
                <div class="grid grid-cols-2 gap-1.5">
                  @for (r of roles; track r.id) {
                    <button
                      type="button"
                      class="px-2 py-1.5 rounded text-[11px] font-mono font-medium text-left border min-h-[36px]"
                      [class.bg-[var(--primary)]]="activeRole() === r.id"
                      [class.text-[var(--primary-contrast)]]="activeRole() === r.id"
                      [class.border-[var(--primary)]]="activeRole() === r.id"
                      [class.bg-[var(--surface-elevated)]]="activeRole() !== r.id"
                      [class.text-[var(--text-secondary)]]="activeRole() !== r.id"
                      [class.border-[var(--border)]]="activeRole() !== r.id"
                      (click)="setRole(r.id); closeMobileDrawer()"
                    >
                      {{ r.label }}
                    </button>
                  }
                </div>
              </div>

              <!-- Nav items in Drawer -->
              <nav class="space-y-1" aria-label="Drawer navigation">
                @for (item of currentNavItems(); track item.id) {
                  <button
                    type="button"
                    class="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium text-left min-h-[44px] cursor-pointer"
                    [class.bg-[var(--primary)]/10]="activeNavId() === item.id"
                    [class.text-[var(--primary)]]="activeNavId() === item.id"
                    [class.text-[var(--text-secondary)]]="activeNavId() !== item.id"
                    (click)="selectNav(item.id); closeMobileDrawer()"
                  >
                    <span>{{ item.label }}</span>
                    @if (item.badge) {
                      <span
                        class="ml-auto px-1.5 py-0.5 rounded text-[10px] font-mono bg-[var(--surface-elevated)] text-[var(--primary)]"
                      >
                        {{ item.badge }}
                      </span>
                    }
                  </button>
                }
              </nav>
            </div>

            <!-- Footer: Theme & Sign out -->
            <div class="pt-4 border-t border-[var(--border)] space-y-3">
              <div class="flex items-center justify-between">
                <span class="text-xs text-[var(--text-secondary)]">Theme:</span>
                <app-theme-picker></app-theme-picker>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- MOBILE BOTTOM TAB BAR (< 1024px, 4 most-used destinations, safe area aware) -->
      <nav
        class="lg:hidden sticky bottom-0 z-40 bg-[var(--surface-card)] border-t border-[var(--border)] px-2 py-1 safe-bottom flex items-center justify-around select-none"
        aria-label="Mobile bottom navigation"
      >
        @for (item of mobileTabItems(); track item.id) {
          <button
            type="button"
            class="flex-1 flex flex-col items-center justify-center py-1.5 px-1 rounded-lg text-[10px] font-mono transition-colors min-h-[48px] cursor-pointer"
            [class.text-[var(--primary)]]="activeNavId() === item.id"
            [class.font-bold]="activeNavId() === item.id"
            [class.text-[var(--text-muted)]]="activeNavId() !== item.id"
            (click)="selectNav(item.id)"
            [attr.aria-current]="activeNavId() === item.id ? 'page' : null"
          >
            <!-- 2px top indicator bar if active -->
            @if (activeNavId() === item.id) {
              <span
                class="w-6 h-[2px] bg-[var(--primary)] rounded-full mb-1"
                aria-hidden="true"
              ></span>
            }
            <span class="truncate max-w-[72px]">{{ item.label }}</span>
          </button>
        }
      </nav>

      <!-- KEYBOARD SHORTCUTS MODAL -->
      @if (showShortcuts) {
        <div
          class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="shortcuts-title"
        >
          <div
            class="w-full max-w-sm rounded-xl bg-[var(--surface-card)] border border-[var(--border)] p-6 space-y-4 shadow-2xl"
          >
            <div class="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3
                id="shortcuts-title"
                class="font-serif font-bold text-base text-[var(--text-primary)]"
              >
                Keyboard Shortcuts
              </h3>
              <button
                type="button"
                class="min-h-[32px] min-w-[32px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                (click)="showShortcuts = false"
                aria-label="Close shortcuts modal"
              >
                ✕
              </button>
            </div>
            <div class="space-y-2 text-xs font-mono text-[var(--text-secondary)]">
              <div class="flex justify-between items-center py-1">
                <span>Global Search</span>
                <kbd
                  class="px-2 py-0.5 rounded bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--text-primary)]"
                  >Ctrl+K</kbd
                >
              </div>
              <div class="flex justify-between items-center py-1">
                <span>Close Drawer / Modal</span>
                <kbd
                  class="px-2 py-0.5 rounded bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--text-primary)]"
                  >Esc</kbd
                >
              </div>
              <div class="flex justify-between items-center py-1">
                <span>Navigate Nav Items</span>
                <kbd
                  class="px-2 py-0.5 rounded bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--text-primary)]"
                  >&uarr; / &darr;</kbd
                >
              </div>
            </div>
          </div>
        </div>
      }

      <!-- FLOATING DEV ROLE SWITCHER (Bottom-Left, hidden in production) -->
      @if (isDev) {
        <aside
          class="fixed bottom-4 left-4 z-50 p-2 rounded-xl bg-[var(--surface-card)]/95 backdrop-blur-md border border-[var(--border)] shadow-xl flex items-center gap-1.5 text-xs font-mono select-none"
          aria-label="Role preview switcher"
          data-testid="dev-role-switcher"
        >
          <span class="w-2 h-2 rounded-full bg-[var(--primary)] shrink-0" aria-hidden="true"></span>
          <span class="text-[10px] text-[var(--text-muted)] uppercase font-semibold mr-1"
            >Role:</span
          >
          @for (r of roles; track r.id) {
            <button
              type="button"
              class="px-2 py-1 rounded text-[11px] font-mono transition-all cursor-pointer"
              [class.bg-[var(--primary)]]="activeRole() === r.id"
              [class.text-[var(--primary-contrast)]]="activeRole() === r.id"
              [class.font-bold]="activeRole() === r.id"
              [class.text-[var(--text-secondary)]]="activeRole() !== r.id"
              [class.hover:bg-[var(--surface-subtle)]]="activeRole() !== r.id"
              (click)="setRole(r.id)"
              [attr.aria-pressed]="activeRole() === r.id"
              [attr.data-testid]="'role-btn-' + r.id"
            >
              {{ r.label }}
            </button>
          }
        </aside>
      }
    </div>
  `,
})
export class AppShellComponent implements OnInit {
  private readonly platformId = inject(PLATFORM_ID);
  readonly motionService = inject(MotionService);
  readonly themeService = inject(ThemeService);
  readonly isDev = isDevMode();

  private readonly storageKey = 'insynchire_sidebar_collapsed';

  readonly roles: { id: UserRole; label: string }[] = [
    { id: 'candidate', label: 'Candidate' },
    { id: 'recruiter', label: 'Recruiter' },
    { id: 'interviewer', label: 'Interviewer' },
    { id: 'observer', label: 'Observer' },
    { id: 'system_admin', label: 'System Admin' },
  ];

  readonly activeRole = signal<UserRole>('candidate');
  readonly isCollapsed = signal<boolean>(false);
  readonly mobileDrawerOpen = signal<boolean>(false);
  readonly userMenuOpen = signal<boolean>(false);
  showShortcuts = false;

  readonly roleNavConfig: Record<UserRole, NavItem[]> = {
    candidate: [
      { id: 'my-interviews', label: 'My interviews', icon: 'interviews', badge: '1 live' },
      { id: 'applications', label: 'Applications', icon: 'applicants' },
    ],
    recruiter: [
      { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
      { id: 'jobs', label: 'Jobs', icon: 'jobs', badge: '8 open' },
      { id: 'applicants', label: 'Applicants', icon: 'applicants' },
      { id: 'interviews', label: 'Interviews', icon: 'interviews' },
      { id: 'team', label: 'Team', icon: 'team', adminOnly: true },
      { id: 'settings', label: 'Settings', icon: 'settings', adminOnly: true },
    ],
    interviewer: [
      { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
      { id: 'my-interviews', label: 'My interviews', icon: 'interviews', badge: '2 today' },
    ],
    observer: [{ id: 'my-interviews', label: 'My interviews', icon: 'interviews' }],
    system_admin: [
      { id: 'overview', label: 'Overview', icon: 'dashboard' },
      { id: 'tenants', label: 'Tenants', icon: 'team', badge: '12 active' },
      { id: 'guardrails', label: 'Guardrails', icon: 'guardrails' },
      { id: 'errors', label: 'Errors', icon: 'settings' },
      { id: 'audit', label: 'Audit', icon: 'audit' },
    ],
  };

  readonly currentNavItems = computed(() => {
    return this.roleNavConfig[this.activeRole()] || [];
  });

  readonly activeNavId = signal<string>('my-interviews');

  readonly activeNavLabel = computed(() => {
    const item = this.currentNavItems().find((i) => i.id === this.activeNavId());
    return item ? item.label : 'Overview';
  });

  readonly activeRoleTitle = computed(() => {
    const found = this.roles.find((r) => r.id === this.activeRole());
    return found ? found.label : 'Portal';
  });

  readonly mobileTabItems = computed(() => {
    // Top 4 most used destinations for active role
    return this.currentNavItems().slice(0, 4);
  });

  readonly currentUser = computed(() => {
    switch (this.activeRole()) {
      case 'candidate':
        return { name: 'Sample Candidate', email: 'sample.candidate@example.com', initials: 'SC' };
      case 'recruiter':
        return { name: 'Sample Recruiter', email: 'sample.recruiter@example.com', initials: 'SR' };
      case 'interviewer':
        return {
          name: 'Sample Interviewer',
          email: 'sample.interviewer@example.com',
          initials: 'SI',
        };
      case 'observer':
        return { name: 'Sample Observer', email: 'sample.observer@example.com', initials: 'SO' };
      case 'system_admin':
        return { name: 'Sample Administrator', email: 'sample.admin@example.com', initials: 'SA' };
    }
  });

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      const savedCollapsed = localStorage.getItem(this.storageKey);
      if (savedCollapsed !== null) {
        this.isCollapsed.set(savedCollapsed === 'true');
      }
    }
    // Set initial nav to first item of active role
    this.resetActiveNav();
  }

  setRole(role: UserRole): void {
    this.activeRole.set(role);
    this.resetActiveNav();
  }

  private resetActiveNav(): void {
    const items = this.currentNavItems();
    if (items.length > 0) {
      this.activeNavId.set(items[0].id);
    }
  }

  selectNav(id: string): void {
    this.activeNavId.set(id);
  }

  toggleCollapse(): void {
    const next = !this.isCollapsed();
    this.isCollapsed.set(next);
    if (isPlatformBrowser(this.platformId)) {
      try {
        localStorage.setItem(this.storageKey, String(next));
      } catch {}
    }
  }

  toggleMobileDrawer(): void {
    this.mobileDrawerOpen.update((v) => !v);
  }

  closeMobileDrawer(): void {
    this.mobileDrawerOpen.set(false);
  }

  toggleUserMenu(): void {
    this.userMenuOpen.update((v) => !v);
  }

  @HostListener('window:keydown', ['$event'])
  onWindowKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      this.mobileDrawerOpen.set(false);
      this.userMenuOpen.set(false);
      this.showShortcuts = false;
    }
  }

  onNavKeydown(event: KeyboardEvent): void {
    const items = this.currentNavItems();
    const currIdx = items.findIndex((i) => i.id === this.activeNavId());
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const nextIdx = (currIdx + 1) % items.length;
      this.selectNav(items[nextIdx].id);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      const prevIdx = (currIdx - 1 + items.length) % items.length;
      this.selectNav(items[prevIdx].id);
    }
  }
}
