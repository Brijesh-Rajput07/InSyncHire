import {
  Component,
  inject,
  OnInit,
  signal,
  ViewChildren,
  QueryList,
  ElementRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { SeoService } from '../../../core/services/seo.service';
import { GuardrailsDemoComponent } from './guardrails-demo.component';

interface TabItem {
  id: string;
  name: string;
  title: string;
  bullets: string[];
}

@Component({
  selector: 'app-features',
  standalone: true,
  imports: [CommonModule, GuardrailsDemoComponent],
  host: {
    class: 'flex-1 flex flex-col w-full',
  },
  template: `
    <div class="site-container page-shell space-y-6">
      <!-- SECTION 1: HEADER ROW (no floating CTA button) -->
      <div class="text-left">
        <p
          class="text-[12px] uppercase font-semibold tracking-[0.08em] text-[var(--primary)] mt-0 mb-3"
        >
          Product Capabilities
        </p>
        <h1 class="page-headline text-[var(--text-primary)] m-0">
          Evaluation features you can inspect.
        </h1>
        <p
          class="mt-1.5 text-[15px] sm:text-base text-[var(--text-secondary)] subline-text leading-relaxed m-0"
        >
          Rounds, AI assist, guardrails and review in one place.
        </p>
      </div>

      <!-- SECTION 2: 4-SEGMENT TAB CONTROL (fit-content, 4 equal segments, 4px inner pad, pill >= 2px inside border) -->
      <div
        class="relative inline-grid grid-cols-4 w-fit max-w-full p-1 rounded-xl bg-[var(--surface-card)] border border-[var(--border)] overflow-hidden select-none"
        role="tablist"
        aria-label="Features navigation tabs"
      >
        <div
          class="tab-sliding-indicator absolute rounded-lg bg-[var(--primary)] pointer-events-none"
          [style.transform]="activeTabTransform()"
          aria-hidden="true"
        ></div>

        @for (tab of tabs; track tab.id; let i = $index) {
          <button
            #tabButton
            type="button"
            role="tab"
            [id]="'tab-btn-' + tab.id"
            [attr.aria-selected]="activeTabId() === tab.id"
            [attr.aria-controls]="'tab-panel-' + tab.id"
            [attr.tabindex]="activeTabId() === tab.id ? 0 : -1"
            (keydown)="onTabKeydown($event, i)"
            class="relative z-10 px-1.5 sm:px-4 py-2 rounded-lg text-[13px] font-sans font-medium transition-colors cursor-pointer min-h-[38px] text-center whitespace-nowrap"
            [class.text-[var(--primary-contrast)]]="activeTabId() === tab.id"
            [class.text-[var(--text-secondary)]]="activeTabId() !== tab.id"
            [class.hover:text-[var(--text-primary)]]="activeTabId() !== tab.id"
            (click)="selectTab(tab.id)"
          >
            {{ tab.name }}
          </button>
        }
      </div>

      <!-- SECTION 3: ALL FOUR TAB PANELS IN ONE GRID CELL (1/1) FOR ZERO LAYOUT SHIFT -->
      <div class="features-panels">
        @for (tab of tabs; track tab.id) {
          <div
            [id]="'tab-panel-' + tab.id"
            role="tabpanel"
            [attr.aria-labelledby]="'tab-btn-' + tab.id"
            [attr.aria-hidden]="activeTabId() !== tab.id ? 'true' : null"
            [attr.inert]="activeTabId() !== tab.id ? '' : null"
            [style.visibility]="activeTabId() === tab.id ? 'visible' : 'hidden'"
            class="features-tab-panel site-card p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-[520px_1fr] gap-8 items-stretch min-w-0"
          >
            <!-- Left Side: Preview card 520px wide at >= 1024px; 100% max 520 below; stretches to tallest tab naturally -->
            <div
              class="features-preview-slot w-full max-w-[520px] lg:w-[520px] mx-auto lg:mx-0 flex items-stretch justify-center min-w-0"
            >
              @switch (tab.id) {
                @case ('rounds') {
                  <div
                    class="w-full h-full p-5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)] flex flex-col min-w-0"
                  >
                    <div
                      class="flex items-center justify-between border-b border-[var(--border)] pb-2.5 shrink-0"
                    >
                      <span class="text-[13px] font-medium text-[var(--text-primary)]"
                        >Interview rounds</span
                      >
                      <span
                        class="px-2 py-0.5 rounded text-[12px] font-sans font-medium uppercase tracking-wide bg-[var(--surface-subtle)] border border-[var(--border)] text-[var(--text-muted)]"
                      >
                        Sample
                      </span>
                    </div>

                    <div class="flex-1 flex flex-col justify-center gap-3.5 py-2 min-w-0">
                      <div class="text-[13px] font-medium text-[var(--primary)]">Round 2 of 4</div>

                      <div
                        class="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5 text-center min-w-0"
                      >
                        <div
                          class="min-w-0 min-h-[56px] p-2.5 rounded-lg bg-[var(--surface-card)] border border-[var(--border)] flex flex-col items-center justify-center"
                        >
                          <span class="font-semibold text-[13px] text-[var(--text-primary)] block"
                            >1 Screen</span
                          >
                          <span class="text-[12px] text-[var(--success)] font-medium block mt-1"
                            >&check; Passed</span
                          >
                        </div>
                        <div
                          class="min-w-0 min-h-[56px] p-2.5 rounded-lg bg-[var(--primary)]/10 border border-[var(--primary)] flex flex-col items-center justify-center"
                        >
                          <span class="font-semibold text-[13px] text-[var(--primary)] block"
                            >2 Coding</span
                          >
                          <span class="text-[12px] text-[var(--primary)] font-medium block mt-1"
                            >Active</span
                          >
                        </div>
                        <div
                          class="min-w-0 min-h-[56px] p-2.5 rounded-lg bg-[var(--surface-card)] border border-[var(--border)] text-[var(--text-muted)] flex flex-col items-center justify-center"
                        >
                          <span class="font-semibold text-[13px] block">3 System</span>
                          <span class="text-[12px] block mt-1">Pending</span>
                        </div>
                        <div
                          class="min-w-0 min-h-[56px] p-2.5 rounded-lg bg-[var(--surface-card)] border border-[var(--border)] text-[var(--text-muted)] flex flex-col items-center justify-center"
                        >
                          <span class="font-semibold text-[13px] block">4 Final</span>
                          <span class="text-[12px] block mt-1">Pending</span>
                        </div>
                      </div>
                    </div>
                  </div>
                }

                @case ('ai-assist') {
                  <div
                    class="w-full h-full p-5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)] flex flex-col font-sans min-w-0"
                  >
                    <div
                      class="flex items-center justify-between border-b border-[var(--border)] pb-2.5 shrink-0"
                    >
                      <span
                        class="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--ai)]"
                      >
                        <span aria-hidden="true">&#10022;</span>
                        <span>AI suggestion</span>
                      </span>
                      <span
                        class="px-2 py-0.5 rounded text-[12px] font-sans font-medium uppercase tracking-wide bg-[var(--surface-subtle)] border border-[var(--border)] text-[var(--text-muted)]"
                      >
                        Sample
                      </span>
                    </div>

                    <div class="flex-1 flex flex-col justify-center gap-3.5 py-2 min-w-0">
                      <div
                        class="p-4 rounded-lg bg-[var(--surface-card)] border border-[var(--border)] text-[14px] leading-relaxed text-[var(--text-primary)]"
                      >
                        &ldquo;Ask how the cache handles eviction order.&rdquo;
                      </div>

                      <div>
                        <span
                          class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--surface-card)] border border-[var(--border)] text-[12px] font-medium text-[var(--ai)] whitespace-nowrap"
                        >
                          <span aria-hidden="true">&#10022;</span>
                          <span>Advisory</span>
                        </span>
                      </div>
                    </div>
                  </div>
                }

                @case ('guardrails') {
                  <app-guardrails-demo class="w-full h-full block"></app-guardrails-demo>
                }

                @case ('review') {
                  <div
                    class="w-full h-full p-5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)] flex flex-col min-w-0"
                  >
                    <div
                      class="flex items-center justify-between border-b border-[var(--border)] pb-2.5 shrink-0"
                    >
                      <span class="text-[13px] font-medium text-[var(--text-primary)]"
                        >Scorecard</span
                      >
                      <span
                        class="px-2 py-0.5 rounded text-[12px] font-sans font-medium uppercase tracking-wide bg-[var(--surface-subtle)] border border-[var(--border)] text-[var(--text-muted)]"
                      >
                        Sample
                      </span>
                    </div>

                    <div class="flex-1 flex flex-col justify-center gap-3.5 py-2 min-w-0">
                      <div
                        class="p-3.5 rounded-lg bg-[var(--surface-card)] border border-[var(--border)] space-y-2"
                      >
                        <div class="flex items-center justify-between text-[14px]">
                          <span class="font-semibold text-[var(--text-primary)]"
                            >Problem solving</span
                          >
                          <span class="font-semibold text-[var(--primary)]">4 / 5</span>
                        </div>
                        <p class="text-[14px] text-[var(--text-secondary)] m-0 leading-snug">
                          Handled edge cases and explained trade-offs.
                        </p>
                      </div>

                      <div>
                        <span
                          class="inline-flex items-center px-2.5 py-1 rounded-full bg-[var(--surface-card)] border border-[var(--border)] text-[12px] font-medium text-[var(--text-secondary)] whitespace-nowrap"
                        >
                          Awaiting approval
                        </span>
                      </div>
                    </div>
                  </div>
                }
              }
            </div>

            <!-- Right Side: vertically centered, max-width 52ch, 36px (28px <640px) heading mb 20px, 18px bullets 16px gaps -->
            <div class="flex flex-col justify-center max-w-[52ch] min-w-0">
              <h2
                class="text-[28px] sm:text-[36px] leading-[1.2] font-serif font-semibold text-[var(--text-primary)] mt-0 mb-5"
              >
                {{ tab.title }}
              </h2>

              <ul class="space-y-4 p-0 m-0 list-none">
                @for (bullet of tab.bullets; track bullet) {
                  <li class="flex items-start gap-2.5 text-[18px] text-[var(--text-secondary)]">
                    <span class="text-[var(--primary)] font-bold shrink-0" aria-hidden="true"
                      >&check;</span
                    >
                    <span class="leading-snug">{{ bullet }}</span>
                  </li>
                }
              </ul>
            </div>
          </div>
        }
      </div>
    </div>
  `,
  styles: [
    `
      .features-tab-panel {
        padding: 24px;
      }
      @media (min-width: 640px) {
        .features-tab-panel {
          padding: 40px;
        }
      }
      .features-panels {
        display: grid;
        grid-template-columns: 1fr;
      }
      @media (max-width: 1023.98px) {
        .features-panels {
          grid-template-rows: auto auto;
          row-gap: 2rem;
        }
        .features-tab-panel {
          grid-column: 1;
          grid-row: 1 / 3;
          grid-template-rows: subgrid;
        }
      }
      @media (min-width: 1024px) {
        .features-tab-panel {
          grid-area: 1 / 1;
        }
      }
      .tab-sliding-indicator {
        top: 4px;
        bottom: 4px;
        left: 4px;
        width: calc((100% - 8px) / 4);
        transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1);
        will-change: transform;
      }
      @media (prefers-reduced-motion: reduce) {
        .tab-sliding-indicator {
          transition: none !important;
        }
      }
    `,
  ],
})
export class FeaturesComponent implements OnInit {
  private readonly seoService = inject(SeoService);
  private readonly route = inject(ActivatedRoute);

  @ViewChildren('tabButton') tabButtons!: QueryList<ElementRef<HTMLButtonElement>>;

  readonly tabs: TabItem[] = [
    {
      id: 'rounds',
      name: 'Rounds',
      title: 'Rounds you define',
      bullets: [
        'Set 1 to 10 rounds per role.',
        'Candidates move forward one round at a time.',
        'Every round ends with a human decision.',
      ],
    },
    {
      id: 'ai-assist',
      name: 'AI assist',
      title: 'A Co-Pilot for interviewers',
      bullets: [
        'Suggests follow-up questions during the session.',
        'Visible to interviewers only, never to candidates.',
        'Integrity signals inform. They never decide.',
      ],
    },
    {
      id: 'guardrails',
      name: 'Guardrails',
      title: 'Guardrails on every AI step',
      bullets: [
        'Prompt injection is stripped before the AI sees it.',
        'Biased wording is blocked and rewritten.',
        'Personal details are redacted from scorecards.',
      ],
    },
    {
      id: 'review',
      name: 'Review',
      title: 'People sign off',
      bullets: [
        'Interviewers review every AI\u2011drafted scorecard.',
        'Nothing is final until a person approves it.',
        'Every decision leaves an audit trail.',
      ],
    },
  ];

  readonly activeTabId = signal<string>('rounds');

  get activeTab(): () => TabItem {
    return () => this.tabs.find((t) => t.id === this.activeTabId()) ?? this.tabs[0];
  }

  activeTabTransform(): string {
    const idx = this.tabs.findIndex((t) => t.id === this.activeTabId());
    return `translateX(${Math.max(0, idx) * 100}%)`;
  }

  selectTab(tabId: string): void {
    this.activeTabId.set(tabId);
  }

  onTabKeydown(event: KeyboardEvent, currentIndex: number): void {
    let nextIndex = -1;
    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % this.tabs.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + this.tabs.length) % this.tabs.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = this.tabs.length - 1;
    }
    if (nextIndex !== -1) {
      event.preventDefault();
      this.selectTab(this.tabs[nextIndex].id);
      const btns = this.tabButtons?.toArray();
      btns?.[nextIndex]?.nativeElement.focus();
    }
  }

  ngOnInit(): void {
    this.seoService.setMeta({
      title: 'Evaluation features you can inspect',
      description: 'Rounds, AI assist, guardrails and review in one place.',
      canonicalPath: '/features',
    });

    this.route.fragment.subscribe((frag) => {
      if (frag === 'rounds' || frag === 'ai-assist' || frag === 'guardrails' || frag === 'review') {
        this.activeTabId.set(frag);
      }
    });
  }
}
