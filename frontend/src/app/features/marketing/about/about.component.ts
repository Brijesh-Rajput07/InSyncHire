import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SeoService } from '../../../core/services/seo.service';

interface TeamMemberPlaceholder {
  role: string;
  name: string;
  bio: string;
  focus: string;
}

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="about-page max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-16">
      <!-- Page Header -->
      <div class="text-center max-w-3xl mx-auto space-y-4">
        <span
          class="px-2.5 py-0.5 rounded text-xs font-mono font-semibold uppercase bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--primary)]"
        >
          Mission &amp; Philosophy
        </span>
        <h1
          class="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-[var(--text-primary)] tracking-tight"
        >
          Verified Evidence Over Gut Feeling
        </h1>
        <p class="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
          InSyncHire was created by systems engineers who grew tired of arbitrary, uncalibrated
          technical recruitment. We believe high-stakes hiring should be as rigorous and defensible
          as production systems.
        </p>
      </div>

      <!-- SECTION 1: CORE PRINCIPLES (4 PILLARS) -->
      <section class="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div
          class="p-6 sm:p-8 rounded-2xl bg-[var(--surface-card)] border border-[var(--border)] shadow-sm space-y-3"
        >
          <span class="text-xs font-mono font-bold text-[var(--primary)] uppercase tracking-wider">
            Principle 01
          </span>
          <h2 class="text-xl font-serif font-bold text-[var(--text-primary)]">
            Humans Decide, AI Assists
          </h2>
          <p class="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
            Machine intelligence is uniquely qualified to parse algorithmic complexity, execute unit
            tests, and cross-reference rubrics in real-time. But machine intelligence must never
            have the authority to hire or reject a human engineer. Humans remain accountable for
            every decision.
          </p>
        </div>

        <div
          class="p-6 sm:p-8 rounded-2xl bg-[var(--surface-card)] border border-[var(--border)] shadow-sm space-y-3"
        >
          <span class="text-xs font-mono font-bold text-[var(--primary)] uppercase tracking-wider">
            Principle 02
          </span>
          <h2 class="text-xl font-serif font-bold text-[var(--text-primary)]">
            Evidence Citations Over Subjective Vibes
          </h2>
          <p class="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
            Every score, rating, and recommendation must cite verified timestamped actions from the
            interview session: git commit diffs, benchmark execution metrics, or design trade-off
            defenses. If an assertion cannot be cited, it cannot influence the scorecard.
          </p>
        </div>

        <div
          class="p-6 sm:p-8 rounded-2xl bg-[var(--surface-card)] border border-[var(--border)] shadow-sm space-y-3"
        >
          <span class="text-xs font-mono font-bold text-[var(--primary)] uppercase tracking-wider">
            Principle 03
          </span>
          <h2 class="text-xl font-serif font-bold text-[var(--text-primary)]">
            Fair Evaluation by Architectural Design
          </h2>
          <p class="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
            True fairness cannot rely on goodwill alone; it must be enforced by code. Our automated
            blind review engine quarantines candidate identities, pronouns, and educational pedigree
            during evaluation to ensure talent is judged solely on engineering merit.
          </p>
        </div>

        <div
          class="p-6 sm:p-8 rounded-2xl bg-[var(--surface-card)] border border-[var(--border)] shadow-sm space-y-3"
        >
          <span class="text-xs font-mono font-bold text-[var(--primary)] uppercase tracking-wider">
            Principle 04
          </span>
          <h2 class="text-xl font-serif font-bold text-[var(--text-primary)]">
            Strict Tenant Isolation
          </h2>
          <p class="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
            Candidate pools and internal evaluation records are proprietary corporate IP. We enforce
            PostgreSQL Row-Level Security at the database kernel, ensuring strict isolation and zero
            data contamination between competing organizations.
          </p>
        </div>
      </section>

      <!-- SECTION 2: TEAM GRID (CLEARLY MARKED PLACEHOLDERS) -->
      <section class="space-y-6">
        <div class="flex items-center justify-between border-b border-[var(--border)] pb-4">
          <div>
            <span class="text-xs font-mono font-bold uppercase text-[var(--text-muted)]">
              Leadership &amp; Engineering
            </span>
            <h2 class="text-2xl font-serif font-bold text-[var(--text-primary)]">
              Core Engineering Team
            </h2>
          </div>
          <span
            class="px-2 py-0.5 rounded text-[10px] font-mono bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--text-muted)]"
          >
            Placeholders Labeled
          </span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          @for (member of team; track member.role) {
            <div
              class="p-6 rounded-xl bg-[var(--surface-card)] border border-[var(--border)] space-y-4 shadow-sm"
            >
              <div
                class="w-12 h-12 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center font-mono font-bold text-sm text-[var(--primary)]"
              >
                {{ member.role.slice(0, 2).toUpperCase() }}
              </div>
              <div class="space-y-1">
                <div class="flex items-center justify-between">
                  <h3 class="font-bold text-sm text-[var(--text-primary)]">{{ member.name }}</h3>
                  <span class="text-[10px] font-mono text-[var(--text-muted)]">[Placeholder]</span>
                </div>
                <div class="text-xs font-mono text-[var(--primary)]">{{ member.role }}</div>
              </div>
              <p class="text-xs text-[var(--text-secondary)] leading-relaxed">
                {{ member.bio }}
              </p>
              <div
                class="pt-2 border-t border-[var(--border)] text-[11px] font-mono text-[var(--text-muted)]"
              >
                Focus: {{ member.focus }}
              </div>
            </div>
          }
        </div>
      </section>

      <!-- SECTION 3: HIRING BANNER -->
      <section
        class="p-8 rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border)] flex flex-col sm:flex-row items-center justify-between gap-6"
      >
        <div class="space-y-1 text-center sm:text-left">
          <h3 class="text-lg font-bold text-[var(--text-primary)]">
            We are building the next generation of hiring infrastructure.
          </h3>
          <p class="text-xs text-[var(--text-secondary)]">
            Interested in distributed systems, AI safety guardrails, and compiler tooling?
          </p>
        </div>
        <a
          routerLink="/jobs"
          class="px-5 py-2.5 rounded-lg text-xs font-semibold bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-95 shadow-sm shrink-0 min-h-[44px] flex items-center justify-center"
        >
          Explore Open Roles (/jobs) &rarr;
        </a>
      </section>
    </div>
  `,
})
export class AboutComponent implements OnInit {
  private readonly seo = inject(SeoService);

  readonly team: TeamMemberPlaceholder[] = [
    {
      role: 'Founder & Systems Architect',
      name: 'Systems Architect [Placeholder]',
      bio: 'Former distributed systems infrastructure engineer focused on isolated sandbox execution and low-latency collaboration.',
      focus: 'Kernel isolation & room collaboration',
    },
    {
      role: 'Head of Evaluation & Rubric Science',
      name: 'Evaluation Lead [Placeholder]',
      bio: 'Psychometrician and former engineering hiring manager specializing in structured rubric calibration and multi-evaluator variance.',
      focus: 'Rubric scoring & evaluation math',
    },
    {
      role: 'Staff Security Engineer',
      name: 'Security Lead [Placeholder]',
      bio: 'Application security researcher focused on database kernel-level isolation, encrypted session binding, and zero-trust authentication.',
      focus: 'PostgreSQL RLS & Encrypted tokens',
    },
    {
      role: 'Principal AI Safety Researcher',
      name: 'Safety Researcher [Placeholder]',
      bio: 'Machine learning safety specialist architecting 5-layer adversarial prompt injection defenses and PII redaction transformers.',
      focus: '5-Layer guardrails & blind review',
    },
  ];

  ngOnInit(): void {
    this.seo.setMeta({
      title: 'About & Principles — Structured Technical Hiring',
      description:
        'Our mission: Verified evidence over gut feeling. Learn how InSyncHire enforces human authority, AI assistance, and fairness rigor.',
      canonicalPath: '/about',
    });
  }
}
