import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { DataTableComponent } from './data-table.component';
import { DataTableColumn } from './data-table.types';

describe('DataTableComponent', () => {
  let component: DataTableComponent;
  let fixture: ComponentFixture<DataTableComponent>;

  const mockColumns: DataTableColumn[] = [
    { key: 'name', header: 'Candidate', sortable: true, type: 'text' },
    { key: 'score', header: 'Score', sortable: true, align: 'right' },
    { key: 'role', header: 'Role', sortable: false },
  ];

  const mockData = [
    { id: '1', name: 'Zack Taylor', score: 85, role: 'Frontend Engineer' },
    { id: '2', name: 'Alice Walker', score: 95, role: 'Staff Backend' },
    { id: '3', name: 'Charlie Day', score: 90, role: 'DevOps Lead' },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DataTableComponent],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();

    fixture = TestBed.createComponent(DataTableComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('columns', mockColumns);
    fixture.componentRef.setInput('data', mockData);
    fixture.componentRef.setInput('rowKey', 'id');
    fixture.detectChanges();
  });

  it('renders table columns and rows', () => {
    expect(component.columns().length).toBe(3);
    expect(component.sortedData().length).toBe(3);
  });

  it('cycles sort state: asc -> desc -> null', () => {
    const col = mockColumns[0]; // 'name'

    // First click: asc
    component.handleHeaderClick(col);
    expect(component.sort()?.direction).toBe('asc');
    expect(component.sortedData()[0].name).toBe('Alice Walker');

    // Second click: desc
    component.handleHeaderClick(col);
    expect(component.sort()?.direction).toBe('desc');
    expect(component.sortedData()[0].name).toBe('Zack Taylor');

    // Third click: null
    component.handleHeaderClick(col);
    expect(component.sort()).toBeNull();
  });

  it('toggles row selection and select all', () => {
    fixture.componentRef.setInput('selectable', true);
    fixture.detectChanges();

    // Select single row
    component.toggleRowSelection(mockData[0]);
    expect(component.isSelected(mockData[0])).toBe(true);
    expect(component.isAllSelected()).toBe(false);

    // Toggle select all
    component.toggleSelectAll();
    expect(component.isAllSelected()).toBe(true);

    // Toggle select all off
    component.toggleSelectAll();
    expect(component.isAllSelected()).toBe(false);
  });

  it('applies density classes correctly', () => {
    fixture.componentRef.setInput('density', 'compact');
    fixture.detectChanges();
    expect(component.headerPaddingClass()).toContain('py-2');

    fixture.componentRef.setInput('density', 'spacious');
    fixture.detectChanges();
    expect(component.headerPaddingClass()).toContain('py-4');
  });

  it('reports correct aria-sort attributes', () => {
    const sortableCol = mockColumns[0];
    const nonSortableCol = mockColumns[2];

    expect(component.getAriaSort(nonSortableCol)).toBeNull();
    expect(component.getAriaSort(sortableCol)).toBe('none');

    component.handleHeaderClick(sortableCol);
    expect(component.getAriaSort(sortableCol)).toBe('ascending');

    component.handleHeaderClick(sortableCol);
    expect(component.getAriaSort(sortableCol)).toBe('descending');
  });
});
