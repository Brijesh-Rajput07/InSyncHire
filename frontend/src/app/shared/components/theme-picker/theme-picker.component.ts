import {
  Component,
  inject,
  signal,
  computed,
  ElementRef,
  HostListener,
  input,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ThemeService, AppTheme } from '../../../core/services/theme.service';

@Component({
  selector: 'app-theme-picker',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="relative inline-block text-left" data-testid="theme-picker-root">
      <ng-template #paletteGlyph>
        <!-- Shared 20px paint palette glyph -->
        <svg
          class="w-5 h-5 text-[var(--text-secondary)] shrink-0"
          width="20"
          height="20"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            d="M12 2C6.48 2 2 6.03 2 11c0 2.76 1.54 4.5 3.5 4.5.94 0 1.65-.45 2.02.27.36.7-.13 1.72-.52 2.48-.53 1.04.22 2.75 1.85 2.75 5.47 0 11.15-4.48 11.15-10C20 5.93 16.42 2 12 2z"
          />
          <circle cx="7.5" cy="10.5" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="10.5" cy="7" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="15" cy="7.5" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="16.5" cy="11.5" r="1.2" fill="currentColor" stroke="none" />
        </svg>
      </ng-template>

      @if (iconOnly()) {
        <!-- Palette icon button: 40px at desktop (>= 768px) and 44px at <= 767px -->
        <button
          type="button"
          (click)="toggleMenu()"
          [attr.aria-expanded]="isOpen()"
          aria-haspopup="true"
          aria-label="Change theme"
          data-testid="theme-picker-button"
          class="relative w-11 h-11 md:w-10 md:h-10 min-w-[44px] min-h-[44px] md:min-w-[40px] md:min-h-[40px] flex items-center justify-center p-0 rounded-lg bg-[var(--surface-elevated)] hover:bg-[var(--surface-subtle)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] cursor-pointer"
        >
          <ng-container [ngTemplateOutlet]="paletteGlyph"></ng-container>
          <!-- Active swatch dot overlay -->
          <span
            class="w-2.5 h-2.5 rounded-full border border-[var(--surface-card)] absolute bottom-1 right-1"
            [style.background-color]="activeAccentColor()"
            aria-hidden="true"
          ></span>
          <span class="sr-only" data-testid="active-theme-label">{{ activeThemeName() }}</span>
        </button>
      } @else {
        <!-- Standard button with label and chevron -->
        <button
          type="button"
          (click)="toggleMenu()"
          [attr.aria-expanded]="isOpen()"
          aria-haspopup="true"
          aria-label="Switch theme (currently active: {{ activeThemeName() }})"
          data-testid="theme-picker-button"
          class="inline-flex items-center gap-2 px-3 py-2 text-xs font-sans font-medium rounded-lg bg-[var(--surface-elevated)] hover:bg-[var(--surface-subtle)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] min-h-[44px]"
        >
          <ng-container [ngTemplateOutlet]="paletteGlyph"></ng-container>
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
      }

      <!-- Compact 6-theme popover menu -->
      @if (isOpen()) {
        <div
          class="absolute w-56 rounded-xl bg-[var(--surface-card)] border border-[var(--border)] shadow-xl p-1.5 z-50"
          [class.bottom-full]="verticalAlign() === 'top'"
          [class.mb-4]="verticalAlign() === 'top'"
          [class.top-full]="verticalAlign() === 'bottom'"
          [class.mt-4]="verticalAlign() === 'bottom'"
          [class.right-0]="horizontalAlign() === 'right'"
          [class.left-0]="horizontalAlign() === 'left'"
          role="menu"
          aria-orientation="vertical"
          aria-label="Color themes"
        >
          <div
            class="px-2.5 py-1 text-[12px] font-sans font-medium uppercase tracking-wider text-[var(--text-muted)]"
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

  readonly iconOnly = input<boolean>(false);
  readonly isOpen = signal<boolean>(false);
  readonly horizontalAlign = signal<'right' | 'left'>('right');
  readonly verticalAlign = signal<'top' | 'bottom'>('top');

  readonly activeTheme = computed(() => this.themeService.activeThemeMeta());
  readonly activeThemeName = computed(() => this.activeTheme().name);
  readonly activeAccentColor = computed(() => this.activeTheme().accentColor);

  toggleMenu(): void {
    const nextOpen = !this.isOpen();
    if (nextOpen) {
      this.updateMenuPlacement();
    }
    this.isOpen.set(nextOpen);
  }

  private updateMenuPlacement(): void {
    if (typeof window === 'undefined') return;
    const rect = (this.elRef.nativeElement as HTMLElement).getBoundingClientRect();
    const menuWidth = 224; // Tailwind w-56 (14rem)
    const menuHeight = 296; // Safe upper bound for header + 6 theme options + 16px gap
    const edgePadding = 8;

    // Default to right-aligned so right-side triggers (footer/drawer) never overflow right edge
    if (rect.right - menuWidth >= edgePadding) {
      this.horizontalAlign.set('right');
    } else if (rect.left + menuWidth <= window.innerWidth - edgePadding) {
      this.horizontalAlign.set('left');
    } else {
      this.horizontalAlign.set(window.innerWidth - rect.left >= rect.right ? 'left' : 'right');
    }

    if (rect.top - menuHeight >= edgePadding) {
      this.verticalAlign.set('top');
    } else if (rect.bottom + menuHeight <= window.innerHeight - edgePadding) {
      this.verticalAlign.set('bottom');
    } else {
      this.verticalAlign.set(rect.top >= window.innerHeight - rect.bottom ? 'top' : 'bottom');
    }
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
