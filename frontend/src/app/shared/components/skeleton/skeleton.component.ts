import { Component, input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

export type SkeletonVariant = 'shimmer' | 'pulse';
export type SkeletonShape = 'rect' | 'circle' | 'text';

@Component({
  selector: 'app-skeleton',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      [class]="classes()"
      [style.width]="width()"
      [style.height]="height()"
      aria-hidden="true"
    ></div>
  `,
  styles: [
    `
      :host {
        display: inline-block;
        width: 100%;
      }
    `,
  ],
})
export class SkeletonComponent {
  variant = input<SkeletonVariant>('shimmer');
  shape = input<SkeletonShape>('rect');
  width = input<string>('100%');
  height = input<string>('1rem');
  rounded = input<string>('rounded-md');

  classes = computed(() => {
    const base = ['block select-none overflow-hidden'];

    // Animation variant
    if (this.variant() === 'shimmer') {
      base.push('animate-shimmer');
    } else {
      base.push('bg-[var(--surface-subtle)] animate-pulse');
    }

    // Shape
    if (this.shape() === 'circle') {
      base.push('rounded-full aspect-square');
    } else if (this.shape() === 'text') {
      base.push('rounded my-1');
    } else {
      base.push(this.rounded());
    }

    return base.join(' ');
  });
}
