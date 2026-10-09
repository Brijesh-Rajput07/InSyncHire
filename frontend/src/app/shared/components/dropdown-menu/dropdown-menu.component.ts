import { Component, input, output, signal, HostListener, ElementRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface DropdownMenuItem {
  id: string;
  label: string;
  icon?: string;
  danger?: boolean;
  disabled?: boolean;
}

@Component({
  selector: 'app-dropdown-menu',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="relative inline-block text-left">
      <button
        type="button"
        [id]="buttonId()"
        [attr.aria-haspopup]="'true'"
        [attr.aria-expanded]="open()"
        (click)="toggle()"
        class="inline-flex items-center justify-between gap-2 px-3 py-2 text-sm rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] min-h-[44px]"
      >
        <span>{{ label() }}</span>
        <svg
          class="w-4 h-4 text-[var(--text-muted)] transition-transform"
          [class.rotate-180]="open()"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M19 9l-7 7-7-7"
          ></path>
        </svg>
      </button>

      @if (open()) {
        <div
          role="menu"
          [attr.aria-labelledby]="buttonId()"
          class="origin-top-right absolute right-0 mt-2 w-56 rounded-lg bg-[var(--surface-card)] border border-[var(--border)] shadow-xl z-[var(--z-dropdown)] py-1 focus:outline-none animate-slide-up"
        >
          @for (item of items(); track item.id) {
            <button
              type="button"
              role="menuitem"
              [disabled]="item.disabled"
              (click)="onSelect(item.id)"
              class="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-left transition-colors min-h-[44px] hover:bg-[var(--surface-subtle)] focus:bg-[var(--surface-subtle)] focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
              [class.text-[var(--danger)]]="item.danger"
              [class.text-[var(--text-primary)]]="!item.danger"
            >
              @if (item.icon) {
                <span>{{ item.icon }}</span>
              }
              <span>{{ item.label }}</span>
            </button>
          }
        </div>
      }
    </div>
  `,
})
export class DropdownMenuComponent {
  private readonly elementRef = inject(ElementRef);

  label = input<string>('Options');
  items = input.required<DropdownMenuItem[]>();

  itemSelected = output<string>();

  open = signal<boolean>(false);
  readonly buttonId = signal<string>('dropdown-' + Math.random().toString(36).substring(2, 9));

  toggle(): void {
    this.open.update((v) => !v);
  }

  onSelect(id: string): void {
    this.open.set(false);
    this.itemSelected.emit(id);
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: MouseEvent): void {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.open.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.open.set(false);
  }
}
