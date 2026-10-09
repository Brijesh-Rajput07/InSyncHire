import { Component, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

export type IconButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'ai';
export type IconButtonSize = 'sm' | 'md' | 'lg';

@Component({
  selector: 'app-icon-button',
  standalone: true,
  imports: [CommonModule],
  template: `
    <button
      [type]="type()"
      [disabled]="disabled() || loading()"
      [attr.aria-disabled]="disabled() || loading()"
      [attr.aria-label]="ariaLabel()"
      (click)="handleClick($event)"
      [class]="classes()"
    >
      @if (loading()) {
        <svg
          class="animate-spin h-4 w-4 text-current"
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
      } @else {
        <ng-content></ng-content>
      }
    </button>
  `,
  styles: [
    `
      :host {
        display: inline-block;
      }
    `,
  ],
})
export class IconButtonComponent {
  ariaLabel = input.required<string>();
  variant = input<IconButtonVariant>('ghost');
  size = input<IconButtonSize>('md');
  type = input<'button' | 'submit' | 'reset'>('button');
  disabled = input<boolean>(false);
  loading = input<boolean>(false);

  clicked = output<MouseEvent>();

  classes = computed(() => {
    const base = [
      'inline-flex items-center justify-center rounded-md transition-all select-none',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
      'disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none',
      'min-h-[44px] min-w-[44px]', // Touch target guarantee
    ];

    const sizes = {
      sm: 'p-1.5 text-xs sm:min-h-[36px] sm:min-w-[36px]',
      md: 'p-2 text-sm sm:min-h-[44px] sm:min-w-[44px]',
      lg: 'p-3 text-base sm:min-h-[48px] sm:min-w-[48px]',
    };

    const variants = {
      primary:
        'bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-90 active:scale-[0.96] shadow-sm focus-visible:ring-[var(--focus-ring)]',
      secondary:
        'bg-[var(--surface-elevated)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] border border-[var(--border)] active:scale-[0.96] focus-visible:ring-[var(--focus-ring)]',
      outline:
        'bg-transparent text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] border border-[var(--border)] active:scale-[0.96] focus-visible:ring-[var(--focus-ring)]',
      ghost:
        'bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] focus-visible:ring-[var(--focus-ring)]',
      danger:
        'bg-[var(--danger)] text-[var(--danger-contrast,#ffffff)] hover:opacity-90 active:scale-[0.96] focus-visible:ring-[var(--danger)]',
      ai: 'bg-[var(--surface-elevated)] text-[var(--ai)] border border-[var(--ai)] shadow-[0_0_12px_var(--ai-glow)] hover:shadow-[0_0_18px_var(--ai-glow)] active:scale-[0.96] focus-visible:ring-[var(--ai)]',
    };

    return [...base, sizes[this.size()], variants[this.variant()]].join(' ');
  });

  handleClick(event: MouseEvent): void {
    if (!this.disabled() && !this.loading()) {
      this.clicked.emit(event);
    }
  }
}
