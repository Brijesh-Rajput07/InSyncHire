import { Component, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-radio',
  standalone: true,
  imports: [CommonModule],
  template: `
    <label
      [for]="radioId()"
      class="inline-flex items-center gap-3 select-none cursor-pointer group min-h-[44px] min-w-[44px] py-1.5"
      [class.opacity-50]="disabled()"
      [class.cursor-not-allowed]="disabled()"
    >
      <div class="relative flex items-center justify-center w-5 h-5">
        <input
          type="radio"
          [id]="radioId()"
          [name]="name()"
          [value]="value()"
          [checked]="isChecked()"
          [disabled]="disabled()"
          (change)="onChange()"
          class="peer sr-only"
        />

        <div
          class="w-5 h-5 rounded-full border transition-all flex items-center justify-center bg-[var(--surface-elevated)] peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--focus-ring)] peer-focus-visible:ring-offset-2"
          [class.border-[var(--danger)]]="error()"
          [class.border-[var(--border)]]="!error() && !isChecked()"
          [class.border-[var(--primary)]]="isChecked() && !error()"
        >
          @if (isChecked()) {
            <span class="w-2.5 h-2.5 rounded-full bg-[var(--primary)]"></span>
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
export class RadioComponent {
  name = input<string>('radio-group');
  value = input.required<string>();
  selectedValue = input<string>('');
  disabled = input<boolean>(false);
  error = input<boolean>(false);
  label = input<string>('');
  id = input<string>('');

  valueChange = output<string>();

  isChecked = computed(() => this.value() === this.selectedValue());

  get radioId(): () => string {
    return () => this.id() || 'radio-' + Math.random().toString(36).substring(2, 9);
  }

  onChange(): void {
    if (!this.disabled()) {
      this.valueChange.emit(this.value());
    }
  }
}
