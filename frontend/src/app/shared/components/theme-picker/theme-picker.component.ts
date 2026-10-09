import { Component, inject, signal, computed, ElementRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ThemeService, AppTheme } from '../../../core/services/theme.service';

@Component({
  selector: 'app-theme-picker',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="relative inline-block text-left" data-testid="theme-picker-root">
      <button
        type="button"
        (click)="toggleMenu()"
        [attr.aria-expanded]="isOpen()"
        aria-haspopup="true"
        aria-label="Switch theme (currently active: {{ activeThemeName() }})"
        data-testid="theme-picker-button"
        class="inline-flex items-center gap-2 px-3 py-2 text-xs font-mono font-medium rounded-lg bg-[var(--surface-elevated)] hover:bg-[var(--surface-subtle)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] min-h-[44px]"
      >
        <!-- Swatch indicator for active theme -->
        <span
          class="w-3 h-3 rounded-full border border-black/20 shrink-0"
          [style.background-color]="activeAccentColor()"
          aria-hidden="true"
        ></span>
        <span class="whitespace-nowrap" data-testid="active-theme-label">{{
          activeThemeName()
        }}</span>
        <svg
          class="w-3.5 h-3.5 text-[var(--text-muted)] transition-transform duration-200"
          [class.rotate-180]="isOpen()"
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

      <!-- Compact 6-theme popover menu -->
      @if (isOpen()) {
        <div
          class="absolute bottom-full mb-2 right-0 sm:left-0 sm:right-auto w-56 rounded-xl bg-[var(--surface-card)] border border-[var(--border)] shadow-xl p-1.5 z-50 animate-scale-in"
          role="menu"
          aria-orientation="vertical"
          aria-label="Color themes"
        >
          <div
            class="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]"
          >
            Select Theme
          </div>
          <div class="space-y-0.5">
            @for (th of themeService.themes; track th.id) {
              <button
                type="button"
                role="menuitem"
                [attr.data-testid]="'theme-option-' + th.id"
                (click)="selectTheme(th.id)"
                class="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs transition-colors min-h-[38px] text-left cursor-pointer"
                [class.bg-[var(--surface-elevated)]]="themeService.currentTheme() === th.id"
                [class.text-[var(--primary)]]="themeService.currentTheme() === th.id"
                [class.font-bold]="themeService.currentTheme() === th.id"
                [class.text-[var(--text-primary)]]="themeService.currentTheme() !== th.id"
                [class.hover:bg-[var(--surface-subtle)]]="themeService.currentTheme() !== th.id"
              >
                <div class="flex items-center gap-2.5">
                  <span
                    class="w-3 h-3 rounded-full border border-black/20 shrink-0"
                    [style.background-color]="th.accentColor"
                    aria-hidden="true"
                  ></span>
                  <span>{{ th.name }}</span>
                </div>
                @if (themeService.currentTheme() === th.id) {
                  <span class="text-[var(--primary)] text-xs font-bold" aria-hidden="true">✓</span>
                }
              </button>
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class ThemePickerComponent {
  readonly themeService = inject(ThemeService);
  private readonly elRef = inject(ElementRef);

  readonly isOpen = signal<boolean>(false);

  readonly activeTheme = computed(() => this.themeService.activeThemeMeta());
  readonly activeThemeName = computed(() => this.activeTheme().name);
  readonly activeAccentColor = computed(() => this.activeTheme().accentColor);

  toggleMenu(): void {
    this.isOpen.update((v) => !v);
  }

  selectTheme(themeId: AppTheme): void {
    this.themeService.setTheme(themeId);
    this.isOpen.set(false);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.isOpen() && !this.elRef.nativeElement.contains(event.target)) {
      this.isOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isOpen()) {
      this.isOpen.set(false);
    }
  }
}
