import { Component, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

@Component({
  selector: 'app-select',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="flex flex-col gap-1.5 w-full">
      @if (label()) {
        <label
          [for]="selectId()"
          class="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
        >
          {{ label() }}
        </label>
      }

      <div class="relative">
        <select
          [id]="selectId()"
          [value]="value()"
          [disabled]="disabled()"
          [attr.aria-label]="label() || 'Select option'"
          (change)="onChange($event)"
          class="w-full appearance-none px-3.5 py-2.5 pr-10 text-sm rounded-lg bg-[var(--surface-elevated)] text-[var(--text-primary)] border transition-all focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px] cursor-pointer"
          [class.border-[var(--danger)]]="error()"
          [class.border-[var(--border)]]="!error()"
          [attr.aria-invalid]="!!error()"
          [attr.aria-describedby]="error() ? errorId() : hint() ? hintId() : null"
        >
          @for (opt of options(); track opt.value) {
            <option
              [value]="opt.value"
              [disabled]="opt.disabled"
              class="bg-[var(--surface-card)] text-[var(--text-primary)]"
            >
              {{ opt.label }}
            </option>
          }
        </select>

        <div
          class="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-[var(--text-muted)]"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M19 9l-7 7-7-7"
            ></path>
          </svg>
        </div>
      </div>

      @if (error()) {
        <span [id]="errorId()" class="text-xs font-medium text-[var(--danger)]" role="alert">
          {{ error() }}
        </span>
      } @else if (hint()) {
        <span [id]="hintId()" class="text-xs text-[var(--text-muted)]">
          {{ hint() }}
        </span>
      }
    </div>
  `,
})
export class SelectComponent {
  label = input<string>('');
  value = input<string>('');
  options = input<SelectOption[]>([]);
  disabled = input<boolean>(false);
  error = input<string>('');
  hint = input<string>('');
  id = input<string>('');

  valueChange = output<string>();

  private readonly uniqueId = 'select-' + Math.random().toString(36).substring(2, 9);
  selectId = computed(() => this.id() || this.uniqueId);
  hintId = computed(() => this.selectId() + '-hint');
  errorId = computed(() => this.selectId() + '-err');

  onChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.valueChange.emit(target.value);
  }
}
