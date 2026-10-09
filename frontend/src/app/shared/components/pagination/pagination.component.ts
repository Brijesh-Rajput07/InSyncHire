import { Component, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [CommonModule],
  template: `
    <nav
      class="flex flex-col sm:flex-row items-center justify-between gap-4 py-3 select-none"
      aria-label="Pagination Navigation"
    >
      <div class="text-xs text-[var(--text-muted)] font-mono">
        Showing page <strong class="text-[var(--text-primary)]">{{ currentPage() }}</strong> of
        <strong class="text-[var(--text-primary)]">{{ totalPages() }}</strong>
        @if (totalItems() > 0) {
          <span> ({{ totalItems() }} total items)</span>
        }
      </div>

      <div class="flex items-center gap-1.5">
        <button
          type="button"
          [disabled]="currentPage() <= 1"
          (click)="onPage(currentPage() - 1)"
          class="inline-flex items-center justify-center px-3 py-2 text-xs font-medium rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] disabled:opacity-40 disabled:cursor-not-allowed min-h-[44px] min-w-[44px] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          aria-label="Previous page"
        >
          Previous
        </button>

        @for (p of pages(); track p) {
          @if (p === -1) {
            <span class="px-2 py-1 text-xs text-[var(--text-muted)]">…</span>
          } @else {
            <button
              type="button"
              [attr.aria-current]="currentPage() === p ? 'page' : null"
              (click)="onPage(p)"
              class="inline-flex items-center justify-center px-3 py-2 text-xs font-mono font-medium rounded-md transition-all min-h-[44px] min-w-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              [class.bg-[var(--primary)]]="currentPage() === p"
              [class.text-[var(--primary-contrast)]]="currentPage() === p"
              [class.border]="currentPage() !== p"
              [class.border-[var(--border)]]="currentPage() !== p"
              [class.bg-[var(--surface-elevated)]]="currentPage() !== p"
              [class.text-[var(--text-primary)]]="currentPage() !== p"
              [class.hover:bg-[var(--surface-subtle)]]="currentPage() !== p"
            >
              {{ p }}
            </button>
          }
        }

        <button
          type="button"
          [disabled]="currentPage() >= totalPages()"
          (click)="onPage(currentPage() + 1)"
          class="inline-flex items-center justify-center px-3 py-2 text-xs font-medium rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] disabled:opacity-40 disabled:cursor-not-allowed min-h-[44px] min-w-[44px] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          aria-label="Next page"
        >
          Next
        </button>
      </div>
    </nav>
  `,
})
export class PaginationComponent {
  currentPage = input.required<number>();
  totalPages = input.required<number>();
  totalItems = input<number>(0);

  pageChange = output<number>();

  pages = computed(() => {
    const total = this.totalPages();
    const curr = this.currentPage();
    const result: number[] = [];

    if (total <= 7) {
      for (let i = 1; i <= total; i++) result.push(i);
    } else {
      result.push(1);
      if (curr > 3) result.push(-1); // ellipsis
      const start = Math.max(2, curr - 1);
      const end = Math.min(total - 1, curr + 1);
      for (let i = start; i <= end; i++) result.push(i);
      if (curr < total - 2) result.push(-1); // ellipsis
      result.push(total);
    }
    return result;
  });

  onPage(page: number): void {
    if (page >= 1 && page <= this.totalPages() && page !== this.currentPage()) {
      this.pageChange.emit(page);
    }
  }
}
