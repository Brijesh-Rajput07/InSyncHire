import { Component, input, output, signal, computed, forwardRef, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR, FormsModule } from '@angular/forms';

export type InputType = 'text' | 'email' | 'password' | 'number' | 'search' | 'textarea';

@Component({
  selector: 'app-input',
  standalone: true,
  imports: [CommonModule, FormsModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => InputComponent),
      multi: true,
    },
  ],
  template: `
    <div class="w-full flex flex-col gap-1.5 font-sans" [class.opacity-60]="disabled()">
      <!-- Label -->
      @if (label()) {
        <label
          [for]="inputId()"
          class="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
        >
          {{ label() }}
          @if (required()) {
            <span class="text-[var(--danger)]" aria-hidden="true">*</span>
          }
        </label>
      }

      <!-- Skeleton Loading State -->
      @if (loading()) {
        <div class="h-11 w-full rounded-md animate-shimmer"></div>
      } @else {
        <!-- Input Container -->
        <div class="relative flex items-center">
          @if (isTextarea()) {
            <textarea
              [id]="inputId()"
              [rows]="rows()"
              [placeholder]="placeholder()"
              [disabled]="disabled()"
              [required]="required()"
              [value]="value()"
              (input)="onInputChange($event)"
              (blur)="onBlur()"
              [class]="inputClasses()"
              [attr.aria-invalid]="!!error()"
              [attr.aria-describedby]="describedBy()"
            ></textarea>
          } @else {
            <input
              [id]="inputId()"
              [type]="effectiveType()"
              [placeholder]="placeholder()"
              [disabled]="disabled()"
              [required]="required()"
              [value]="value()"
              (input)="onInputChange($event)"
              (blur)="onBlur()"
              [class]="inputClasses()"
              [attr.aria-invalid]="!!error()"
              [attr.aria-describedby]="describedBy()"
            />
          }

          <!-- Password Visibility Toggle Button -->
          @if (type() === 'password' && !disabled()) {
            <button
              type="button"
              class="absolute right-3 p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded"
              (click)="togglePasswordVisibility()"
              [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'"
            >
              @if (showPassword()) {
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18"
                  ></path>
                </svg>
              } @else {
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                  ></path>
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                  ></path>
                </svg>
              }
            </button>
          }
        </div>
      }

      <!-- Helper / Error Text -->
      @if (error()) {
        <p
          [id]="errorId()"
          class="text-xs text-[var(--danger)] flex items-center gap-1 font-medium"
          role="alert"
        >
          <svg class="w-3.5 h-3.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path
              fill-rule="evenodd"
              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
              clip-rule="evenodd"
            ></path>
          </svg>
          <span>{{ error() }}</span>
        </p>
      } @else if (hint()) {
        <p [id]="hintId()" class="text-xs text-[var(--text-muted)]">
          {{ hint() }}
        </p>
      }
    </div>
  `,
})
export class InputComponent implements ControlValueAccessor {
  private static nextId = 0;
  readonly uniqueId = `app-input-${InputComponent.nextId++}`;

  id = input<string>('');
  label = input<string>('');
  type = input<InputType>('text');
  placeholder = input<string>('');
  error = input<string>('');
  hint = input<string>('');
  required = input<boolean>(false);
  disabled = input<boolean>(false);
  loading = input<boolean>(false);
  rows = input<number>(3);
  // eslint-disable-next-line @angular-eslint/no-input-rename
  valueInput = input<string>('', { alias: 'value' });

  valueChange = output<string>();

  value = signal<string>('');
  showPassword = signal<boolean>(false);

  constructor() {
    effect(() => {
      const v = this.valueInput();
      if (v !== undefined && v !== '') {
        this.value.set(v);
      }
    });
  }

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  inputId = computed(() => this.id() || this.uniqueId);
  errorId = computed(() => `${this.inputId()}-error`);
  hintId = computed(() => `${this.inputId()}-hint`);
  isTextarea = computed(() => this.type() === 'textarea');

  describedBy = computed(() => {
    if (this.error()) return this.errorId();
    if (this.hint()) return this.hintId();
    return null;
  });

  effectiveType = computed(() => {
    if (this.type() === 'password') {
      return this.showPassword() ? 'text' : 'password';
    }
    return this.type();
  });

  inputClasses = computed(() => {
    const base = [
      'w-full bg-[var(--surface-card)] text-[var(--text-primary)] placeholder-[var(--text-muted)]',
      'border rounded-md px-3.5 py-2.5 text-sm transition-all outline-none',
      'min-h-[44px]',
      'focus:ring-2 focus:ring-offset-1 focus:ring-[var(--focus-ring)]',
    ];

    if (this.type() === 'password') {
      base.push('pr-10');
    }

    if (this.error()) {
      base.push('border-[var(--danger)] focus:ring-[var(--danger)]');
    } else {
      base.push('border-[var(--border)] focus:border-[var(--focus-ring)]');
    }

    return base.join(' ');
  });

  togglePasswordVisibility(): void {
    this.showPassword.update((v) => !v);
  }

  onInputChange(event: Event): void {
    const target = event.target as HTMLInputElement | HTMLTextAreaElement;
    const val = target.value;
    this.value.set(val);
    this.onChange(val);
    this.valueChange.emit(val);
  }

  onBlur(): void {
    this.onTouched();
  }

  writeValue(val: string): void {
    this.value.set(val ?? '');
  }

  registerOnChange(fn: (val: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(_isDisabled: boolean): void {
    // Handled via disabled input binding
  }
}
