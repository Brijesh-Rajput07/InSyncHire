import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-candidate-cell',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="inline-flex items-center gap-3">
      @if (blindReview()) {
        <!-- Blind Review Pseudonym Avatar Placeholder -->
        <div
          class="w-8 h-8 rounded-full bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center text-[var(--text-muted)] flex-shrink-0"
          title="Blind Review: Identity Masked"
          aria-hidden="true"
        >
          <span class="font-mono text-xs">#</span>
        </div>
        <div class="flex flex-col min-w-0">
          <div class="flex items-center gap-1.5">
            <span class="font-mono font-semibold text-xs text-[var(--text-primary)] truncate">
              {{ pseudonym() }}
            </span>
            <span
              class="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[10px] font-mono bg-[var(--surface-subtle)] text-[var(--text-muted)] border border-[var(--border-subtle)]"
              title="Blind review active to mitigate evaluation bias"
            >
              🔒 Blind
            </span>
          </div>
          @if (role()) {
            <span class="text-[11px] text-[var(--text-muted)] truncate">{{ role() }}</span>
          }
        </div>
      } @else {
        <!-- De-anonymized Full Candidate Identity -->
        <div
          class="relative w-8 h-8 rounded-full bg-[var(--primary)]/15 border border-[var(--primary)]/30 flex items-center justify-center text-[var(--primary)] font-semibold text-xs flex-shrink-0"
        >
          @if (avatarUrl()) {
            <img
              [src]="avatarUrl()"
              [alt]="name()"
              class="w-full h-full rounded-full object-cover"
            />
          } @else {
            <span>{{ initials() }}</span>
          }
        </div>
        <div class="flex flex-col min-w-0">
          <span class="font-medium text-xs text-[var(--text-primary)] truncate">{{ name() }}</span>
          @if (role()) {
            <span class="text-[11px] text-[var(--text-muted)] truncate">{{ role() }}</span>
          }
        </div>
      }
    </div>
  `,
})
export class CandidateCellComponent {
  name = input.required<string>();
  pseudonym = input<string>('Candidate #A924');
  role = input<string>('');
  avatarUrl = input<string | null>(null);
  blindReview = input<boolean>(true);

  get initials(): () => string {
    return () => {
      const parts = this.name().trim().split(/\s+/);
      if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    };
  }
}
