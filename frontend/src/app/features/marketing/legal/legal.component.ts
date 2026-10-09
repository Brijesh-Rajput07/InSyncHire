import { Component, inject, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SeoService } from '../../../core/services/seo.service';

type LegalDocType = 'privacy' | 'terms' | 'cookie-policy';

interface LegalDocConfig {
  type: LegalDocType;
  title: string;
  subtitle: string;
  sections: { id: string; title: string; content: string[] }[];
}

@Component({
  selector: 'app-legal',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="legal-page max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-10">
      <!-- Legal Notice Warning Alert -->
      <div
        class="p-4 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-between gap-4 text-xs text-[var(--text-primary)]"
      >
        <div class="flex items-center gap-2">
          <span class="text-[var(--warning)] font-bold">⚠️</span>
          <strong>Notice: Draft, pending formal legal counsel review.</strong>
        </div>
        <span class="font-mono text-[11px] text-[var(--text-muted)]"
          >Effective Date: October 2026</span
        >
      </div>

      <!-- Header -->
      <div class="space-y-3">
        <span
          class="px-2.5 py-0.5 rounded text-xs font-mono font-semibold uppercase bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--primary)]"
        >
          Legal &amp; Compliance Policy
        </span>
        <h1
          class="text-3xl sm:text-4xl font-serif font-bold text-[var(--text-primary)] tracking-tight"
        >
          {{ currentDoc().title }}
        </h1>
        <p class="text-xs sm:text-sm text-[var(--text-secondary)]">
          {{ currentDoc().subtitle }}
        </p>
      </div>

      <!-- Main Layout: Sidebar TOC (Left) + Document Content (Right) -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <!-- Sidebar Table of Contents (4 cols) -->
        <aside
          class="lg:col-span-4 p-5 rounded-xl bg-[var(--surface-card)] border border-[var(--border)] space-y-3 sticky top-20 text-xs"
        >
          <span
            class="font-mono font-bold uppercase text-[var(--text-muted)] block border-b border-[var(--border)] pb-2"
          >
            Table of Contents
          </span>
          <nav class="space-y-1.5" aria-label="Legal document sections">
            @for (sec of currentDoc().sections; track sec.id) {
              <a
                [href]="'#' + sec.id"
                class="block py-1.5 px-2 rounded hover:bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              >
                {{ sec.title }}
              </a>
            }
          </nav>

          <div
            class="pt-4 border-t border-[var(--border)] space-y-1 text-[11px] text-[var(--text-muted)]"
          >
            <div class="flex flex-col gap-1.5 pt-1">
              <a
                routerLink="/privacy"
                class="p-1.5 rounded hover:underline hover:bg-[var(--surface-subtle)] text-[var(--primary)] min-h-[28px] inline-flex items-center"
                >Privacy Policy</a
              >
              <a
                routerLink="/terms"
                class="p-1.5 rounded hover:underline hover:bg-[var(--surface-subtle)] text-[var(--primary)] min-h-[28px] inline-flex items-center"
                >Terms of Service</a
              >
              <a
                routerLink="/cookie-policy"
                class="p-1.5 rounded hover:underline hover:bg-[var(--surface-subtle)] text-[var(--primary)] min-h-[28px] inline-flex items-center"
                >Cookie Policy</a
              >
            </div>
          </div>
        </aside>

        <!-- Right: Legal Document Content (8 cols) -->
        <article
          class="lg:col-span-8 p-6 sm:p-10 rounded-2xl bg-[var(--surface-card)] border border-[var(--border)] shadow-sm space-y-8 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed"
        >
          @for (sec of currentDoc().sections; track sec.id) {
            <section [id]="sec.id" class="space-y-3 pt-2">
              <h2
                class="text-lg font-bold font-serif text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-2"
              >
                {{ sec.title }}
              </h2>
              @for (paragraph of sec.content; track paragraph) {
                <p>{{ paragraph }}</p>
              }
            </section>
          }
        </article>
      </div>
    </div>
  `,
})
export class LegalComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly seo = inject(SeoService);

  private readonly DOCS: Record<LegalDocType, LegalDocConfig> = {
    privacy: {
      type: 'privacy',
      title: 'Candidate & Customer Privacy Policy',
      subtitle:
        'Defines data ingestion, per-tenant PostgreSQL isolation, and strict fairness quarantine policies.',
      sections: [
        {
          id: 'data-collection',
          title: '1. Ingestion of Candidate Technical Data',
          content: [
            'InSyncHire processes technical interview submissions, code editor modifications, unit test telemetry, and interview session audio transcripts strictly on behalf of the deploying enterprise customer (the Data Controller).',
            'Candidate demographic data, pronouns, photos, and institutional affiliations are automatically quarantined through our Blind Review Sanitizer upon intake to eliminate uncalibrated hiring bias.',
          ],
        },
        {
          id: 'model-training',
          title: '2. Prohibition of Public Model Training',
          content: [
            'Under no circumstances are customer interview submissions, source code solutions, or synthesized scorecards used to train, pre-train, or fine-tune public foundation AI models.',
            'All interactions through our Central LLM Gateway utilize enterprise zero-data-retention parameters, ensuring evaluation intellectual property remains strictly confined to the tenant schema partition.',
          ],
        },
        {
          id: 'data-isolation',
          title: '3. Per-Tenant Database Isolation (PostgreSQL RLS)',
          content: [
            'All customer data is quarantined at the database kernel layer using PostgreSQL Row-Level Security (RLS) policies.',
            'Every SQL query executes within authenticated tenant boundaries bound to verified session fingerprints, preventing any accidental cross-organizational data leakage.',
          ],
        },
        {
          id: 'retention-rights',
          title: '4. Candidate Rights & Data Retention',
          content: [
            'Candidates retain the right to request verification of their evaluation dossier citations, correction of factual technical records, and deletion of personal identifiers in accordance with applicable data protection regulations.',
            'Audit trails documenting evaluator decision milestones are retained in immutable archives according to the customer-defined compliance schedule.',
          ],
        },
      ],
    },
    terms: {
      type: 'terms',
      title: 'Platform Terms of Service',
      subtitle:
        'Terms governing the deployment, use, and security of InSyncHire technical evaluation services.',
      sections: [
        {
          id: 'acceptable-use',
          title: '1. Acceptable Use & Human Decision Mandate',
          content: [
            'InSyncHire is strictly an interview-assistance and telemetry platform. Customers agree never to implement automated, unsupervised hiring or rejection decisions based solely on algorithmic outputs.',
            'All final employment determinations must be reviewed, calibrated, and authorized by designated human interviewers and hiring managers.',
          ],
        },
        {
          id: 'tenant-credentials',
          title: '2. Corporate Credentials & Session Security',
          content: [
            'Customers are responsible for safeguarding corporate login credentials. Access to organizational workspaces requires verified corporate domain emails with one-time password (OTP) authentication.',
            'Attempts to bypass PostgreSQL RLS boundaries, inject adversarial prompt payloads into evaluator nodes, or tamper with audit logs constitute immediate breach of service.',
          ],
        },
        {
          id: 'service-availability',
          title: '3. Platform Availability & LLM Fail-Safe Fallback',
          content: [
            'InSyncHire targets a 99.9% uptime SLA for live interview rooms. In the event of external LLM gateway degradation (HTTP 429/503), the platform activates Rule 5.1 guardrails: live code execution and manual evaluation proceed without interruption.',
            'We disclaim liability for delays resulting from customer local network drops or candidate hardware failures during live technical assessments.',
          ],
        },
      ],
    },
    'cookie-policy': {
      type: 'cookie-policy',
      title: 'Essential Cookie & Storage Policy',
      subtitle:
        'Transparent disclosure of technical storage tokens and zero-tracker privacy policy.',
      sections: [
        {
          id: 'essential-only',
          title: '1. Strictly Essential Cookies Only',
          content: [
            'InSyncHire deploys strictly essential technical cookies required for platform operation, security, and interface personalization. These cookies cannot be deactivated.',
            'Key essential tokens include: httpOnly SameSite=Strict session authentication cookies, CSRF protection tokens, verified session fingerprint headers, and interface theme settings.',
          ],
        },
        {
          id: 'zero-trackers',
          title: '2. Complete Absence of Third-Party Trackers',
          content: [
            'We do not employ third-party advertising cookies, behavioral tracking beacons, Meta pixels, or surveillance analytics scripts.',
            'Technical application telemetry is collected via self-hosted, aggregate metrics exclusively to monitor latency and server resource health.',
          ],
        },
        {
          id: 'managing-cookies',
          title: '3. Managing Cookie Preferences',
          content: [
            'You may inspect and adjust your preferences at any time using our Cookie Preferences modal accessible via the footer of every page.',
            'Disabling essential session cookies in your browser settings will prevent secure authentication into organizational workspaces.',
          ],
        },
      ],
    },
  };

  readonly currentDoc = computed<LegalDocConfig>(() => {
    const docKey = (this.route.snapshot.data['doc'] as LegalDocType) || 'privacy';
    return this.DOCS[docKey] || this.DOCS.privacy;
  });

  ngOnInit(): void {
    const doc = this.currentDoc();
    this.seo.setMeta({
      title: `${doc.title} (Draft)`,
      description: doc.subtitle,
      canonicalPath: `/${doc.type}`,
    });
  }
}
