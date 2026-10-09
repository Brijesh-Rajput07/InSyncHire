import { Component, input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

export type BadgeVariant = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'outline';
export type BadgeSize = 'sm' | 'md';

@Component({
  selector: 'app-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span [class]="classes()">
      <ng-content></ng-content>
    </span>
  `,
  styles: [
    `
      :host {
        display: inline-flex;
      }
    `,
  ],
})
export class BadgeComponent {
  variant = input<BadgeVariant>('neutral');
  size = input<BadgeSize>('md');

  classes = computed(() => {
    const base = 'inline-flex items-center font-medium font-mono rounded-full select-none';

    const sizes = {
      sm: 'px-2 py-0.5 text-[11px] leading-tight',
      md: 'px-2.5 py-1 text-xs leading-normal',
    };

    const variants = {
      neutral:
        'bg-[var(--surface-elevated)] text-[var(--text-secondary)] border border-[var(--border)]',
      primary: 'bg-[var(--primary)] text-[var(--primary-contrast)] shadow-sm',
      success: 'bg-[var(--success)]/15 text-[var(--success)] border border-[var(--success)]/30',
      warning: 'bg-[var(--warning)]/15 text-[var(--warning)] border border-[var(--warning)]/30',
      danger: 'bg-[var(--danger)]/15 text-[var(--danger)] border border-[var(--danger)]/30',
      outline: 'bg-transparent text-[var(--text-primary)] border border-[var(--border)]',
    };

    return [base, sizes[this.size()], variants[this.variant()]].join(' ');
  });
}
