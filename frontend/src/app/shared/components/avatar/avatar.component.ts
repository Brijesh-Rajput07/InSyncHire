import { Component, input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

export type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';
export type AvatarStatus = 'online' | 'offline' | 'busy' | 'away';

@Component({
  selector: 'app-avatar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="relative inline-flex items-center justify-center select-none"
      [class]="containerSize()"
    >
      @if (src()) {
        <img
          [src]="src()"
          [alt]="alt() || name()"
          class="w-full h-full rounded-full object-cover border border-[var(--border)]"
        />
      } @else {
        <div
          class="w-full h-full rounded-full flex items-center justify-center font-semibold font-mono uppercase bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--text-primary)]"
        >
          {{ initials() }}
        </div>
      }

      @if (status()) {
        <span
          class="absolute bottom-0 right-0 rounded-full ring-2 ring-[var(--surface-card)]"
          [class]="statusBadgeClasses()"
          role="status"
          [attr.aria-label]="'Status: ' + status()"
        ></span>
      }
    </div>
  `,
})
export class AvatarComponent {
  name = input<string>('');
  src = input<string>('');
  alt = input<string>('');
  size = input<AvatarSize>('md');
  status = input<AvatarStatus | null>(null);

  initials = computed(() => {
    const n = this.name().trim();
    if (!n) return '?';
    const parts = n.split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return n.substring(0, 2).toUpperCase();
  });

  containerSize = computed(() => {
    const map = {
      sm: 'w-8 h-8 text-xs',
      md: 'w-10 h-10 text-sm',
      lg: 'w-12 h-12 text-base',
      xl: 'w-16 h-16 text-lg',
    };
    return map[this.size()];
  });

  statusBadgeClasses = computed(() => {
    const sizeMap = {
      sm: 'w-2 h-2',
      md: 'w-2.5 h-2.5',
      lg: 'w-3 h-3',
      xl: 'w-3.5 h-3.5',
    };
    const colorMap = {
      online: 'bg-[var(--success)]',
      offline: 'bg-[var(--text-muted)]',
      busy: 'bg-[var(--danger)]',
      away: 'bg-[var(--warning)]',
    };
    const s = this.status() || 'offline';
    return `${sizeMap[this.size()]} ${colorMap[s]}`;
  });
}
