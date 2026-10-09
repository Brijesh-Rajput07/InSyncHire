import {
  Component,
  input,
  output,
  ElementRef,
  HostListener,
  viewChild,
  effect,
  computed,
} from '@angular/core';
import { CommonModule } from '@angular/common';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl';

@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (isOpen()) {
      <div
        class="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
        role="dialog"
        aria-modal="true"
        [attr.aria-labelledby]="titleId()"
      >
        <!-- Backdrop -->
        <div
          class="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity animate-fade-in"
          (click)="onBackdropClick()"
          aria-hidden="true"
        ></div>

        <!-- Dialog Box -->
        <div
          #dialogPanel
          tabindex="-1"
          [class]="modalClasses()"
          (click)="$event.stopPropagation()"
          (keydown)="$event.stopPropagation()"
        >
          <!-- Header -->
          <div class="flex items-center justify-between pb-4 border-b border-[var(--border)]">
            <h3
              [id]="titleId()"
              class="font-serif text-xl font-semibold text-[var(--text-primary)] tracking-tight"
            >
              {{ title() }}
            </h3>
            @if (showCloseButton()) {
              <button
                type="button"
                class="min-h-[44px] min-w-[44px] flex items-center justify-center -mr-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-md hover:bg-[var(--surface-subtle)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                (click)="closeModal()"
                aria-label="Close dialog"
              >
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M6 18L18 6M6 6l12 12"
                  ></path>
                </svg>
              </button>
            }
          </div>

          <!-- Body -->
          <div
            class="py-5 text-sm text-[var(--text-secondary)] leading-relaxed max-h-[70vh] overflow-y-auto"
          >
            <ng-content></ng-content>
          </div>

          <!-- Footer -->
          <div class="flex items-center justify-end gap-3 pt-4 border-t border-[var(--border)]">
            <ng-content select="[modal-footer]"></ng-content>
          </div>
        </div>
      </div>
    }
  `,
})
export class ModalComponent {
  private static nextId = 0;
  readonly uniqueId = `app-modal-title-${ModalComponent.nextId++}`;

  isOpen = input<boolean>(false);
  title = input<string>('Modal Dialog');
  size = input<ModalSize>('md');
  closeOnBackdrop = input<boolean>(true);
  showCloseButton = input<boolean>(true);

  closed = output<void>();

  dialogPanel = viewChild<ElementRef<HTMLElement>>('dialogPanel');
  titleId = computed(() => this.uniqueId);

  modalClasses = computed(() => {
    const base = [
      'relative w-full bg-[var(--surface-card)] border border-[var(--border)] rounded-xl shadow-2xl p-6 sm:p-7 z-10',
      'transform transition-all animate-slide-up focus:outline-none',
    ];

    const sizes = {
      sm: 'max-w-md',
      md: 'max-w-lg',
      lg: 'max-w-2xl',
      xl: 'max-w-4xl',
    };

    return [...base, sizes[this.size()]].join(' ');
  });

  constructor() {
    effect(() => {
      if (this.isOpen()) {
        setTimeout(() => {
          this.dialogPanel()?.nativeElement?.focus();
        }, 50);
      }
    });
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.isOpen()) {
      this.closeModal();
    }
  }

  onBackdropClick(): void {
    if (this.closeOnBackdrop()) {
      this.closeModal();
    }
  }

  closeModal(): void {
    this.closed.emit();
  }
}
