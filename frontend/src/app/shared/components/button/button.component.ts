import { Component, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'ai';
export type ButtonSize = 'sm' | 'md' | 'lg';

@Component({
  selector: 'app-button',
  standalone: true,
  imports: [CommonModule],
  template: `
    <button
      [type]="type()"
      [disabled]="disabled() || loading()"
      [attr.aria-disabled]="disabled() || loading()"
      [attr.aria-busy]="loading()"
      [attr.aria-label]="ariaLabel() || null"
      (click)="handleClick($event)"
      [class]="buttonClasses()"
    >
      @if (loading()) {
        <svg
          class="animate-spin -ml-1 mr-2 h-4 w-4 text-current"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <circle
            class="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            stroke-width="4"
          ></circle>
          <path
            class="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          ></path>
        </svg>
      }
      @if (variant() === 'ai' && !loading()) {
        <span class="ai-glyph mr-1.5" aria-hidden="true">✦</span>
      }
      <span class="inline-flex items-center gap-1.5 font-medium tracking-wide">
        <ng-content></ng-content>
      </span>
    </button>
  `,
  styles: [
    `
      :host {
        display: inline-block;
      }
      button {
        touch-action: manipulation;
      }
    `,
  ],
})
export class ButtonComponent {
  variant = input<ButtonVariant>('primary');
  size = input<ButtonSize>('md');
  type = input<'button' | 'submit' | 'reset'>('button');
  loading = input<boolean>(false);
  disabled = input<boolean>(false);
  ariaLabel = input<string>('');
  fullWidth = input<boolean>(false);

  clicked = output<MouseEvent>();

  buttonClasses = computed(() => {
    const base = [
      'relative inline-flex items-center justify-center font-sans select-none transition-all',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
      'disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none',
      'min-h-[44px]', // Mobile/tablet thumb safe target
      this.fullWidth() ? 'w-full' : '',
    ];

    // Sizes
    const sizes = {
      sm: 'px-3 py-1.5 text-xs rounded-md min-h-[44px] pointer-fine:min-h-[36px]',
      md: 'px-4 py-2 text-sm rounded-md min-h-[44px]',
      lg: 'px-6 py-3 text-base rounded-lg min-h-[48px]',
    };

    // Variants
    const variants = {
      primary:
        'bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-90 active:scale-[0.98] shadow-sm focus-visible:ring-[var(--focus-ring)]',
      secondary:
        'bg-[var(--surface-elevated)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] border border-[var(--border)] active:scale-[0.98] focus-visible:ring-[var(--focus-ring)]',
      outline:
        'bg-transparent text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] border border-[var(--border)] active:scale-[0.98] focus-visible:ring-[var(--focus-ring)]',
      ghost:
        'bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] focus-visible:ring-[var(--focus-ring)]',
      danger:
        'bg-[var(--danger)] text-[var(--danger-contrast,#ffffff)] hover:opacity-90 active:scale-[0.98] focus-visible:ring-[var(--danger)]',
      ai: 'bg-[var(--surface-elevated)] text-[var(--text-primary)] border border-[var(--ai)] shadow-[0_0_12px_var(--ai-glow)] hover:shadow-[0_0_18px_var(--ai-glow)] hover:border-[var(--ai)] active:scale-[0.98] focus-visible:ring-[var(--ai)]',
    };

    return [...base, sizes[this.size()], variants[this.variant()]].join(' ');
  });

  handleClick(event: MouseEvent): void {
    if (!this.disabled() && !this.loading()) {
      this.clicked.emit(event);
    }
  }
}
