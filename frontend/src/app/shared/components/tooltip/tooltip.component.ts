import { Component, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-tooltip',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="relative inline-flex items-center"
      (mouseenter)="show()"
      (mouseleave)="hide()"
      (focusin)="show()"
      (focusout)="hide()"
    >
      <ng-content></ng-content>

      @if (visible()) {
        <div
          role="tooltip"
          class="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 text-xs font-sans rounded bg-[var(--surface-elevated)] text-[var(--text-primary)] border border-[var(--border)] shadow-lg whitespace-nowrap z-[var(--z-tooltip)] pointer-events-none animate-fade-in"
          [class.left-0]="position() === 'left'"
          [class.left-auto]="position() === 'right'"
          [class.right-0]="position() === 'right'"
          [class.-translate-x-1/2]="position() === 'top'"
        >
          {{ text() }}
          <div
            class="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-[var(--border)]"
          ></div>
        </div>
      }
    </div>
  `,
})
export class TooltipComponent {
  text = input.required<string>();
  position = input<'top' | 'left' | 'right'>('top');

  visible = signal<boolean>(false);

  show(): void {
    this.visible.set(true);
  }

  hide(): void {
    this.visible.set(false);
  }
}
