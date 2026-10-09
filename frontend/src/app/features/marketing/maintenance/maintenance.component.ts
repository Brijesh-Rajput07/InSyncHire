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
      class="maintenance-page max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 text-center space-y-8"
    >
      <!-- Status Badge -->
      <div
        class="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-bold bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--success)] shadow-sm"
      >
        <span class="w-2 h-2 rounded-full bg-[var(--success)] animate-pulse"></span>
        <span>Systems Fully Operational &bull; Status Dashboard</span>
      </div>

      <!-- Heading -->
      <div class="space-y-3">
        <h1
          class="text-3xl sm:text-5xl font-serif font-bold text-[var(--text-primary)] tracking-tight"
        >
          System Infrastructure &amp; Operational Status
        </h1>
        <p class="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed max-w-xl mx-auto">
          Real-time health telemetry across all multi-tenant interview clusters, LLM gateway tiers,
          and PostgreSQL RLS partitions.
        </p>
      </div>

      <!-- Services Health Matrix -->
      <div
        class="p-6 rounded-2xl bg-[var(--surface-card)] border border-[var(--border)] shadow-md text-xs space-y-4 text-left"
      >
        <div class="flex items-center justify-between border-b border-[var(--border)] pb-3">
          <span class="font-mono font-bold uppercase text-[var(--text-muted)]">Subsystem</span>
          <span class="font-mono font-bold uppercase text-[var(--text-muted)]"
            >Operational State</span
          >
        </div>

        <div class="space-y-3">
          <div
            class="flex items-center justify-between p-3 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)]"
          >
            <div>
              <strong class="text-[var(--text-primary)] block">Live Interview Code Runner</strong>
              <span class="text-[11px] text-[var(--text-muted)]"
                >Sandboxed compiler cluster (TypeScript, Python, Go)</span
              >
            </div>
            <span class="text-xs font-mono font-bold text-[var(--success)]"
              >Operational (18ms)</span
            >
          </div>

          <div
            class="flex items-center justify-between p-3 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)]"
          >
            <div>
              <strong class="text-[var(--text-primary)] block"
                >Central LLM Gateway (insynchire_llm)</strong
              >
              <span class="text-[11px] text-[var(--text-muted)]"
                >Multi-key tier failover &amp; 5-layer guardrail pipeline</span
              >
            </div>
            <span class="text-xs font-mono font-bold text-[var(--success)]">Operational</span>
          </div>

          <div
            class="flex items-center justify-between p-3 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)]"
          >
            <div>
              <strong class="text-[var(--text-primary)] block">PostgreSQL RLS Partitions</strong>
              <span class="text-[11px] text-[var(--text-muted)]"
                >Per-tenant isolated schema gateway</span
              >
            </div>
            <span class="text-xs font-mono font-bold text-[var(--success)]">Operational</span>
          </div>

          <div
            class="flex items-center justify-between p-3 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)]"
          >
            <div>
              <strong class="text-[var(--text-primary)] block"
                >Session Fingerprint Authentication</strong
              >
              <span class="text-[11px] text-[var(--text-muted)]"
                >SameSite=Strict httpOnly cookie validator</span
              >
            </div>
            <span class="text-xs font-mono font-bold text-[var(--success)]">Operational</span>
          </div>
        </div>
      </div>

      <!-- Quick Links -->
      <div class="pt-4 flex items-center justify-center gap-4">
        <a
          routerLink="/"
          class="px-5 py-2.5 rounded-lg text-xs font-semibold bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-95 shadow-sm min-h-[44px] flex items-center justify-center"
        >
          Return to Platform Home &rarr;
        </a>
        <a
          routerLink="/contact"
          class="px-5 py-2.5 rounded-lg text-xs font-medium text-[var(--text-primary)] bg-[var(--surface-elevated)] border border-[var(--border)] hover:border-[var(--primary)] min-h-[44px] flex items-center justify-center"
        >
          Report Incident
        </a>
      </div>
    </div>
  `,
})
export class MaintenanceComponent implements OnInit {
  private readonly seo = inject(SeoService);

  ngOnInit(): void {
    this.seo.setMeta({
      title: 'System Health & Infrastructure Status',
      description:
        'Live operational telemetry and maintenance status for InSyncHire multi-tenant clusters and LLM gateways.',
      canonicalPath: '/maintenance',
    });
  }
}
