import { TemplateRef } from '@angular/core';

export type DataTableDensity = 'compact' | 'comfortable' | 'spacious';

export type SortDirection = 'asc' | 'desc' | null;

export interface SortState {
  key: string;
  direction: SortDirection;
}

export type TableCellType =
  'text' | 'candidate' | 'evidence' | 'status' | 'badge' | 'date' | 'custom';

export interface DataTableColumn<T = any> {
  key: string;
  header: string;
  sortable?: boolean;
  align?: 'left' | 'center' | 'right';
  width?: string;
  type?: TableCellType;
  /**
   * Optional custom cell template for this column
   */
  cellTemplate?: TemplateRef<{ $implicit: T; value: any; row: T; index: number }>;
}
