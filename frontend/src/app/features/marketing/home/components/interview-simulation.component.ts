import {
  Component,
  inject,
  signal,
  ElementRef,
  afterNextRender,
  PLATFORM_ID,
  OnDestroy,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { MotionService } from '../../../../core/services/motion.service';

@Component({
  selector: 'app-interview-simulation',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="preview-card relative w-full rounded-xl bg-[var(--surface-card)] border border-[var(--border)] overflow-hidden flex flex-col select-none"
    >
      <!-- Top Bar: 3 dots, "Sample" badge, Pause/Play control -->
      <div
        class="h-10 px-3.5 bg-[var(--surface-elevated)] border-b border-[var(--border)] flex items-center justify-between shrink-0"
      >
        <div class="flex items-center gap-1.5" aria-hidden="true">
          <span class="w-2.5 h-2.5 rounded-full bg-[#ef4444]/80"></span>
          <span class="w-2.5 h-2.5 rounded-full bg-[#f59e0b]/80"></span>
          <span class="w-2.5 h-2.5 rounded-full bg-[#10b981]/80"></span>
        </div>

        <div class="flex items-center gap-2">
          <span
            class="px-2 py-0.5 rounded text-[12px] font-sans font-medium uppercase tracking-wide bg-[var(--surface-subtle)] border border-[var(--border)] text-[var(--text-muted)]"
          >
            Sample
          </span>

          <button
            type="button"
            class="px-2.5 py-1 rounded bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors flex items-center gap-1 text-[12px] font-sans min-h-[28px] cursor-pointer"
            (click)="togglePlayPause()"
            [attr.aria-label]="
              isPlaying() ? 'Pause interview simulation' : 'Play interview simulation'
            "
          >
            @if (isPlaying()) {
              <svg
                class="w-3 h-3 text-[var(--primary)]"
                fill="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <rect x="6" y="4" width="4" height="16"></rect>
                <rect x="14" y="4" width="4" height="16"></rect>
              </svg>
              <span>Pause</span>
            } @else {
              <svg
                class="w-3 h-3 text-[var(--success)]"
                fill="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <polygon points="5 3 19 12 5 21 5 3"></polygon>
              </svg>
              <span>Play</span>
            }
          </button>
        </div>
      </div>

      <!-- Body: Content-driven height (no fixed card height), matched Code + AI panes -->
      <div class="flex flex-col lg:grid lg:grid-cols-12">
        <!-- Left: Code Pane (13px font, 10 lines -> natural height closely matches AI pane) -->
        <div
          class="code-pane lg:col-span-7 p-4 font-mono text-[13px] bg-[#0f172a] text-[#e2e8f0] border-b lg:border-b-0 lg:border-r border-[var(--border)]/60 select-none flex flex-col"
        >
          <div
            class="text-[#94a3b8] text-[12px] font-mono pb-2 border-b border-[#1e293b] flex items-center justify-between shrink-0"
          >
            <span>solution.ts</span>
            <span class="text-[#38bdf8]">Live</span>
          </div>
          <pre
            class="code-pre pt-2 text-[13px] leading-[1.5] font-mono overflow-hidden whitespace-pre m-0"
          ><code><span class="text-[#94a3b8]">01 </span><span class="text-[#c084fc]">class</span> <span class="text-[#f59e0b]">LRUCache</span>&lt;<span class="text-[#38bdf8]">K</span>, <span class="text-[#38bdf8]">V</span>&gt; &#123;
<span class="text-[#94a3b8]">02 </span>  <span class="text-[#c084fc]">private</span> m = <span class="text-[#c084fc]">new</span> <span class="text-[#38bdf8]">Map</span>();
<span class="text-[#94a3b8]">03 </span>  <span class="text-[#c084fc]">private</span> cap = 128;
<span class="text-[#94a3b8]">04 </span>  <span class="text-[#38bdf8]">get</span>(k: K): V | <span class="text-[#c084fc]">null</span> &#123;
<span class="text-[#94a3b8]">05 </span>    <span class="text-[#c084fc]">const</span> v = <span class="text-[#c084fc]">this</span>.m.get(k);
<span class="text-[#94a3b8]">06 </span>    <span class="text-[#c084fc]">if</span> (!v) <span class="text-[#c084fc]">return null</span>;
<span class="text-[#94a3b8]">07 </span>    <span class="text-[#c084fc]">this</span>.touch(v);
<span class="text-[#94a3b8]">08 </span>    <span class="text-[#c084fc]">return</span> v.val;
<span class="text-[#94a3b8]">09 </span>  &#125;
<span class="text-[#94a3b8]">10 </span>&#125;</code></pre>
        </div>

        <!-- Right: AI Pane (header, textbox, chip, Approve with consistent 12px gaps) -->
        <div class="ai-pane lg:col-span-5 p-4 bg-[var(--surface-card)] flex flex-col gap-3">
          <!-- 1) Header -->
          <div
            class="flex items-center justify-between border-b border-[var(--border)] pb-1.5 shrink-0"
          >
            <span class="text-[var(--ai)] font-semibold text-[12px] tracking-wide">
              AI suggestion
            </span>
            <span class="text-[12px] text-[var(--text-muted)] font-sans">Real-time</span>
          </div>

          <!-- 2) Textbox sized by invisible ghost of final text in the same grid cell -> 0px shift while typing -->
          <div
            class="hero-ai-textbox p-3 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] grid shrink-0"
          >
            <p
              aria-hidden="true"
              class="[grid-area:1/1] text-[13px] leading-[1.45] font-sans m-0 invisible pointer-events-none select-none"
            >
              {{ fullSuggestion }}<span class="inline-block w-1.5 h-3.5 ml-0.5 align-middle"></span>
            </p>
            <p
              class="hero-ai-typed-text [grid-area:1/1] text-[13px] leading-[1.45] text-[var(--text-primary)] font-sans m-0"
            >
              {{ displayedText() }}
              @if (isTyping()) {
                <span
                  class="inline-block w-1.5 h-3.5 bg-[var(--ai)] ml-0.5 animate-pulse align-middle"
                ></span>
              }
            </p>
          </div>

          <!-- 3) Advisory chip -->
          <div
            class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--surface-card)] border border-[var(--border)] text-[12px] font-medium text-[var(--ai)] font-sans whitespace-nowrap self-start"
          >
            <span aria-hidden="true">&#10022;</span>
            <span>Advisory only</span>
          </div>

          <!-- 4) Approve button -->
          <button
            type="button"
            class="w-full py-2 px-4 rounded-lg font-sans font-medium text-[14px] flex items-center justify-center gap-1.5 transition-all min-h-[40px] cursor-pointer shrink-0"
            [class.bg-[var(--primary)]]="!questionApproved()"
            [class.text-[var(--primary-contrast)]]="!questionApproved()"
            [class.bg-[var(--surface-elevated)]]="questionApproved()"
            [class.text-[var(--success)]]="questionApproved()"
            [class.border]="questionApproved()"
            [class.border-[var(--border)]]="questionApproved()"
            (click)="triggerApproval()"
            aria-label="Approve"
          >
            @if (questionApproved()) {
              <span>&check; Approved</span>
            } @else {
              <span>Approve</span>
            }
          </button>
        </div>
      </div>
    </div>
  `,
})
export class InterviewSimulationComponent implements OnDestroy {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly el = inject(ElementRef);
  private readonly motionService = inject(MotionService);

  readonly isPlaying = signal<boolean>(true);
  readonly questionApproved = signal<boolean>(false);
  readonly displayedText = signal<string>('');
  readonly isTyping = signal<boolean>(false);

  readonly fullSuggestion =
    'Verify O(1) lookups. Check eviction lock contention under concurrent load.';

  private observer: IntersectionObserver | null = null;
  private loopTimer: ReturnType<typeof setInterval> | null = null;
  private typingTimer: ReturnType<typeof setInterval> | null = null;
  private resetTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    if (isPlatformBrowser(this.platformId) && this.motionService.isReduced()) {
      this.isPlaying.set(false);
      this.displayedText.set(this.fullSuggestion);
    }

    afterNextRender(() => {
      if (isPlatformBrowser(this.platformId)) {
        if (this.motionService.isReduced()) {
          this.isPlaying.set(false);
          this.displayedText.set(this.fullSuggestion);
          return;
        }

        this.observer = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (!entry.isIntersecting) {
                this.isPlaying.set(false);
                this.clearTimers();
              } else if (!this.motionService.isReduced()) {
                this.isPlaying.set(true);
                this.startLoop();
              }
            }
          },
          { threshold: 0.2 },
        );
        this.observer.observe(this.el.nativeElement);

        this.startLoop();
      }
    });
  }

  togglePlayPause(): void {
    this.isPlaying.update((v) => !v);
    if (this.isPlaying()) {
      this.startLoop();
    } else {
      this.clearTimers();
    }
  }

  triggerApproval(): void {
    if (this.questionApproved()) return;
    this.questionApproved.set(true);

    if (this.motionService.isReduced()) return;

    this.resetTimeout = setTimeout(() => {
      this.questionApproved.set(false);
      this.typeText();
    }, 2100);
  }

  private startLoop(): void {
    this.clearTimers();
    if (!isPlatformBrowser(this.platformId)) return;

    this.typeText();

    this.loopTimer = setInterval(() => {
      if (this.isPlaying() && !this.motionService.isReduced()) {
        this.triggerApproval();
      }
    }, 6500);
  }

  private typeText(): void {
    if (this.typingTimer) clearInterval(this.typingTimer);
    this.displayedText.set('');
    this.isTyping.set(true);

    let idx = 0;
    this.typingTimer = setInterval(() => {
      if (idx < this.fullSuggestion.length) {
        this.displayedText.update((curr) => curr + this.fullSuggestion[idx]);
        idx++;
      } else {
        this.isTyping.set(false);
        if (this.typingTimer) {
          clearInterval(this.typingTimer);
          this.typingTimer = null;
        }
      }
    }, 35);
  }

  private clearTimers(): void {
    if (this.loopTimer) {
      clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    if (this.typingTimer) {
      clearInterval(this.typingTimer);
      this.typingTimer = null;
    }
    if (this.resetTimeout) {
      clearTimeout(this.resetTimeout);
      this.resetTimeout = null;
    }
    this.isTyping.set(false);
  }

  ngOnDestroy(): void {
    if (this.observer) this.observer.disconnect();
    this.clearTimers();
  }
}
