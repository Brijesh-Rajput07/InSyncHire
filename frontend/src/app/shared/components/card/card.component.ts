import { Component, input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

export type CardVariant = 'default' | 'elevated' | 'subtle' | 'ai';

export type CardDensity = 'compact' | 'comfortable' | 'spacious';

@Component({
  selector: 'app-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div [class]="classes()">
      @if (title()) {
        <div [class]="headerClasses()">
          <h3 class="font-serif text-lg font-semibold text-[var(--text-primary)]">
            {{ title() }}
          </h3>
          @if (subtitle()) {
            <span class="text-xs text-[var(--text-secondary)]">{{ subtitle() }}</span>
          }
        </div>
      }

      <div [class]="bodyClasses()">
        <ng-content></ng-content>
      </div>
    </div>
  `,
})
export class CardComponent {
  variant = input<CardVariant>('default');
  density = input<CardDensity>('comfortable');
  title = input<string>('');
  subtitle = input<string>('');

  headerClasses = computed(() => {
    const base = 'border-b border-[var(--border)] flex items-center justify-between';
    const paddings = {
      compact: 'px-3 py-2.5',
      comfortable: 'px-4 py-3',
      spacious: 'px-5 py-4',
    };
    return `${base} ${paddings[this.density()]}`;
  });

  bodyClasses = computed(() => {
    const paddings = {
      compact: 'p-3',
      comfortable: 'p-4',
      spacious: 'p-5',
    };
    return paddings[this.density()];
  });

  classes = computed(() => {
    const base = 'rounded-xl border transition-all overflow-hidden';
    const variants = {
      default: 'bg-[var(--surface-card)] border-[var(--border)] shadow-sm',
      elevated: 'bg-[var(--surface-elevated)] border-[var(--border)] shadow-md',
      subtle: 'bg-[var(--surface-subtle)] border-[var(--border-subtle)]',
      ai: 'bg-[var(--surface-card)] border-[var(--ai)] shadow-[0_0_16px_var(--ai-glow)]',
    };
    return `${base} ${variants[this.variant()]}`;
  });
}
