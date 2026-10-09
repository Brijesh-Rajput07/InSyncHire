import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SeoService } from '../../../core/services/seo.service';

@Component({
  selector: 'app-security',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="security-page max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-16">
      <!-- Page Header -->
      <div class="text-center max-w-3xl mx-auto space-y-4">
        <span
          class="px-2.5 py-0.5 rounded text-xs font-mono font-semibold uppercase bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--success)]"
        >
          Zero-Trust Security Whitepaper
        </span>
        <h1
          class="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-[var(--text-primary)] tracking-tight"
        >
          Security, Isolation &amp; System Integrity
        </h1>
        <p class="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
          High-stakes technical hiring demands ironclad data segregation. InSyncHire is engineered
          from the database kernel up with Row-Level Security, encrypted session payloads, and
          strict human verification.
        </p>
      </div>

      <!-- SECTION 1: SVG ARCHITECTURE DIAGRAM (TENANT ISOLATION & RLS) -->
      <section
        class="p-6 sm:p-8 rounded-2xl bg-[var(--surface-card)] border border-[var(--border)] shadow-md space-y-6"
      >
        <div
          class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border)] pb-4"
        >
          <div>
            <h2 class="text-lg sm:text-xl font-serif font-bold text-[var(--text-primary)]">
              Per-Tenant Database Isolation &amp; RLS Architecture
            </h2>
            <p class="text-xs text-[var(--text-muted)] font-mono">
              Database kernel-level segregation via PostgreSQL Row-Level Security policies.
            </p>
          </div>
          <span
            class="px-2.5 py-1 rounded text-xs font-mono font-semibold bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--success)] w-fit"
          >
            RLS ENFORCED
          </span>
        </div>

        <!-- SVG Architecture Diagram (Fully responsive vector) -->
        <div
          class="w-full overflow-x-auto p-4 bg-[#090b10] rounded-xl border border-[#1e293b] focus:outline-none focus:ring-1 focus:ring-[var(--focus-ring)]"
          tabindex="0"
          role="region"
          aria-label="Tenant isolation architecture diagram"
        >
          <svg
            viewBox="0 0 920 360"
            class="w-full min-w-[700px] h-auto font-mono text-xs select-none"
            fill="none"
          >
            <!-- Background grid lines -->
            <defs>
              <pattern id="arch-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e293b" stroke-width="0.5" />
              </pattern>
            </defs>
            <rect width="920" height="360" fill="url(#arch-grid)" />

            <!-- Box 1: Client Request -->
            <rect
              x="30"
              y="50"
              width="180"
              height="110"
              rx="8"
              fill="#131722"
              stroke="#38bdf8"
              stroke-width="1.5"
            />
            <text
              x="120"
              y="80"
              fill="#f3f4f6"
              text-anchor="middle"
              font-weight="bold"
              font-size="12"
            >
              Tenant Client
            </text>
            <text x="120" y="102" fill="#94a3b8" text-anchor="middle" font-size="10">
              httpOnly Cookie (Strict)
            </text>
            <text x="120" y="120" fill="#94a3b8" text-anchor="middle" font-size="10">
              Session Fingerprint
            </text>
            <text x="120" y="138" fill="#38bdf8" text-anchor="middle" font-size="10">
              Encrypted JWT Payload
            </text>

            <!-- Connector 1 -> 2 -->
            <path d="M 210 105 L 270 105" stroke="#38bdf8" stroke-width="2" stroke-dasharray="4" />
            <polygon points="270,100 280,105 270,110" fill="#38bdf8" />

            <!-- Box 2: Auth Gateway & Token Validator -->
            <rect
              x="280"
              y="50"
              width="200"
              height="110"
              rx="8"
              fill="#131722"
              stroke="#4f9cf9"
              stroke-width="1.5"
            />
            <text
              x="380"
              y="80"
              fill="#f3f4f6"
              text-anchor="middle"
              font-weight="bold"
              font-size="12"
            >
              Security Gateway
            </text>
            <text x="380" y="102" fill="#94a3b8" text-anchor="middle" font-size="10">
              Fingerprint Bound Match
            </text>
            <text x="380" y="120" fill="#94a3b8" text-anchor="middle" font-size="10">
              Domain OTP Verification
            </text>
            <text x="380" y="138" fill="#10b981" text-anchor="middle" font-size="10">
              Tenant Context Injection
            </text>

            <!-- Connector 2 -> 3 -->
            <path d="M 480 105 L 540 105" stroke="#4f9cf9" stroke-width="2" stroke-dasharray="4" />
            <polygon points="540,100 550,105 540,110" fill="#4f9cf9" />

            <!-- Box 3: PostgreSQL RLS Engine -->
            <rect
              x="550"
              y="50"
              width="200"
              height="110"
              rx="8"
              fill="#131722"
              stroke="#10b981"
              stroke-width="1.5"
            />
            <text
              x="650"
              y="80"
              fill="#f3f4f6"
              text-anchor="middle"
              font-weight="bold"
              font-size="12"
            >
              PostgreSQL RLS Engine
            </text>
            <text x="650" y="102" fill="#94a3b8" text-anchor="middle" font-size="10">
              SET app.current_tenant_id
            </text>
            <text x="650" y="120" fill="#10b981" text-anchor="middle" font-size="10">
              Kernel-Level Filter Policy
            </text>
            <text x="650" y="138" fill="#94a3b8" text-anchor="middle" font-size="10">
              Zero Shared Queries
            </text>

            <!-- Connector 3 -> 4A (Tenant A) -->
            <path d="M 750 85 L 800 65" stroke="#10b981" stroke-width="1.5" />
            <rect x="800" y="45" width="90" height="40" rx="6" fill="#1e293b" stroke="#10b981" />
            <text x="845" y="68" fill="#e2e8f0" text-anchor="middle" font-size="10">
              Tenant DB 01
            </text>

            <!-- Connector 3 -> 4B (Tenant B) -->
            <path d="M 750 125 L 800 145" stroke="#10b981" stroke-width="1.5" />
            <rect x="800" y="125" width="90" height="40" rx="6" fill="#1e293b" stroke="#10b981" />
            <text x="845" y="148" fill="#e2e8f0" text-anchor="middle" font-size="10">
              Tenant DB 02
            </text>

            <!-- Bottom Subsystem: Central LLM Gateway -->
            <rect
              x="180"
              y="210"
              width="560"
              height="110"
              rx="8"
              fill="#161528"
              stroke="#c084fc"
              stroke-width="1.5"
            />
            <text
              x="460"
              y="240"
              fill="#f3f4f6"
              text-anchor="middle"
              font-weight="bold"
              font-size="12"
            >
              Central LLM Gateway (insynchire_llm)
            </text>
            <text x="460" y="262" fill="#c084fc" text-anchor="middle" font-size="10">
              5-Layer Evaluation Pipeline &bull; PII Auto-Redaction &bull; Prompt Injection
              Sanitizer
            </text>
            <text x="460" y="282" fill="#94a3b8" text-anchor="middle" font-size="10">
              Zero Data Retention (Zero Training on Customer Evaluations) &bull; Process-Wide
              Singleton
            </text>
            <text x="460" y="302" fill="#38bdf8" text-anchor="middle" font-size="10">
              Fail-Safe Fallback: Live Interview Never Crashes (Rule 5.1)
            </text>

            <!-- Vertical Connector from Gateway to LLM -->
            <path
              d="M 380 160 L 380 210"
              stroke="#c084fc"
              stroke-width="1.5"
              stroke-dasharray="3"
            />
          </svg>
        </div>
      </section>

      <!-- SECTION 2: AUTHENTICATION & SESSION MODEL -->
      <section class="space-y-6">
        <div>
          <span class="text-xs font-mono font-bold uppercase text-[var(--primary)]">
            Authentication Architecture
          </span>
          <h2 class="text-2xl font-serif font-bold text-[var(--text-primary)]">
            Secure Authentication &amp; Session Binding
          </h2>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div
            class="p-5 rounded-xl bg-[var(--surface-card)] border border-[var(--border)] space-y-2"
          >
            <span class="font-bold text-sm text-[var(--text-primary)] block">httpOnly Cookies</span>
            <p class="text-xs text-[var(--text-secondary)] leading-relaxed">
              Tokens stored exclusively in SameSite=Strict httpOnly cookies, preventing XSS token
              harvesting.
            </p>
          </div>

          <div
            class="p-5 rounded-xl bg-[var(--surface-card)] border border-[var(--border)] space-y-2"
          >
            <span class="font-bold text-sm text-[var(--text-primary)] block"
              >Session Fingerprints</span
            >
            <p class="text-xs text-[var(--text-secondary)] leading-relaxed">
              Sessions securely bound to client TLS parameters and browser device fingerprints.
            </p>
          </div>

          <div
            class="p-5 rounded-xl bg-[var(--surface-card)] border border-[var(--border)] space-y-2"
          >
            <span class="font-bold text-sm text-[var(--text-primary)] block"
              >Corporate Domain OTP</span
            >
            <p class="text-xs text-[var(--text-secondary)] leading-relaxed">
              Mandatory work email validation with time-based one-time password verification on
              onboarding.
            </p>
          </div>

          <div
            class="p-5 rounded-xl bg-[var(--surface-card)] border border-[var(--border)] space-y-2"
          >
            <span class="font-bold text-sm text-[var(--text-primary)] block"
              >Encrypted Payloads</span
            >
            <p class="text-xs text-[var(--text-secondary)] leading-relaxed">
              Payloads signed and encrypted at rest with per-tenant rotating keys managed in tenant
              vaults.
            </p>
          </div>
        </div>
      </section>

      <!-- SECTION 3: 5-LAYER AI GUARDRAILS SUMMARY -->
      <section
        class="p-6 sm:p-8 rounded-2xl bg-[var(--surface-card)] border border-[var(--border)] space-y-6"
      >
        <div>
          <span class="text-xs font-mono font-bold uppercase text-[var(--ai)]">
            AI Safety Standards
          </span>
          <h2 class="text-2xl font-serif font-bold text-[var(--text-primary)]">
            5-Layer Real-Time Fairness &amp; Safety Guardrails
          </h2>
          <p class="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed mt-1">
            Every prompt, code snippet, and evaluation synthesis traverses an immutable verification
            funnel.
          </p>
        </div>

        <div class="space-y-3 text-xs">
          <div
            class="p-3.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] flex items-start gap-3"
          >
            <span class="font-mono font-bold text-[var(--primary)] text-sm shrink-0">L1</span>
            <div>
              <strong class="text-[var(--text-primary)] block">Structural Input Sanitizer</strong>
              Strips invisible zero-width unicode characters, script wrappers, and illegal control
              bytes before model parsing.
            </div>
          </div>

          <div
            class="p-3.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] flex items-start gap-3"
          >
            <span class="font-mono font-bold text-[var(--primary)] text-sm shrink-0">L2</span>
            <div>
              <strong class="text-[var(--text-primary)] block">Prompt Injection Classifier</strong>
              Detects adversarial instruction overrides, role-reversal attempts, and system prompt
              exfiltration patterns.
            </div>
          </div>

          <div
            class="p-3.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] flex items-start gap-3"
          >
            <span class="font-mono font-bold text-[var(--ai)] text-sm shrink-0">L3</span>
            <div>
              <strong class="text-[var(--text-primary)] block"
                >PII &amp; Protected Attribute Redactor</strong
              >
              Identifies candidate demographic mentions, personal emails, phone numbers, and
              institutes, replacing them with immutable redaction markers.
            </div>
          </div>

          <div
            class="p-3.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] flex items-start gap-3"
          >
            <span class="font-mono font-bold text-[var(--success)] text-sm shrink-0">L4</span>
            <div>
              <strong class="text-[var(--text-primary)] block"
                >Factual Rubric Alignment Gate</strong
              >
              Validates that candidate assessment claims correlate directly with verifiable code
              execution diffs.
            </div>
          </div>

          <div
            class="p-3.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] flex items-start gap-3"
          >
            <span class="font-mono font-bold text-[var(--success)] text-sm shrink-0">L5</span>
            <div>
              <strong class="text-[var(--text-primary)] block"
                >Output Policy &amp; Human Approval Gate</strong
              >
              Enforces mandatory human reviewer sign-off before any AI suggestion or synthesized
              scorecard is finalized.
            </div>
          </div>
        </div>
      </section>

      <!-- SECTION 4: HONEST ROADMAP LIST -->
      <section
        class="p-6 sm:p-8 rounded-2xl bg-[var(--surface-card)] border border-[var(--border)] space-y-6"
      >
        <div class="flex items-center justify-between border-b border-[var(--border)] pb-4">
          <div>
            <h2 class="text-xl font-serif font-bold text-[var(--text-primary)]">
              Compliance &amp; Feature Roadmap (Honest Status)
            </h2>
            <p class="text-xs text-[var(--text-muted)]">
              In accordance with our honesty charter, features not yet fully deployed in production
              are explicitly designated as Roadmap.
            </p>
          </div>
          <span
            class="px-2.5 py-0.5 rounded text-[11px] font-mono bg-[var(--surface-elevated)] text-[var(--text-secondary)] border border-[var(--border)]"
          >
            Roadmap 2026
          </span>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div
            class="p-4 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)] space-y-1.5"
          >
            <div class="flex items-center justify-between">
              <strong class="text-[var(--text-primary)] text-sm"
                >SOC 2 Type II Certification</strong
              >
              <span
                class="px-2 py-0.5 rounded font-mono text-[10px] bg-[var(--surface-subtle)] text-[var(--text-secondary)] border border-[var(--border)] font-semibold"
              >
                In Preparation
              </span>
            </div>
            <p class="text-[var(--text-secondary)] leading-relaxed">
              Formal audit readiness underway with external auditing partner. Infrastructure
              currently follows ISO 27001-aligned controls.
            </p>
          </div>

          <div
            class="p-4 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)] space-y-1.5"
          >
            <div class="flex items-center justify-between">
              <strong class="text-[var(--text-primary)] text-sm"
                >Enterprise SAML 2.0 / Okta SSO</strong
              >
              <span
                class="px-2 py-0.5 rounded font-mono text-[10px] bg-[var(--surface-subtle)] text-[var(--text-secondary)] border border-[var(--border)] font-semibold"
              >
                Q3 Roadmap
              </span>
            </div>
            <p class="text-[var(--text-secondary)] leading-relaxed">
              Native SAML 2.0 and OIDC integrations for Okta, Azure AD, and Google Workspace are
              scheduled for Q3 rollout.
            </p>
          </div>

          <div
            class="p-4 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)] space-y-1.5"
          >
            <div class="flex items-center justify-between">
              <strong class="text-[var(--text-primary)] text-sm"
                >True Multi-Cursor CRDT Sync</strong
              >
              <span
                class="px-2 py-0.5 rounded font-mono text-[10px] bg-[var(--surface-subtle)] text-[var(--text-secondary)] border border-[var(--border)] font-semibold"
              >
                Active Engineering
              </span>
            </div>
            <p class="text-[var(--text-secondary)] leading-relaxed">
              Collaborative multi-cursor editor synchronization using Yjs CRDTs is currently in
              internal staging testing.
            </p>
          </div>

          <div
            class="p-4 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)] space-y-1.5"
          >
            <div class="flex items-center justify-between">
              <strong class="text-[var(--text-primary)] text-sm"
                >Automated Billing &amp; Invoicing Portal</strong
              >
              <span
                class="px-2 py-0.5 rounded font-mono text-[10px] bg-[var(--surface-subtle)] text-[var(--text-secondary)] border border-[var(--border)] font-semibold"
              >
                Roadmap
              </span>
            </div>
            <p class="text-[var(--text-secondary)] leading-relaxed">
              Self-serve subscription invoicing and usage-based billing are in design; billing is
              currently handled via direct enterprise agreements.
            </p>
          </div>
        </div>

        <div class="pt-6 text-center">
          <a
            routerLink="/contact"
            class="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--surface-elevated)] hover:bg-[var(--surface-hover)] border border-[var(--border)] text-sm font-medium text-[var(--text-primary)] transition-colors"
          >
            <span>Request Security Architecture Review</span>
            <span aria-hidden="true">&rarr;</span>
          </a>
        </div>
      </section>
    </div>
  `,
})
export class SecurityComponent implements OnInit {
  private readonly seo = inject(SeoService);

  ngOnInit(): void {
    this.seo.setMeta({
      title: 'Security, PostgreSQL RLS & Trust Whitepaper',
      description:
        'Architectural whitepaper on InSyncHire zero-trust security: PostgreSQL Row-Level Security tenant isolation, 5-layer AI guardrails, and compliance roadmap.',
      canonicalPath: '/security',
    });
  }
}
