import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface TabItem {
  id: string;
  label: string;
  icon?: string;
  badge?: string;
}

@Component({
  selector: 'app-tabs',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="border-b border-[var(--border)] w-full">
      <nav
        class="flex space-x-2 -mb-px overflow-x-auto scrollbar-none"
        role="tablist"
        aria-label="Tabs"
      >
        @for (tab of tabs(); track tab.id) {
          <button
            type="button"
            role="tab"
            [id]="'tab-' + tab.id"
            [attr.aria-selected]="activeTab() === tab.id"
            [tabindex]="activeTab() === tab.id ? 0 : -1"
            (click)="selectTab(tab.id)"
            (keydown)="onKeydown($event, tab.id)"
            class="group inline-flex items-center gap-2 py-3 px-4 border-b-2 font-medium text-sm whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] min-h-[44px]"
            [class.border-[var(--primary)]]="activeTab() === tab.id"
            [class.text-[var(--primary)]]="activeTab() === tab.id"
            [class.border-transparent]="activeTab() !== tab.id"
            [class.text-[var(--text-secondary)]]="activeTab() !== tab.id"
            [class.hover:text-[var(--text-primary)]]="activeTab() !== tab.id"
            [class.hover:border-[var(--border)]]="activeTab() !== tab.id"
          >
            @if (tab.icon) {
              <span class="text-base">{{ tab.icon }}</span>
            }
            <span>{{ tab.label }}</span>
            @if (tab.badge) {
              <span
                class="ml-1.5 py-0.5 px-2 rounded-full text-xs font-mono font-medium"
                [class.bg-[var(--primary)]]="activeTab() === tab.id"
                [class.text-[var(--primary-contrast)]]="activeTab() === tab.id"
                [class.bg-[var(--surface-subtle)]]="activeTab() !== tab.id"
                [class.text-[var(--text-muted)]]="activeTab() !== tab.id"
              >
                {{ tab.badge }}
              </span>
            }
          </button>
        }
      </nav>
    </div>
  `,
})
export class TabsComponent {
  tabs = input.required<TabItem[]>();
  activeTab = input.required<string>();

  tabChange = output<string>();

  selectTab(id: string): void {
    if (this.activeTab() !== id) {
      this.tabChange.emit(id);
    }
  }

  onKeydown(event: KeyboardEvent, currentId: string): void {
    const list = this.tabs();
    const idx = list.findIndex((t) => t.id === currentId);
    let nextIdx = -1;

    if (event.key === 'ArrowRight') {
      nextIdx = (idx + 1) % list.length;
    } else if (event.key === 'ArrowLeft') {
      nextIdx = (idx - 1 + list.length) % list.length;
    } else if (event.key === 'Home') {
      nextIdx = 0;
    } else if (event.key === 'End') {
      nextIdx = list.length - 1;
    }

    if (nextIdx !== -1) {
      event.preventDefault();
      const target = list[nextIdx].id;
      this.selectTab(target);
      const btn = document.getElementById('tab-' + target);
      btn?.focus();
    }
  }
}
