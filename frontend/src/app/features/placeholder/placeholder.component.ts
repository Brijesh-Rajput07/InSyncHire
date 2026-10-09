import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-placeholder',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="min-h-[70vh] flex flex-col items-center justify-center text-center px-4 py-16">
      <div
        class="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-medium bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--ai)] mb-6 shadow-sm"
      >
        <span class="ai-glyph">✦</span> InSyncHire Platform
      </div>

      <h1
        class="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-[var(--text-primary)] max-w-3xl"
      >
        AI-Assisted Collaborative Technical Hiring
      </h1>

      <p class="mt-4 text-base sm:text-lg text-[var(--text-secondary)] max-w-2xl leading-relaxed">
        Multi-tenant enterprise hiring platform with live collaborative coding, dimensional evidence
        rubrics, and human-in-the-loop consensus.
      </p>

      <div class="mt-8 flex flex-wrap items-center justify-center gap-4">
        <div
          class="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-[var(--surface-card)] border border-[var(--border)] text-[var(--text-secondary)] shadow-sm min-h-[44px]"
        >
          <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          Platform Foundation Active • InSyncHire Core
        </div>
      </div>
    </div>
  `,
})
export class PlaceholderComponent {}
