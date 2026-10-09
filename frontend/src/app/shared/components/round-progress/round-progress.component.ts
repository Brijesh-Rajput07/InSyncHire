import {
  Component,
  input,
  computed,
  viewChild,
  ElementRef,
  afterNextRender,
  effect,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  InterviewRoundItem,
  RoundProgressStatus,
  RoundTrackerOrientation,
  RoundTrackerSize,
  RoundItemState,
  humanizeRoundType,
} from './round-progress.types';

interface InternalPipelineNode extends InterviewRoundItem {
  computedState: RoundItemState;
  isCurrent: boolean;
  isFirst: boolean;
  isLast: boolean;
  stepIndex: number;
}

@Component({
  selector: 'app-round-progress',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="w-full flex flex-col font-sans select-none" [attr.data-orientation]="orientation()">
      <!-- Screen Reader Accessible Summary -->
      <div class="sr-only" role="status" aria-live="polite">
        {{ accessibleSummary() }}
      </div>

      <!-- COMPACT MODE: One-line segmented bar + concise status text -->
      @if (orientation() === 'compact') {
        <div class="w-full flex flex-col gap-1.5 py-1">
          <div class="flex items-center justify-between text-xs">
            <span class="font-medium text-[var(--text-primary)]">
              {{ compactTextPrimary() }}
            </span>
            <span
              class="font-mono text-xs"
              [class.text-[var(--primary)]]="status() === 'IN_PROGRESS'"
              [class.text-[var(--danger)]]="status() === 'REJECTED'"
              [class.text-[var(--success)]]="status() === 'HIRED'"
            >
              {{ compactTextSecondary() }}
            </span>
          </div>

          <!-- Discrete segmented bar -->
          <div
            class="w-full flex items-center gap-1 h-2"
            role="progressbar"
            [attr.aria-label]="
              'Segmented round progress: ' +
              compactTextPrimary() +
              ' (' +
              compactTextSecondary() +
              ')'
            "
            [attr.aria-valuenow]="currentRound()"
            [attr.aria-valuemin]="0"
            [attr.aria-valuemax]="totalRoundsCount()"
          >
            @for (node of pipelineNodes(); track node.number) {
              <div
                class="flex-1 h-full rounded-sm transition-all"
                [class.bg-[var(--success)]]="
                  node.computedState === 'COMPLETED' && status() === 'HIRED'
                "
                [class.bg-[var(--primary)]]="
                  node.computedState === 'COMPLETED' && status() !== 'HIRED'
                "
                [class.bg-[var(--primary)]/90]="node.computedState === 'CURRENT'"
                [class.ring-1]="node.computedState === 'CURRENT'"
                [class.ring-[var(--focus-ring)]]="node.computedState === 'CURRENT'"
                [class.bg-[var(--danger)]]="node.computedState === 'REJECTED_HERE'"
                [class.bg-[var(--surface-subtle)]]="node.computedState === 'UPCOMING'"
                [title]="node.name + ' (' + node.computedState + ')'"
              ></div>
            }
          </div>
        </div>
      }

      <!-- HORIZONTAL STEPPER (Shown on desktop/tablet or when orientation === 'horizontal') -->
      @if (orientation() === 'horizontal' || orientation() === 'auto') {
        <div
          class="w-full relative group/tracker"
          [class.hidden]="orientation() === 'auto'"
          [class.sm:block]="orientation() === 'auto'"
        >
          <!-- Previous 44px Button -->
          @if (canScrollPrev()) {
            <button
              type="button"
              (click)="scrollPrev()"
              class="absolute left-1 top-1/2 -translate-y-1/2 z-30 w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[var(--surface-elevated)]/90 backdrop-blur-sm border border-[var(--border)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] flex items-center justify-center shadow-md transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              aria-label="Previous interview rounds"
            >
              <span aria-hidden="true" class="text-xl leading-none font-bold">‹</span>
            </button>
          }

          <!-- Left Edge Fade Mask -->
          @if (canScrollPrev()) {
            <div
              class="absolute left-0 top-0 bottom-0 w-12 bg-gradient-to-r from-[var(--surface-card)] to-transparent pointer-events-none z-20"
              aria-hidden="true"
            ></div>
          }

          <div
            #scrollContainer
            tabindex="0"
            role="region"
            aria-label="Interview stages scroll container"
            (scroll)="onContainerScroll()"
            class="w-full overflow-x-auto py-4 px-1 focus:outline-none focus:ring-1 focus:ring-[var(--focus-ring)] rounded-lg [scroll-snap-type:x_mandatory] [scrollbar-width:thin]"
          >
            <!-- Steps use flex:1 with a min width (~7.5rem) so the tracker spans the full card width -->
            <ol role="list" class="flex items-start w-full gap-0 px-2 min-w-max">
              @for (
                node of pipelineNodes();
                track node.number;
                let idx = $index;
                let last = $last
              ) {
                <li
                  [attr.aria-current]="node.isCurrent ? 'step' : null"
                  [attr.data-node-id]="node.number"
                  class="flex-1 min-w-[7.5rem] flex flex-col items-center text-center relative group [scroll-snap-align:start]"
                >
                  <!-- Connector bar to next sibling (Rendered between nodes) -->
                  @if (!last) {
                    <div
                      class="absolute top-4 left-1/2 w-full h-0.5 pointer-events-none z-0"
                      [class.bg-[var(--success)]]="
                        node.computedState === 'COMPLETED' && status() === 'HIRED'
                      "
                      [class.bg-[var(--primary)]]="
                        node.computedState === 'COMPLETED' && status() !== 'HIRED'
                      "
                      [class.bg-[var(--danger)]]="node.computedState === 'REJECTED_HERE'"
                      [class.bg-[var(--border)]]="
                        node.computedState === 'UPCOMING' || node.computedState === 'CURRENT'
                      "
                    ></div>
                  }

                  <!-- Node Circle Icon -->
                  <div class="relative z-10 mb-2">
                    @if (node.computedState === 'COMPLETED') {
                      <!-- Completed: Checkmark -->
                      <div
                        class="w-8 h-8 rounded-full bg-[var(--primary)] text-[var(--primary-contrast)] flex items-center justify-center font-bold text-xs shadow-sm ring-2 ring-[var(--surface-card)]"
                        [class.bg-[var(--success)]]="status() === 'HIRED'"
                        title="Completed"
                      >
                        <span aria-hidden="true">✓</span>
                      </div>
                    } @else if (node.computedState === 'CURRENT') {
                      <!-- Current: Pulsing Accent Ring -->
                      <div
                        class="w-8 h-8 rounded-full bg-[var(--surface-card)] border-2 border-[var(--primary)] text-[var(--primary)] flex items-center justify-center font-bold text-xs shadow-sm relative ring-2 ring-[var(--surface-card)]"
                        title="In progress"
                      >
                        <span
                          class="w-2.5 h-2.5 rounded-full bg-[var(--primary)] animate-pulse"
                        ></span>
                        <span
                          class="absolute inset-0 rounded-full border border-[var(--primary)] animate-ping opacity-30"
                        ></span>
                      </div>
                    } @else if (node.computedState === 'REJECTED_HERE') {
                      <!-- Rejected Here: Danger Cross -->
                      <div
                        class="w-8 h-8 rounded-full bg-[var(--danger)] text-[var(--danger-contrast)] flex items-center justify-center font-bold text-xs shadow-sm ring-2 ring-[var(--surface-card)]"
                        title="Not selected at this stage"
                      >
                        <span aria-hidden="true">✕</span>
                      </div>
                    } @else {
                      <!-- Upcoming: Muted -->
                      <div
                        class="w-8 h-8 rounded-full bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--text-secondary)] flex items-center justify-center font-mono text-xs ring-2 ring-[var(--surface-card)]"
                        title="Upcoming"
                      >
                        <span>{{ node.number === 0 ? '0' : node.isLast ? '✦' : node.number }}</span>
                      </div>
                    }
                  </div>

                  <!-- Node Labels: micro labels >= 12px (text-xs) and >= 4.5:1 -->
                  <div class="w-full flex flex-col items-center px-1">
                    <span
                      class="text-xs font-mono uppercase tracking-wider mb-0.5"
                      [class.text-[var(--primary)]]="node.isCurrent"
                      [class.text-[var(--danger)]]="node.computedState === 'REJECTED_HERE'"
                      [class.text-[var(--text-secondary)]]="
                        !node.isCurrent && node.computedState !== 'REJECTED_HERE'
                      "
                    >
                      @if (node.number === 0) {
                        Review
                      } @else if (node.isLast) {
                        Decision
                      } @else {
                        Round {{ node.number }}
                      }
                    </span>

                    <!-- Names wrap to 2 lines (line-clamp 2) with full name in tooltip & sr-only -->
                    <span
                      class="text-xs font-semibold text-[var(--text-primary)] [display:-webkit-box] [-webkit-line-clamp:2] [-webkit-box-orient:vertical] overflow-hidden break-words max-w-[120px] leading-tight block text-center"
                      [title]="node.name"
                    >
                      {{ node.name }}
                      <span class="sr-only">({{ node.name }})</span>
                    </span>

                    @if (node.computedState === 'REJECTED_HERE') {
                      <span class="text-xs font-medium text-[var(--danger)] mt-0.5 leading-tight">
                        Not selected
                      </span>
                    } @else if (node.durationMinutes) {
                      <span class="text-xs font-mono text-[var(--text-secondary)] mt-0.5">
                        {{ node.durationMinutes }}m
                      </span>
                    }
                  </div>
                </li>
              }
            </ol>
          </div>

          <!-- Right Edge Fade Mask -->
          @if (canScrollNext()) {
            <div
              class="absolute right-0 top-0 bottom-0 w-12 bg-gradient-to-l from-[var(--surface-card)] to-transparent pointer-events-none z-20"
              aria-hidden="true"
            ></div>
          }

          <!-- Next 44px Button -->
          @if (canScrollNext()) {
            <button
              type="button"
              (click)="scrollNext()"
              class="absolute right-1 top-1/2 -translate-y-1/2 z-30 w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[var(--surface-elevated)]/90 backdrop-blur-sm border border-[var(--border)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] flex items-center justify-center shadow-md transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              aria-label="Next interview rounds"
            >
              <span aria-hidden="true" class="text-xl leading-none font-bold">›</span>
            </button>
          }
        </div>
      }

      <!-- VERTICAL TIMELINE (Shown on mobile when orientation === 'auto', or explicitly 'vertical') -->
      @if (orientation() === 'vertical' || orientation() === 'auto') {
        <div class="w-full py-2" [class.sm:hidden]="orientation() === 'auto'">
          <!-- Collapse Completed Disclosure (Item C) -->
          @if (collapseCompleted() && completedNodes().length > 0) {
            <div class="mb-4">
              <button
                type="button"
                (click)="completedExpanded.set(!completedExpanded())"
                class="w-full flex items-center justify-between p-3 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] text-xs text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors min-h-[44px]"
                [attr.aria-expanded]="completedExpanded()"
              >
                <span class="flex items-center gap-2 font-medium">
                  <span
                    class="w-5 h-5 rounded-full bg-[var(--primary)] text-[var(--primary-contrast)] flex items-center justify-center text-xs font-bold"
                  >
                    ✓
                  </span>
                  <span>✓ {{ completedNodes().length }} rounds completed</span>
                </span>
                <span class="text-xs font-mono text-[var(--primary)] font-semibold">
                  {{ completedExpanded() ? 'Hide' : 'View' }}
                </span>
              </button>

              @if (completedExpanded()) {
                <ol
                  role="list"
                  class="relative border-l-2 border-[var(--border)] ml-4 space-y-5 py-3 mt-2"
                >
                  @for (node of completedNodes(); track node.number) {
                    <li [attr.aria-current]="node.isCurrent ? 'step' : null" class="ml-6 relative">
                      <div class="absolute -left-[35px] top-0 flex items-center justify-center">
                        <span
                          class="w-6 h-6 rounded-full bg-[var(--primary)] text-[var(--primary-contrast)] flex items-center justify-center text-xs font-bold ring-4 ring-[var(--surface-card)]"
                          [class.bg-[var(--success)]]="status() === 'HIRED'"
                          aria-hidden="true"
                        >
                          ✓
                        </span>
                      </div>
                      <div class="flex flex-col">
                        <div class="flex items-center gap-2 flex-wrap">
                          <span class="text-xs font-semibold text-[var(--text-primary)]">
                            {{ node.name }}
                          </span>
                          <span
                            class="text-xs font-medium px-2 py-0.5 rounded border bg-[var(--surface-subtle)] text-[var(--text-secondary)] border-[var(--border-subtle)]"
                          >
                            {{ humanizeRoundType(node.type) }}
                          </span>
                          @if (node.durationMinutes) {
                            <span class="text-xs font-mono text-[var(--text-secondary)]">
                              {{ node.durationMinutes }}m
                            </span>
                          }
                        </div>
                        <span class="text-xs text-[var(--text-secondary)] mt-0.5">Completed</span>
                      </div>
                    </li>
                  }
                </ol>
              }
            </div>
          }

          <ol role="list" class="relative border-l-2 border-[var(--border)] ml-4 space-y-6 py-2">
            @for (node of visibleVerticalNodes(); track node.number) {
              <li [attr.aria-current]="node.isCurrent ? 'step' : null" class="ml-6 relative">
                <!-- Node Icon Marker on Vertical Rail -->
                <div class="absolute -left-[35px] top-0 flex items-center justify-center">
                  @if (node.computedState === 'COMPLETED') {
                    <span
                      class="w-6 h-6 rounded-full bg-[var(--primary)] text-[var(--primary-contrast)] flex items-center justify-center text-xs font-bold ring-4 ring-[var(--surface-card)]"
                      [class.bg-[var(--success)]]="status() === 'HIRED'"
                      aria-hidden="true"
                    >
                      ✓
                    </span>
                  } @else if (node.computedState === 'CURRENT') {
                    <span
                      class="w-6 h-6 rounded-full bg-[var(--surface-card)] border-2 border-[var(--primary)] text-[var(--primary)] flex items-center justify-center text-xs ring-4 ring-[var(--surface-card)]"
                      aria-hidden="true"
                    >
                      <span class="w-2 h-2 rounded-full bg-[var(--primary)] animate-pulse"></span>
                    </span>
                  } @else if (node.computedState === 'REJECTED_HERE') {
                    <span
                      class="w-6 h-6 rounded-full bg-[var(--danger)] text-[var(--danger-contrast)] flex items-center justify-center text-xs font-bold ring-4 ring-[var(--surface-card)]"
                      aria-hidden="true"
                    >
                      ✕
                    </span>
                  } @else {
                    <span
                      class="w-6 h-6 rounded-full bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--text-secondary)] flex items-center justify-center text-xs font-mono ring-4 ring-[var(--surface-card)]"
                      aria-hidden="true"
                    >
                      {{ node.number === 0 ? '0' : node.isLast ? '✦' : node.number }}
                    </span>
                  }
                </div>

                <!-- Vertical Content -->
                <div class="flex flex-col">
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="text-xs font-semibold text-[var(--text-primary)]">
                      {{ node.name }}
                    </span>
                    <span
                      class="text-xs font-medium px-2 py-0.5 rounded border"
                      [class.bg-[var(--surface-subtle)]]="node.computedState !== 'REJECTED_HERE'"
                      [class.text-[var(--text-secondary)]]="node.computedState !== 'REJECTED_HERE'"
                      [class.border-[var(--border-subtle)]]="node.computedState !== 'REJECTED_HERE'"
                      [class.bg-[var(--danger)]/15]="node.computedState === 'REJECTED_HERE'"
                      [class.text-[var(--danger)]]="node.computedState === 'REJECTED_HERE'"
                      [class.border-[var(--danger)]/30]="node.computedState === 'REJECTED_HERE'"
                    >
                      {{ humanizeRoundType(node.type) }}
                    </span>
                    @if (node.durationMinutes) {
                      <span class="text-xs font-mono text-[var(--text-secondary)]">
                        {{ node.durationMinutes }}m
                      </span>
                    }
                  </div>

                  <!-- Status Label -->
                  <div class="mt-1">
                    @if (node.computedState === 'REJECTED_HERE') {
                      <span class="text-xs font-medium text-[var(--danger)]">
                        Not selected at this stage
                      </span>
                    } @else if (node.computedState === 'CURRENT') {
                      <span
                        class="text-xs font-medium text-[var(--primary)] flex items-center gap-1"
                      >
                        <span class="w-1.5 h-1.5 rounded-full bg-[var(--primary)]"></span>
                        Current Stage (In Progress)
                      </span>
                    } @else if (node.computedState === 'COMPLETED') {
                      <span class="text-xs text-[var(--text-secondary)]">Completed</span>
                    } @else {
                      <span class="text-xs text-[var(--text-secondary)]">Upcoming</span>
                    }
                  </div>

                  @if (node.description) {
                    <p class="text-xs text-[var(--text-secondary)] mt-1 max-w-md">
                      {{ node.description }}
                    </p>
                  }
                </div>
              </li>
            }
          </ol>
        </div>
      }
    </div>
  `,
})
export class RoundProgressComponent {
  rounds = input.required<InterviewRoundItem[]>();
  currentRound = input<number>(0);
  status = input<RoundProgressStatus>('IN_PROGRESS');
  orientation = input<RoundTrackerOrientation>('auto');
  size = input<RoundTrackerSize>('md');
  collapseCompleted = input<boolean>(false);

  scrollContainer = viewChild<ElementRef<HTMLDivElement>>('scrollContainer');

  canScrollPrev = signal<boolean>(false);
  canScrollNext = signal<boolean>(false);
  completedExpanded = signal<boolean>(false);

  humanizeRoundType = humanizeRoundType;

  totalRoundsCount = computed(() => this.rounds().length);

  pipelineNodes = computed<InternalPipelineNode[]>(() => {
    const rawRounds = this.rounds();
    const curr = this.currentRound();
    const stat = this.status();

    // Node 0: Implicit Application Review
    const reviewNode: InternalPipelineNode = {
      number: 0,
      name: 'Application Review',
      type: 'REVIEW',
      computedState: 'UPCOMING',
      isCurrent: false,
      isFirst: true,
      isLast: false,
      stepIndex: 0,
    };

    // Intermediate Rounds 1..N
    const middleNodes: InternalPipelineNode[] = rawRounds.map((r, idx) => ({
      ...r,
      computedState: 'UPCOMING',
      isCurrent: false,
      isFirst: false,
      isLast: false,
      stepIndex: idx + 1,
    }));

    // Final Node N+1: Implicit Decision
    const decisionNode: InternalPipelineNode = {
      number: rawRounds.length + 1,
      name: stat === 'HIRED' ? 'Hired' : 'Decision',
      type: 'DECISION',
      computedState: 'UPCOMING',
      isCurrent: false,
      isFirst: false,
      isLast: true,
      stepIndex: rawRounds.length + 1,
    };

    const all = [reviewNode, ...middleNodes, decisionNode];

    // Compute node state
    all.forEach((node) => {
      if (stat === 'HIRED') {
        node.computedState = 'COMPLETED';
      } else if (stat === 'REJECTED') {
        if (node.number < curr) {
          node.computedState = 'COMPLETED';
        } else if (node.number === curr) {
          node.computedState = 'REJECTED_HERE';
          node.isCurrent = true;
        } else {
          node.computedState = 'UPCOMING';
        }
      } else {
        // IN_PROGRESS
        if (node.number < curr) {
          node.computedState = 'COMPLETED';
        } else if (node.number === curr) {
          node.computedState = 'CURRENT';
          node.isCurrent = true;
        } else {
          node.computedState = 'UPCOMING';
        }
      }
    });

    return all;
  });

  completedNodes = computed(() => {
    return this.pipelineNodes().filter((n) => n.computedState === 'COMPLETED');
  });

  visibleVerticalNodes = computed(() => {
    const nodes = this.pipelineNodes();
    if (!this.collapseCompleted()) {
      return nodes;
    }
    // When collapseCompleted is true, completed rounds are displayed in the disclosure above
    return nodes.filter((n) => n.computedState !== 'COMPLETED');
  });

  accessibleSummary = computed(() => {
    const total = this.totalRoundsCount();
    const curr = this.currentRound();
    const stat = this.status();
    const activeNode = this.pipelineNodes().find((n) => n.number === curr);
    const activeName = activeNode ? activeNode.name : 'Unknown';

    if (stat === 'HIRED') {
      return `Interview round plan: All ${total} rounds completed. Candidate Hired.`;
    }
    if (stat === 'REJECTED') {
      return `Interview round plan: Round ${curr} of ${total}, ${activeName}. Not selected at this stage.`;
    }
    if (curr === 0) {
      return `Interview round plan: Application Review in progress. Total ${total} scheduled interview rounds.`;
    }
    return `Interview round plan: Round ${curr} of ${total}, ${activeName}, in progress.`;
  });

  compactTextPrimary = computed(() => {
    const total = this.totalRoundsCount();
    const curr = this.currentRound();
    const stat = this.status();
    const activeNode = this.pipelineNodes().find((n) => n.number === curr);

    if (stat === 'HIRED') return 'Hired';
    if (stat === 'REJECTED') return `Round ${curr} of ${total} · ${activeNode?.name || ''}`;
    if (curr === 0) return 'Application Review';
    return `Round ${curr} of ${total} · ${activeNode?.name || ''}`;
  });

  compactTextSecondary = computed(() => {
    const stat = this.status();
    if (stat === 'HIRED') return 'Completed';
    if (stat === 'REJECTED') return 'Not selected at this stage';
    return 'In Progress';
  });

  constructor() {
    afterNextRender(() => {
      this.scrollToCurrentNode();
      this.updateScrollButtons();
    });

    effect(() => {
      // Whenever currentRound changes, auto-scroll to current node
      this.currentRound();
      this.scrollToCurrentNode();
    });
  }

  scrollPrev(): void {
    const container = this.scrollContainer()?.nativeElement;
    if (!container) return;
    container.scrollBy({ left: -160, behavior: 'smooth' });
    setTimeout(() => this.updateScrollButtons(), 300);
  }

  scrollNext(): void {
    const container = this.scrollContainer()?.nativeElement;
    if (!container) return;
    container.scrollBy({ left: 160, behavior: 'smooth' });
    setTimeout(() => this.updateScrollButtons(), 300);
  }

  onContainerScroll(): void {
    this.updateScrollButtons();
  }

  private updateScrollButtons(): void {
    if (typeof window === 'undefined') return;
    const container = this.scrollContainer()?.nativeElement;
    if (!container) return;
    const { scrollLeft, scrollWidth, clientWidth } = container;
    this.canScrollPrev.set(scrollLeft > 6);
    this.canScrollNext.set(scrollLeft + clientWidth < scrollWidth - 6);
  }

  private scrollToCurrentNode(): void {
    if (typeof window === 'undefined') return;
    const container = this.scrollContainer()?.nativeElement;
    if (!container) return;

    const currentEl = container.querySelector(
      `[data-node-id="${this.currentRound()}"]`,
    ) as HTMLElement | null;
    if (currentEl) {
      const containerRect = container.getBoundingClientRect();
      const elRect = currentEl.getBoundingClientRect();
      const targetScroll =
        container.scrollLeft +
        (elRect.left - containerRect.left) -
        container.clientWidth / 2 +
        elRect.width / 2;

      // Scroll the container only; never the page
      container.scrollTo({
        left: Math.max(0, targetScroll),
        behavior: 'smooth',
      });
    }
    setTimeout(() => this.updateScrollButtons(), 300);
  }
}
