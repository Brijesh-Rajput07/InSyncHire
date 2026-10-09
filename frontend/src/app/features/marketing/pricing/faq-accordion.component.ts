import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

@Component({
  selector: 'app-faq-accordion',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="space-y-4 max-w-3xl mx-auto">
      @for (item of faqs; track item.id; let idx = $index) {
        <div
          class="rounded-xl border transition-colors overflow-hidden"
          [class.bg-[var(--surface-card)]]="openId() === item.id"
          [class.border-[var(--primary)]]="openId() === item.id"
          [class.bg-[var(--surface-elevated)]]="openId() !== item.id"
          [class.border-[var(--border)]]="openId() !== item.id"
        >
          <button
            type="button"
            class="w-full p-4 sm:p-5 flex items-center justify-between text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] min-h-[48px] cursor-pointer"
            [attr.aria-expanded]="openId() === item.id"
            [attr.aria-controls]="'faq-answer-' + item.id"
            [id]="'faq-btn-' + item.id"
            (click)="toggle(item.id)"
          >
            <span class="font-bold text-sm sm:text-base text-[var(--text-primary)] pr-4">
              {{ item.question }}
            </span>
            <svg
              class="w-5 h-5 text-[var(--text-muted)] shrink-0 transition-transform duration-200"
              [class.rotate-180]="openId() === item.id"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M19 9l-7 7-7-7"
              ></path>
            </svg>
          </button>

          @if (openId() === item.id) {
            <div
              [id]="'faq-answer-' + item.id"
              role="region"
              [attr.aria-labelledby]="'faq-btn-' + item.id"
              class="px-4 sm:px-5 pb-5 pt-1 border-t border-[var(--border-subtle)] text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed animate-fade-in"
            >
              <p class="pt-2">{{ item.answer }}</p>
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class FaqAccordionComponent {
  readonly faqs: FaqItem[] = [
    {
      id: 'rls-isolation',
      question: 'How is candidate interview data protected against cross-tenant exposure?',
      answer:
        'Every single database read and write is enforced through PostgreSQL Row-Level Security (RLS) policies keyed by tenant_id. Cross-tenant leakage is blocked at the database engine level, not merely in application logic.',
    },
    {
      id: 'human-approval',
      question: 'Can the AI Co-Pilot inject questions or make hiring decisions autonomously?',
      answer:
        'No. InSyncHire enforces a strict human-in-the-loop security boundary. All AI suggestions and probes require explicit interviewer approval. All scorecards and final hiring decisions require human sign-off.',
    },
    {
      id: 'advisory-integrity',
      question: 'How do advisory integrity signals work during live coding rounds?',
      answer:
        'Integrity signals (e.g. window focus changes, clipboard events) provide contextual telemetry to the interviewer. They are strictly advisory and never trigger automated disqualification or candidate penalties.',
    },
    {
      id: 'evidence-citations',
      question: 'What constitutes an evidence citation on an InSyncHire scorecard?',
      answer:
        'Every scorecard competency score links directly to immutable candidate code snapshots, execution output, and timestamped actions from the live session, creating defensible hiring decisions.',
    },
    {
      id: 'preview-pricing',
      question: 'How does preview pricing transition to billing when production launches?',
      answer:
        'All preview pricing is non-binding and intended for capacity planning. Early access accounts receive transparent notice and custom migration tiers before billing activation.',
    },
  ];

  readonly openId = signal<string | null>(this.faqs[0].id);

  toggle(id: string): void {
    this.openId.update((curr) => (curr === id ? null : id));
  }
}
