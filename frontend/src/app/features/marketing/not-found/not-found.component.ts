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
      class="not-found-page max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-32 text-center space-y-6"
    >
      <span
        class="px-3 py-1 rounded-full text-xs font-mono font-bold uppercase bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--danger)]"
      >
        HTTP 404 Error
      </span>

      <h1
        class="text-4xl sm:text-6xl font-serif font-bold text-[var(--text-primary)] tracking-tight"
      >
        Evaluation Route Not Found
      </h1>

      <p class="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed max-w-md mx-auto">
        The requested URL does not correspond to an active evaluation workspace, public
        documentation page, or verified candidate session.
      </p>

      <div class="pt-4 flex flex-wrap items-center justify-center gap-3">
        <a
          routerLink="/"
          class="px-5 py-2.5 rounded-lg text-xs font-semibold bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-95 shadow-sm min-h-[44px] flex items-center justify-center"
        >
          Return to Platform Home &rarr;
        </a>
        <a
          routerLink="/features"
          class="px-5 py-2.5 rounded-lg text-xs font-medium text-[var(--text-primary)] bg-[var(--surface-elevated)] border border-[var(--border)] hover:border-[var(--primary)] min-h-[44px] flex items-center justify-center"
        >
          Explore Technical Features
        </a>
        <a
          routerLink="/security"
          class="px-5 py-2.5 rounded-lg text-xs font-medium text-[var(--text-primary)] bg-[var(--surface-elevated)] border border-[var(--border)] hover:border-[var(--primary)] min-h-[44px] flex items-center justify-center"
        >
          Security Architecture
        </a>
      </div>
    </div>
  `,
})
export class NotFoundComponent implements OnInit {
  private readonly seo = inject(SeoService);

  ngOnInit(): void {
    this.seo.setMeta({
      title: 'Page Not Found (404)',
      description:
        'The requested evaluation route or documentation page does not exist on InSyncHire.',
      canonicalPath: '/404',
    });
  }
}
