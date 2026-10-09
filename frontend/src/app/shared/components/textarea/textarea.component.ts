import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-textarea',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="flex flex-col gap-1.5 w-full">
      @if (label()) {
        <label
          [for]="inputId()"
          class="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
        >
          {{ label() }}
        </label>
      }

      <textarea
        [id]="inputId()"
        [rows]="rows()"
        [value]="value()"
        [placeholder]="placeholder()"
        [disabled]="disabled()"
        [readOnly]="readonly()"
        (input)="onInput($event)"
        (blur)="blurred.emit()"
        class="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[var(--surface-elevated)] text-[var(--text-primary)] border transition-all resize-y placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]"
        [class.border-[var(--danger)]]="error()"
        [class.border-[var(--border)]]="!error()"
        [attr.aria-invalid]="!!error()"
        [attr.aria-describedby]="error() ? inputId() + '-err' : hint() ? inputId() + '-hint' : null"
      ></textarea>

      @if (error()) {
        <span
          [id]="inputId() + '-err'"
          class="text-xs font-medium text-[var(--danger)]"
          role="alert"
        >
          {{ error() }}
        </span>
      } @else if (hint()) {
        <span [id]="inputId() + '-hint'" class="text-xs text-[var(--text-muted)]">
          {{ hint() }}
        </span>
      }
    </div>
  `,
})
export class TextareaComponent {
  label = input<string>('');
  placeholder = input<string>('');
  value = input<string>('');
  rows = input<number>(4);
  disabled = input<boolean>(false);
  readonly = input<boolean>(false);
  error = input<string>('');
  hint = input<string>('');
  id = input<string>('');

  valueChange = output<string>();
  blurred = output<void>();

  get inputId(): () => string {
    return () => this.id() || 'textarea-' + Math.random().toString(36).substring(2, 9);
  }

  onInput(event: Event): void {
    const target = event.target as HTMLTextAreaElement;
    this.valueChange.emit(target.value);
  }
}
