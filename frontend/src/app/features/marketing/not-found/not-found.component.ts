import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SeoService } from '../../../core/services/seo.service';

@Component({
  selector: 'app-not-found',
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
            d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
          />
        </svg>
      </div>

      <h1 class="text-lg font-medium text-[var(--text-primary)]">This page could not be found.</h1>

      <a
        routerLink="/"
        class="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[var(--primary)] text-[var(--primary-contrast)] text-sm font-medium hover:opacity-95 transition-opacity"
      >
        Go home
      </a>
    </div>
  `,
})
export class NotFoundComponent implements OnInit {
  private readonly seo = inject(SeoService);

  ngOnInit(): void {
    this.seo.setMeta({
      title: 'Page Not Found',
      description: 'This page could not be found.',
      canonicalPath: '/404',
      robots: 'noindex',
    });
  }
}
