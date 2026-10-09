import { Component, input, output, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-drawer',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-[var(--z-drawer)] flex"
        [class.items-end]="position() === 'bottom'"
        [class.justify-end]="position() === 'right'"
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="title()"
      >
        <!-- Backdrop -->
        <div
          class="fixed inset-0 bg-black/60 backdrop-blur-sm animate-fade-in"
          (click)="closed.emit()"
          aria-hidden="true"
        ></div>

        <!-- Panel -->
        <div
          class="relative bg-[var(--surface-card)] border-[var(--border)] shadow-2xl z-10 flex flex-col transition-all overflow-hidden safe-bottom"
          [class.w-full]="position() === 'bottom'"
          [class.max-h-[90vh]]="position() === 'bottom'"
          [class.rounded-t-2xl]="position() === 'bottom'"
          [class.border-t]="position() === 'bottom'"
          [class.animate-slide-up]="position() === 'bottom'"
          [class.h-full]="position() === 'right'"
          [class.w-96]="position() === 'right'"
          [class.max-w-[85vw]]="position() === 'right'"
          [class.border-l]="position() === 'right'"
          [class.animate-slide-left]="position() === 'right'"
        >
          <!-- Header -->
          <div class="flex items-center justify-between p-4 sm:p-5 border-b border-[var(--border)]">
            <h2 class="font-serif text-lg font-semibold text-[var(--text-primary)]">
              {{ title() }}
            </h2>
            <button
              type="button"
              class="min-h-[44px] min-w-[44px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              (click)="closed.emit()"
              aria-label="Close drawer"
            >
              ✕
            </button>
          </div>

          <!-- Body -->
          <div class="flex-1 overflow-y-auto p-4 sm:p-5">
            <ng-content></ng-content>
          </div>

          <!-- Footer (optional actions) -->
          <div
            class="p-4 border-t border-[var(--border)] bg-[var(--surface-elevated)] flex justify-end gap-2"
          >
            <button
              type="button"
              class="px-4 py-2 text-sm font-medium rounded-md bg-[var(--surface-subtle)] text-[var(--text-primary)] hover:opacity-90 min-h-[44px]"
              (click)="closed.emit()"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class DrawerComponent {
  open = input<boolean>(false);
  title = input<string>('Details');
  position = input<'right' | 'bottom'>('right');

  closed = output<void>();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open()) {
      this.closed.emit();
    }
  }
}
