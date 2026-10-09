import { Component, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-evidence-cell',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="inline-flex items-center flex-wrap gap-2 py-0.5">
      <!-- AI Rank Badge -->
      <span
        class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-mono font-medium bg-[var(--surface-elevated)] border border-[var(--ai)] text-[var(--ai)] flex-shrink-0"
      >
        <span class="ai-glyph">✦</span> Rank #{{ rank() }}
        @if (score()) {
          <span class="opacity-75 text-[10px]">({{ score() }}%)</span>
        }
      </span>

      <!-- Matched Skills Pills -->
      <div class="inline-flex items-center gap-1 flex-wrap">
        @for (skill of skillList(); track skill) {
          <span
            class="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[var(--surface-subtle)] text-[var(--text-secondary)] border border-[var(--border-subtle)]"
          >
            {{ skill }}
          </span>
        }
      </div>

      <!-- Action Button -->
      @if (showAction()) {
        <button
          type="button"
          (click)="$event.stopPropagation(); viewEvidence.emit()"
          class="text-xs text-[var(--primary)] hover:underline font-medium min-h-[36px] inline-flex items-center px-1 rounded focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--focus-ring)]"
          aria-label="View AI synthesis evidence breakdown"
        >
          View evidence
        </button>
      }
    </div>
  `,
})
export class EvidenceCellComponent {
  rank = input<number | string>(1);
  score = input<number | string | null>(null);
  skills = input<string | string[]>(['Raft', 'Go']);
  showAction = input<boolean>(true);

  viewEvidence = output<void>();

  skillList = computed(() => {
    const s = this.skills();
    if (Array.isArray(s)) return s;
    if (typeof s === 'string') return s.split(',').map((item) => item.trim());
    return [];
  });
}
