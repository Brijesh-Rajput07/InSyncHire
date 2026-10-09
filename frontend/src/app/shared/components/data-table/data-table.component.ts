import { Component, input, output, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataTableColumn, DataTableDensity, SortDirection, SortState } from './data-table.types';
import { CandidateCellComponent } from './candidate-cell.component';
import { EvidenceCellComponent } from './evidence-cell.component';

@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [CommonModule, CandidateCellComponent, EvidenceCellComponent],
  template: `
    <div class="w-full flex flex-col font-sans gap-3">
      <!-- Error State -->
      @if (error()) {
        <div
          role="alert"
          class="w-full p-4 rounded-xl border border-[var(--danger)]/30 bg-[var(--danger)]/10 text-[var(--text-primary)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <div class="flex items-center gap-2">
            <span class="text-lg text-[var(--danger)]" aria-hidden="true">⚠</span>
            <div>
              <p class="text-sm font-semibold text-[var(--danger)]">{{ error() }}</p>
              <p class="text-xs text-[var(--text-secondary)]">
                Failed to retrieve data. Please retry or contact system administrator.
              </p>
            </div>
          </div>
          <button
            type="button"
            (click)="retryClicked.emit()"
            class="inline-flex items-center justify-center px-3 py-1.5 rounded-lg border border-[var(--danger)]/40 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--danger)]/20 focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] min-h-[36px]"
          >
            Retry Request
          </button>
        </div>
      }

      <!-- DESKTOP / TABLET: Table with Sticky Header (hidden on <640px) -->
      <div class="hidden sm:block w-full">
        <div
          tabindex="0"
          role="region"
          aria-label="Data table scroll region"
          class="w-full overflow-x-auto border border-[var(--border)] rounded-xl bg-[var(--surface-card)] shadow-sm focus:outline-none focus:ring-1 focus:ring-[var(--focus-ring)]"
        >
          <table
            class="w-full text-left border-collapse"
            [class.text-xs]="density() === 'compact'"
            [class.text-sm]="density() === 'comfortable'"
            [class.text-base]="density() === 'spacious'"
            [attr.aria-busy]="loading()"
          >
            <!-- Sticky Header -->
            <thead
              class="sticky top-0 z-10 bg-[var(--surface-elevated)] border-b border-[var(--border)] select-none"
            >
              <tr>
                @if (selectable()) {
                  <th class="w-12 text-center" [ngClass]="headerPaddingClass()">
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
                    class="font-semibold uppercase tracking-wider text-[var(--text-secondary)] whitespace-nowrap"
                    [ngClass]="headerPaddingClass()"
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
                          class="transition-transform font-mono"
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
                <!-- Loading Skeleton matching active row height -->
                @for (i of [1, 2, 3, 4, 5]; track i) {
                  <tr class="animate-pulse">
                    @if (selectable()) {
                      <td class="text-center" [ngClass]="cellPaddingClass()">
                        <div class="h-4 w-4 bg-[var(--surface-subtle)] rounded mx-auto"></div>
                      </td>
                    }
                    @for (col of columns(); track col.key) {
                      <td [ngClass]="cellPaddingClass()">
                        <div
                          class="bg-[var(--surface-subtle)] rounded w-3/4"
                          [ngClass]="skeletonHeightClass()"
                        ></div>
                      </td>
                    }
                  </tr>
                }
              } @else if (sortedData().length === 0) {
                <!-- Compact Empty State (<= 240px tall) -->
                <tr>
                  <td [attr.colspan]="totalColspan()" class="py-10 px-4 text-center">
                    <div
                      class="max-w-sm mx-auto flex flex-col items-center justify-center gap-2 max-h-[220px]"
                    >
                      <span class="text-2xl text-[var(--text-muted)]" aria-hidden="true">∅</span>
                      <h4 class="text-sm font-semibold text-[var(--text-primary)]">
                        {{ emptyTitle() }}
                      </h4>
                      <p class="text-xs text-[var(--text-secondary)] leading-normal">
                        {{ emptyDescription() }}
                      </p>
                      <div class="mt-2">
                        <ng-content select="[emptyAction]"></ng-content>
                      </div>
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
                      <td
                        class="text-center"
                        [ngClass]="cellPaddingClass()"
                        (click)="$event.stopPropagation()"
                      >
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
                        [ngClass]="cellPaddingClass()"
                        [class.text-right]="col.align === 'right'"
                        [class.text-center]="col.align === 'center'"
                      >
                        <!-- Custom Template -->
                        @if (col.cellTemplate) {
                          <ng-container
                            *ngTemplateOutlet="
                              col.cellTemplate;
                              context: {
                                $implicit: row,
                                value: getCellValue(row, col.key),
                                row: row,
                                index: idx,
                              }
                            "
                          ></ng-container>
                        } @else if (col.type === 'candidate') {
                          <!-- Blind Review Candidate Cell -->
                          <app-candidate-cell
                            [name]="getCandidateName(row, col.key, idx)"
                            [pseudonym]="getCandidatePseudonym(row, col.key, idx)"
                            [role]="getCandidateRole(row, col.key)"
                            [avatarUrl]="getCandidateAvatar(row, col.key)"
                            [blindReview]="blindReview()"
                          ></app-candidate-cell>
                        } @else if (col.type === 'evidence') {
                          <!-- AI Evidence Cell -->
                          <app-evidence-cell
                            [rank]="getEvidenceRank(row, col.key, idx)"
                            [score]="getEvidenceScore(row, col.key)"
                            [skills]="getEvidenceSkills(row, col.key)"
                            (viewEvidence)="evidenceClicked.emit(row)"
                          ></app-evidence-cell>
                        } @else if (col.type === 'status') {
                          <!-- Status Badge -->
                          <span
                            class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-mono font-medium"
                            [class.bg-[var(--success)]/15]="
                              isAdvancedOrHired(getCellValue(row, col.key))
                            "
                            [class.text-[var(--success)]]="
                              isAdvancedOrHired(getCellValue(row, col.key))
                            "
                            [class.border]="true"
                            [class.border-[var(--success)]/30]="
                              isAdvancedOrHired(getCellValue(row, col.key))
                            "
                            [class.bg-[var(--danger)]/15]="isRejected(getCellValue(row, col.key))"
                            [class.text-[var(--danger)]]="isRejected(getCellValue(row, col.key))"
                            [class.border-[var(--danger)]/30]="
                              isRejected(getCellValue(row, col.key))
                            "
                            [class.bg-[var(--surface-elevated)]]="
                              !isAdvancedOrHired(getCellValue(row, col.key)) &&
                              !isRejected(getCellValue(row, col.key))
                            "
                            [class.text-[var(--text-secondary)]]="
                              !isAdvancedOrHired(getCellValue(row, col.key)) &&
                              !isRejected(getCellValue(row, col.key))
                            "
                            [class.border-[var(--border)]]="
                              !isAdvancedOrHired(getCellValue(row, col.key)) &&
                              !isRejected(getCellValue(row, col.key))
                            "
                          >
                            {{ getCellValue(row, col.key) }}
                          </span>
                        } @else {
                          {{ getCellValue(row, col.key) }}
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

      <!-- MOBILE (< 640px): Stacked Card List (No Sideways Scrolling Grid) -->
      <div class="block sm:hidden w-full space-y-3" role="feed" aria-label="Candidate records">
        @if (loading()) {
          @for (i of [1, 2, 3]; track i) {
            <div
              class="bg-[var(--surface-card)] border border-[var(--border)] rounded-xl p-4 space-y-3 animate-pulse"
            >
              <div class="h-4 bg-[var(--surface-subtle)] rounded w-1/2"></div>
              <div class="h-3 bg-[var(--surface-subtle)] rounded w-3/4"></div>
              <div class="h-3 bg-[var(--surface-subtle)] rounded w-1/3"></div>
            </div>
          }
        } @else if (sortedData().length === 0) {
          <div
            class="bg-[var(--surface-card)] border border-[var(--border)] rounded-xl p-6 text-center max-h-[240px] flex flex-col items-center justify-center gap-2"
          >
            <span class="text-2xl text-[var(--text-muted)]" aria-hidden="true">∅</span>
            <h4 class="text-sm font-semibold text-[var(--text-primary)]">{{ emptyTitle() }}</h4>
            <p class="text-xs text-[var(--text-secondary)]">{{ emptyDescription() }}</p>
          </div>
        } @else {
          @for (row of sortedData(); track trackByFn(row); let idx = $index) {
            <div
              tabindex="0"
              role="article"
              [attr.aria-label]="'Candidate record ' + (idx + 1)"
              class="bg-[var(--surface-card)] border border-[var(--border)] rounded-xl p-3.5 space-y-2.5 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]"
              [class.ring-2]="isSelected(row)"
              [class.ring-[var(--primary)]]="isSelected(row)"
              (click)="handleRowClick(row)"
              (keydown.enter)="handleRowClick(row)"
            >
              <!-- Card Top Row: Selection + Primary Tag -->
              <div class="flex items-center justify-between pb-2 border-b border-[var(--border)]">
                <div class="flex items-center gap-2">
                  @if (selectable()) {
                    <input
                      type="checkbox"
                      [checked]="isSelected(row)"
                      (click)="$event.stopPropagation()"
                      (change)="toggleRowSelection(row)"
                      class="rounded border-[var(--border)] text-[var(--primary)] focus:ring-[var(--focus-ring)] min-h-[22px] min-w-[22px] cursor-pointer"
                      [attr.aria-label]="'Select card ' + (idx + 1)"
                    />
                  }
                  <span class="text-xs font-mono text-[var(--text-muted)]"
                    >Record #{{ idx + 1 }}</span
                  >
                </div>
                <div>
                  <ng-content select="[rowActions]"></ng-content>
                </div>
              </div>

              <!-- Card Field Rows -->
              <div class="space-y-2 text-xs">
                @for (col of columns(); track col.key) {
                  <div class="flex items-start justify-between gap-2">
                    <span
                      class="font-medium text-[var(--text-muted)] uppercase tracking-wider text-[10px] pt-0.5"
                    >
                      {{ col.header }}:
                    </span>
                    <div class="text-right flex-1 flex justify-end">
                      @if (col.type === 'candidate') {
                        <app-candidate-cell
                          [name]="getCandidateName(row, col.key, idx)"
                          [pseudonym]="getCandidatePseudonym(row, col.key, idx)"
                          [role]="getCandidateRole(row, col.key)"
                          [avatarUrl]="getCandidateAvatar(row, col.key)"
                          [blindReview]="blindReview()"
                        ></app-candidate-cell>
                      } @else if (col.type === 'evidence') {
                        <app-evidence-cell
                          [rank]="getEvidenceRank(row, col.key, idx)"
                          [score]="getEvidenceScore(row, col.key)"
                          [skills]="getEvidenceSkills(row, col.key)"
                          (viewEvidence)="evidenceClicked.emit(row)"
                        ></app-evidence-cell>
                      } @else if (col.type === 'status') {
                        <span
                          class="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-medium"
                          [class.bg-[var(--success)]/15]="
                            isAdvancedOrHired(getCellValue(row, col.key))
                          "
                          [class.text-[var(--success)]]="
                            isAdvancedOrHired(getCellValue(row, col.key))
                          "
                          [class.bg-[var(--danger)]/15]="isRejected(getCellValue(row, col.key))"
                          [class.text-[var(--danger)]]="isRejected(getCellValue(row, col.key))"
                        >
                          {{ getCellValue(row, col.key) }}
                        </span>
                      } @else {
                        <span class="text-[var(--text-primary)]">{{
                          getCellValue(row, col.key)
                        }}</span>
                      }
                    </div>
                  </div>
                }
              </div>
            </div>
          }
        }
      </div>

      <!-- Pagination Slot -->
      <div class="w-full">
        <ng-content select="[pagination]"></ng-content>
      </div>
    </div>
  `,
})
export class DataTableComponent<T = any> {
  columns = input.required<DataTableColumn<T>[]>();
  data = input<T[]>([]);
  loading = input<boolean>(false);
  error = input<string | null>(null);
  selectable = input<boolean>(false);
  density = input<DataTableDensity>('comfortable');
  blindReview = input<boolean>(true);
  emptyTitle = input<string>('No records available');
  emptyDescription = input<string>('There are no items matching this view.');
  rowKey = input<string>('id');

  rowClicked = output<T>();
  selectionChanged = output<T[]>();
  sortChanged = output<SortState>();
  evidenceClicked = output<T>();
  retryClicked = output<void>();

  selectedRows = signal<Set<any>>(new Set());
  sort = signal<SortState | null>(null);

  totalColspan = computed(() => this.columns().length + (this.selectable() ? 1 : 0));

  sortedData = computed(() => {
    const list = [...this.data()];
    const currentSort = this.sort();
    if (!currentSort || !currentSort.direction) return list;

    const { key, direction } = currentSort;
    return list.sort((a: any, b: any) => {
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

  headerPaddingClass(): string {
    switch (this.density()) {
      case 'compact':
        return 'px-3 py-2 text-xs';
      case 'spacious':
        return 'px-5 py-4 text-sm';
      case 'comfortable':
      default:
        return 'px-4 py-3 text-xs';
    }
  }

  cellPaddingClass(): string {
    switch (this.density()) {
      case 'compact':
        return 'px-3 py-2';
      case 'spacious':
        return 'px-5 py-4';
      case 'comfortable':
      default:
        return 'px-4 py-3.5';
    }
  }

  skeletonHeightClass(): string {
    switch (this.density()) {
      case 'compact':
        return 'h-3';
      case 'spacious':
        return 'h-5';
      case 'comfortable':
      default:
        return 'h-4';
    }
  }

  trackByFn(row: any): any {
    return row[this.rowKey()] ?? row;
  }

  isSelected(row: any): boolean {
    return this.selectedRows().has(this.trackByFn(row));
  }

  getAriaSort(col: DataTableColumn<T>): string | null {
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

  handleHeaderClick(col: DataTableColumn<T>): void {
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

  getCellValue(row: any, key: string): any {
    return row ? row[key] : undefined;
  }

  isAdvancedOrHired(status: any): boolean {
    return status === 'ADVANCED' || status === 'HIRED';
  }

  isRejected(status: any): boolean {
    return status === 'REJECTED';
  }

  getCandidateName(row: any, colKey: string, idx: number): string {
    return row?.[colKey]?.name ?? row?.name ?? `Candidate #${idx + 1}`;
  }

  getCandidatePseudonym(row: any, colKey: string, idx: number): string {
    return row?.[colKey]?.pseudonym ?? row?.pseudonym ?? `Candidate #${idx + 1}`;
  }

  getCandidateRole(row: any, colKey: string): string {
    return row?.[colKey]?.role ?? row?.role ?? '';
  }

  getCandidateAvatar(row: any, colKey: string): string | null {
    return row?.[colKey]?.avatarUrl ?? row?.avatarUrl ?? null;
  }

  getEvidenceRank(row: any, colKey: string, idx: number): number {
    return row?.[colKey]?.rank ?? row?.rank ?? idx + 1;
  }

  getEvidenceScore(row: any, colKey: string): number | null {
    return row?.[colKey]?.score ?? row?.score ?? null;
  }

  getEvidenceSkills(row: any, colKey: string): string {
    return row?.[colKey]?.matched ?? row?.[colKey]?.skills ?? 'Raft, Go';
  }

  handleRowClick(row: T): void {
    this.rowClicked.emit(row);
  }
}
