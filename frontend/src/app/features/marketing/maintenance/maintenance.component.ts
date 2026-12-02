import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SeoService } from '../../../core/services/seo.service';

@Component({
  selector: 'app-maintenance',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div
      class="site-container py-8 lg:py-12 flex flex-col items-center justify-center text-center space-y-3.5"
    >
      <div
        class="w-12 h-12 rounded-full bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center text-[var(--primary)] text-xl"
      >
        <svg class="w-6 h-6 stroke-current" fill="none" viewBox="0 0 24 24" stroke-width="1.5">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M11.42 15.17L17.25 21A2.652 2.652 0 0021 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 11-3.586-3.586l6.837-5.63m5.108-.204a4.498 4.498 0 00-6.364-6.364M18.75 3a4.5 4.5 0 00-4.5 4.5c0 .356.042.7.12 1.03"
          />
        </svg>
      </div>

      <h1 class="text-lg font-medium text-[var(--text-primary)]">
        System maintenance is currently in progress.
      </h1>

      <a
        routerLink="/"
        class="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[var(--primary)] text-[var(--primary-contrast)] text-sm font-medium hover:opacity-95 transition-opacity"
      >
        Go home
      </a>
    </div>
  `,
})
export class MaintenanceComponent implements OnInit {
  private readonly seo = inject(SeoService);

  ngOnInit(): void {
    this.seo.setMeta({
      title: 'Maintenance',
      description: 'System maintenance is currently in progress.',
      canonicalPath: '/maintenance',
      robots: 'noindex',
    });
  }
}
