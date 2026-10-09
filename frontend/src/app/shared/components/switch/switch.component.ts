import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-switch',
  standalone: true,
  imports: [CommonModule],
  template: `
    <label
      [for]="switchId()"
      class="inline-flex items-center gap-3 select-none cursor-pointer group min-h-[44px] min-w-[44px] py-1.5"
      [class.opacity-50]="disabled()"
      [class.cursor-not-allowed]="disabled()"
    >
      <div class="relative inline-flex items-center">
        <input
          type="checkbox"
          role="switch"
          [id]="switchId()"
          [checked]="checked()"
          [disabled]="disabled()"
          [attr.aria-checked]="checked()"
          (change)="onChange($event)"
          class="peer sr-only"
        />

        <div
          class="w-11 h-6 rounded-full border transition-all duration-200 bg-[var(--surface-elevated)] border-[var(--border)] peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--focus-ring)] peer-focus-visible:ring-offset-2"
          [class.bg-[var(--primary)]]="checked()"
          [class.border-[var(--primary)]]="checked()"
        ></div>

        <div
          class="absolute left-0.5 top-0.5 w-5 h-5 rounded-full bg-white shadow-md transition-all duration-200 transform"
          [class.translate-x-5]="checked()"
          [class.translate-x-0]="!checked()"
        ></div>
      </div>

      @if (label()) {
        <span class="text-sm font-medium text-[var(--text-primary)] group-hover:opacity-90">
          {{ label() }}
        </span>
      }
    </label>
  `,
})
export class SwitchComponent {
  checked = input<boolean>(false);
  disabled = input<boolean>(false);
  label = input<string>('');
  id = input<string>('');

  checkedChange = output<boolean>();

  get switchId(): () => string {
    return () => this.id() || 'switch-' + Math.random().toString(36).substring(2, 9);
  }

  onChange(event: Event): void {
    if (!this.disabled()) {
      const target = event.target as HTMLInputElement;
      this.checkedChange.emit(target.checked);
    }
  }
}
