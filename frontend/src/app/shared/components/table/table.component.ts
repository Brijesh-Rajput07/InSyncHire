import { Component, input, output, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface TableColumn {
  key: string;
  header: string;
  sortable?: boolean;
  align?: 'left' | 'center' | 'right';
  width?: string;
  type?: 'text' | 'badge' | 'evidence' | 'status';
}

export type SortDirection = 'asc' | 'desc' | null;

export interface SortState {
  key: string;
  direction: SortDirection;
}

@Component({
  selector: 'app-table',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="w-full flex flex-col font-sans">
      <!-- Horizontal Scrollable Container strictly isolated from body layout -->
      <div
        tabindex="0"
        role="region"
        aria-label="Data table scroll region"
        class="w-full overflow-x-auto border border-[var(--border)] rounded-lg bg-[var(--surface-card)] shadow-sm focus:outline-none focus:ring-1 focus:ring-[var(--focus-ring)]"
      >
        <table class="w-full text-left border-collapse text-sm">
          <!-- Sticky Header -->
          <thead
            class="sticky top-0 z-10 bg-[var(--surface-elevated)] border-b border-[var(--border)] select-none"
          >
            <tr>
              @if (selectable()) {
                <th class="w-12 px-4 py-3 text-center">
                  <input
                    type="checkbox"
                    [checked]="isAllSelected()"
                    (change)="toggleSelectAll()"
                    class="rounded border-[var(--border)] text-[var(--primary)] focus:ring-[var(--focus-ring)] min-h-[20px] min-w-[20px] cursor-pointer"
                    aria-label="Select all rows"
                  />
                </th>
              }
              @for (col of columns(); track col.key) {
                <th
                  class="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] whitespace-nowrap"
                  [style.width]="col.width || 'auto'"
                  [class.cursor-pointer]="col.sortable"
                  [class.hover:text-[var(--text-primary)]]="col.sortable"
                  [attr.aria-sort]="getAriaSort(col)"
                  (click)="handleHeaderClick(col)"
                >
                  <div
                    class="inline-flex items-center gap-1.5"
                    [class.justify-end]="col.align === 'right'"
                    [class.justify-center]="col.align === 'center'"
                  >
                    <span>{{ col.header }}</span>
                    @if (col.sortable) {
                      <span
                        class="text-xs transition-transform"
                        [class.text-[var(--primary)]]="sort()?.key === col.key"
                      >
                        @if (sort()?.key === col.key) {
                          {{ sort()?.direction === 'asc' ? '▲' : '▼' }}
                        } @else {
                          <span class="text-[var(--text-muted)] opacity-60">↕</span>
                        }
                      </span>
                    }
                  </div>
                </th>
              }
            </tr>
          </thead>

          <!-- Table Body -->
          <tbody class="divide-y divide-[var(--border-subtle)] text-[var(--text-primary)]">
            @if (loading()) {
              <!-- Loading Skeleton Rows -->
              @for (i of [1, 2, 3, 4]; track i) {
                <tr class="animate-pulse">
                  @if (selectable()) {
                    <td class="px-4 py-3.5 text-center">
                      <div class="h-4 w-4 bg-[var(--surface-subtle)] rounded mx-auto"></div>
                    </td>
                  }
                  @for (col of columns(); track col.key) {
                    <td class="px-4 py-3.5">
                      <div class="h-4 bg-[var(--surface-subtle)] rounded w-3/4"></div>
                    </td>
                  }
                </tr>
              }
            } @else if (data().length === 0) {
              <!-- Intentional Empty State -->
              <tr>
                <td [attr.colspan]="totalColspan()" class="py-12 px-4 text-center">
                  <div class="max-w-xs mx-auto flex flex-col items-center justify-center gap-2">
                    <span class="text-3xl text-[var(--text-muted)]" aria-hidden="true">∅</span>
                    <h4 class="text-sm font-semibold text-[var(--text-primary)]">
                      {{ emptyTitle() }}
                    </h4>
                    <p class="text-xs text-[var(--text-secondary)]">{{ emptyDescription() }}</p>
                  </div>
                </td>
              </tr>
            } @else {
              <!-- Data Rows -->
              @for (row of sortedData(); track trackByFn(row); let idx = $index) {
                <tr
                  class="transition-colors hover:bg-[var(--surface-subtle)] cursor-pointer group"
                  [class.bg-[var(--surface-subtle)]]="isSelected(row)"
                  (click)="handleRowClick(row)"
                >
                  @if (selectable()) {
                    <td class="px-4 py-3.5 text-center" (click)="$event.stopPropagation()">
                      <input
                        type="checkbox"
                        [checked]="isSelected(row)"
                        (change)="toggleRowSelection(row)"
                        class="rounded border-[var(--border)] text-[var(--primary)] focus:ring-[var(--focus-ring)] min-h-[20px] min-w-[20px] cursor-pointer"
                        [attr.aria-label]="'Select row ' + (idx + 1)"
                      />
                    </td>
                  }
                  @for (col of columns(); track col.key) {
                    <td
                      class="px-4 py-3.5 whitespace-nowrap text-sm"
                      [class.text-right]="col.align === 'right'"
                      [class.text-center]="col.align === 'center'"
                    >
                      @if (col.type === 'evidence') {
                        <!-- Dimensional Evidence Cell (Item G pattern) -->
                        <div class="inline-flex items-center gap-2">
                          <span
                            class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-mono font-medium bg-[var(--surface-elevated)] border border-[var(--ai)] text-[var(--ai)]"
                          >
                            <span class="ai-glyph">✦</span> Rank #{{
                              row[col.key]?.rank || row.rank || idx + 1
                            }}
                          </span>
                          <span class="text-xs text-[var(--text-muted)]">
                            {{ row[col.key]?.matched || 'Raft, Go' }}
                          </span>
                          <button
                            type="button"
                            (click)="$event.stopPropagation(); evidenceClicked.emit(row)"
                            class="text-xs text-[var(--primary)] hover:underline font-medium ml-1 min-h-[36px] inline-flex items-center"
                          >
                            View evidence
                          </button>
                        </div>
                      } @else if (col.type === 'status') {
                        <!-- Status Badge (APPLIED / ADVANCED / REJECTED) -->
                        <span
                          class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-mono font-medium"
                          [class.bg-[var(--success)]/15]="row[col.key] === 'ADVANCED'"
                          [class.text-[var(--success)]]="row[col.key] === 'ADVANCED'"
                          [class.border-[var(--success)]/30]="row[col.key] === 'ADVANCED'"
                          [class.bg-[var(--danger)]/15]="row[col.key] === 'REJECTED'"
                          [class.text-[var(--danger)]]="row[col.key] === 'REJECTED'"
                          [class.border-[var(--danger)]/30]="row[col.key] === 'REJECTED'"
                          [class.bg-[var(--surface-elevated)]]="row[col.key] === 'APPLIED'"
                          [class.text-[var(--text-secondary)]]="row[col.key] === 'APPLIED'"
                        >
                          {{ row[col.key] }}
                        </span>
                      } @else {
                        {{ row[col.key] }}
                      }
                    </td>
                  }
                </tr>
              }
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class TableComponent {
  columns = input.required<TableColumn[]>();
  data = input<any[]>([]);
  loading = input<boolean>(false);
  selectable = input<boolean>(false);
  emptyTitle = input<string>('No records available');
  emptyDescription = input<string>('There are no items matching this view.');
  rowKey = input<string>('id');

  rowClicked = output<any>();
  selectionChanged = output<any[]>();
  sortChanged = output<SortState>();
  evidenceClicked = output<any>();

  selectedRows = signal<Set<any>>(new Set());
  sort = signal<SortState | null>(null);

  totalColspan = computed(() => this.columns().length + (this.selectable() ? 1 : 0));

  sortedData = computed(() => {
    const list = [...this.data()];
    const currentSort = this.sort();
    if (!currentSort || !currentSort.direction) return list;

    const { key, direction } = currentSort;
    return list.sort((a, b) => {
      const valA = a[key];
      const valB = b[key];
      if (valA === valB) return 0;
      if (valA == null) return 1;
      if (valB == null) return -1;
      const compare = valA > valB ? 1 : -1;
      return direction === 'asc' ? compare : -compare;
    });
  });

  isAllSelected = computed(() => {
    const d = this.data();
    return d.length > 0 && this.selectedRows().size === d.length;
  });

  trackByFn(row: any): any {
    return row[this.rowKey()] ?? row;
  }

  isSelected(row: any): boolean {
    return this.selectedRows().has(this.trackByFn(row));
  }

  getAriaSort(col: TableColumn): string | null {
    if (!col.sortable) return null;
    const s = this.sort();
    if (s?.key === col.key) {
      return s.direction === 'asc' ? 'ascending' : s.direction === 'desc' ? 'descending' : 'none';
    }
    return 'none';
  }

  toggleRowSelection(row: any): void {
    const key = this.trackByFn(row);
    this.selectedRows.update((set) => {
      const next = new Set(set);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
    this.emitSelection();
  }

  toggleSelectAll(): void {
    if (this.isAllSelected()) {
      this.selectedRows.set(new Set());
    } else {
      const allKeys = new Set(this.data().map((r) => this.trackByFn(r)));
      this.selectedRows.set(allKeys);
    }
    this.emitSelection();
  }

  private emitSelection(): void {
    const selected = this.data().filter((r) => this.selectedRows().has(this.trackByFn(r)));
    this.selectionChanged.emit(selected);
  }

  handleHeaderClick(col: TableColumn): void {
    if (!col.sortable) return;

    const current = this.sort();
    let nextDirection: SortDirection = 'asc';

    if (current && current.key === col.key) {
      if (current.direction === 'asc') nextDirection = 'desc';
      else if (current.direction === 'desc') nextDirection = null;
    }

    const nextSort: SortState | null = nextDirection
      ? { key: col.key, direction: nextDirection }
      : null;
    this.sort.set(nextSort);
    if (nextSort) {
      this.sortChanged.emit(nextSort);
    }
  }

  handleRowClick(row: any): void {
    this.rowClicked.emit(row);
  }
}
