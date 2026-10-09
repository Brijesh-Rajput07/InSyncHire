import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastService, ToastItem } from './toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="fixed top-4 right-4 z-[var(--z-toast)] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none safe-top sm:max-w-md"
      role="region"
      aria-label="Notifications"
    >
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          class="pointer-events-auto flex items-start justify-between gap-3 p-4 rounded-lg border shadow-xl bg-[var(--surface-card)] animate-slide-up transition-all"
          [class]="borderClass(toast.type)"
          (mouseenter)="toastService.pause(toast.id)"
          (mouseleave)="toastService.resume(toast.id)"
          role="status"
          aria-live="polite"
        >
          <!-- Icon indicator -->
          <div class="mt-0.5 flex-shrink-0" [class]="iconClass(toast.type)">
            @switch (toast.type) {
              @case ('success') {
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M5 13l4 4L19 7"
                  ></path>
                </svg>
              }
              @case ('warning') {
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  ></path>
                </svg>
              }
              @case ('danger') {
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  ></path>
                </svg>
              }
              @case ('ai') {
                <span class="ai-glyph text-base">✦</span>
              }
              @default {
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  ></path>
                </svg>
              }
            }
          </div>

          <!-- Content -->
          <div class="flex-1 min-w-0">
            @if (toast.title) {
              <h4 class="text-sm font-semibold text-[var(--text-primary)] mb-0.5">
                {{ toast.title }}
              </h4>
            }
            <p class="text-xs text-[var(--text-secondary)] leading-normal break-words">
              {{ toast.message }}
            </p>

            @if (toast.action) {
              <button
                type="button"
                class="mt-2 text-xs font-semibold text-[var(--primary)] hover:underline focus:outline-none min-h-[36px] flex items-center"
                (click)="onActionClick(toast)"
              >
                {{ toast.action.label }}
              </button>
            }
          </div>

          <!-- Dismiss button -->
          <button
            type="button"
            class="min-h-[44px] min-w-[44px] flex items-center justify-center -mr-2 -mt-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded focus:outline-none"
            (click)="toastService.dismiss(toast.id)"
            aria-label="Dismiss notification"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M6 18L18 6M6 6l12 12"
              ></path>
            </svg>
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);

  borderClass(type: string): string {
    switch (type) {
      case 'success':
        return 'border-l-4 border-l-[var(--success)] border-[var(--border)]';
      case 'warning':
        return 'border-l-4 border-l-[var(--warning)] border-[var(--border)]';
      case 'danger':
        return 'border-l-4 border-l-[var(--danger)] border-[var(--border)]';
      case 'ai':
        return 'border-l-4 border-l-[var(--ai)] border-[var(--border)] shadow-[0_0_12px_var(--ai-glow)]';
      default:
        return 'border-l-4 border-l-[var(--primary)] border-[var(--border)]';
    }
  }

  iconClass(type: string): string {
    switch (type) {
      case 'success':
        return 'text-[var(--success)]';
      case 'warning':
        return 'text-[var(--warning)]';
      case 'danger':
        return 'text-[var(--danger)]';
      case 'ai':
        return 'text-[var(--ai)]';
      default:
        return 'text-[var(--primary)]';
    }
  }

  onActionClick(toast: ToastItem): void {
    if (toast.action) {
      toast.action.onClick();
      this.toastService.dismiss(toast.id);
    }
  }
}
