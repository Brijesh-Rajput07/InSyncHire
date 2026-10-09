import { Component, input, output, ElementRef, viewChild, effect } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-checkbox',
  standalone: true,
  imports: [CommonModule],
  template: `
    <label
      [for]="checkboxId()"
      class="inline-flex items-center gap-3 select-none cursor-pointer group min-h-[44px] min-w-[44px] py-1.5"
      [class.opacity-50]="disabled()"
      [class.cursor-not-allowed]="disabled()"
    >
      <div class="relative flex items-center justify-center w-5 h-5">
        <input
          #inputEl
          type="checkbox"
          [id]="checkboxId()"
          [checked]="checked()"
          [disabled]="disabled()"
          (change)="onChange($event)"
          class="peer sr-only"
        />

        <div
          class="w-5 h-5 rounded border transition-all flex items-center justify-center bg-[var(--surface-elevated)] peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--focus-ring)] peer-focus-visible:ring-offset-2"
          [class.border-[var(--danger)]]="error()"
          [class.border-[var(--border)]]="!error() && !checked() && !indeterminate()"
          [class.bg-[var(--primary)]]="checked() || indeterminate()"
          [class.border-[var(--primary)]]="(checked() || indeterminate()) && !error()"
          [class.text-[var(--primary-contrast)]]="checked() || indeterminate()"
        >
          @if (indeterminate()) {
            <svg class="w-3.5 h-3.5 stroke-current stroke-2" viewBox="0 0 24 24" fill="none">
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
          } @else if (checked()) {
            <svg class="w-3.5 h-3.5 stroke-current stroke-[2.5]" viewBox="0 0 24 24" fill="none">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          }
        </div>
      </div>

      @if (label()) {
        <span class="text-sm font-medium text-[var(--text-primary)] group-hover:opacity-90">
          {{ label() }}
        </span>
      }
    </label>
  `,
})
export class CheckboxComponent {
  checked = input<boolean>(false);
  indeterminate = input<boolean>(false);
  disabled = input<boolean>(false);
  error = input<boolean>(false);
  label = input<string>('');
  id = input<string>('');

  checkedChange = output<boolean>();

  inputEl = viewChild<ElementRef<HTMLInputElement>>('inputEl');

  constructor() {
    effect(() => {
      const el = this.inputEl()?.nativeElement;
      if (el) {
        el.indeterminate = this.indeterminate();
      }
    });
  }

  get checkboxId(): () => string {
    return () => this.id() || 'checkbox-' + Math.random().toString(36).substring(2, 9);
  }

  onChange(event: Event): void {
    if (!this.disabled()) {
      const target = event.target as HTMLInputElement;
      this.checkedChange.emit(target.checked);
    }
  }
}
