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
import { StreamingTextComponent } from '../../../../shared/components/streaming-text/streaming-text.component';
import { MotionService } from '../../../../core/services/motion.service';

@Component({
  selector: 'app-interview-simulation',
  standalone: true,
  imports: [CommonModule, StreamingTextComponent],
  template: `
    <div
      class="interview-sim-card relative rounded-2xl bg-[var(--surface-card)] border border-[var(--border)] shadow-2xl overflow-hidden flex flex-col transition-all duration-300"
    >
      <!-- Signature Moment: Animated Verdict Check Mark Draw (900ms) -->
      @if (questionApproved()) {
        <div
          class="verdict-draw-overlay absolute inset-0 z-30 bg-[var(--surface-bg)]/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center animate-fade-in pointer-events-none"
          role="status"
          aria-live="polite"
        >
          <div class="relative w-28 h-28 flex items-center justify-center">
            <svg class="w-24 h-24 verdict-svg" viewBox="0 0 64 64" fill="none" aria-hidden="true">
              <!-- AI Stroke: Left stem of check (450ms draw) -->
              <path
                class="stroke-ai"
                d="M 18 33 L 29 45"
                stroke="var(--ai)"
                stroke-width="5"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <!-- Human Stroke: Right rising arm of check (450ms draw) -->
              <path
                class="stroke-human"
                d="M 29 45 L 48 20"
                stroke="var(--primary)"
                stroke-width="5.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </div>
          <div class="mt-3 space-y-1">
            <p
              class="font-mono text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]"
            >
              Interviewer Approved &bull; Verdict Confirmed
            </p>
            <p class="text-[11px] text-[var(--text-muted)] font-mono">
              Question approved and logged to audit trail
            </p>
          </div>
        </div>
      }

      <!-- Simulation Top Header -->
      <div
        class="px-4 py-2.5 bg-[var(--surface-elevated)] border-b border-[var(--border)] flex items-center justify-between gap-3 text-xs select-none"
      >
        <div class="flex items-center gap-2">
          <!-- Window Dots -->
          <div class="flex items-center gap-1.5" aria-hidden="true">
            <span class="w-2.5 h-2.5 rounded-full bg-[#ef4444]/80"></span>
            <span class="w-2.5 h-2.5 rounded-full bg-[#f59e0b]/80"></span>
            <span class="w-2.5 h-2.5 rounded-full bg-[#10b981]/80"></span>
          </div>
          <span class="font-mono text-[var(--text-muted)] ml-2 text-[11px] hidden sm:inline">
            live-session #room-729 &bull; TypeScript
          </span>
        </div>

        <div class="flex items-center gap-3">
          <!-- Sample Simulation Label -->
          <span
            class="px-2 py-0.5 rounded text-[10px] font-mono font-medium tracking-wide uppercase bg-[var(--surface-subtle)] border border-[var(--border)] text-[var(--text-muted)]"
          >
            Sample simulation
          </span>

          <!-- Pause / Play Control -->
          <button
            type="button"
            class="px-2.5 py-1 rounded bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors flex items-center gap-1.5 text-xs font-mono min-h-[32px] cursor-pointer"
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

      <!-- Split IDE Pane: Left Monaco Editor, Right AI Co-Pilot Panel -->
      <div class="grid grid-cols-1 lg:grid-cols-12 min-h-[380px]">
        <!-- Left: Code Pane (7 cols) -->
        <div
          class="lg:col-span-7 p-4 sm:p-5 font-mono text-xs bg-[#090b10] text-[#e2e8f0] flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[var(--border)]"
        >
          <div
            class="space-y-1 overflow-x-auto select-text focus:outline-none focus:ring-1 focus:ring-[var(--focus-ring)] rounded"
            tabindex="0"
            role="region"
            aria-label="Candidate code editor simulation"
          >
            <div
              class="text-[#94a3b8] pb-2 text-[11px] flex items-center justify-between border-b border-[#1e293b]"
            >
              <span>solution.ts &bull; Candidate Workspace</span>
              <span class="text-[#38bdf8] flex items-center gap-1.5">
                <span class="w-1.5 h-1.5 rounded-full bg-[#38bdf8] animate-pulse"></span>
                <span>Active Session</span>
              </span>
            </div>

            <!-- Code lines -->
            <pre
              class="pt-2 text-[12px] leading-relaxed font-mono"
            ><code><span class="text-[#94a3b8]">1 </span><span class="text-[#c084fc]">interface</span> <span class="text-[#38bdf8]">Node</span>&lt;K, V&gt; &#123; key: K; val: V; prev?: Node&lt;K, V&gt;; next?: Node&lt;K, V&gt;; &#125;
<span class="text-[#94a3b8]">2 </span>
<span class="text-[#94a3b8]">3 </span><span class="text-[#c084fc]">export class</span> <span class="text-[#f59e0b]">LRUCache</span>&lt;K, V&gt; &#123;
<span class="text-[#94a3b8]">4 </span>  <span class="text-[#c084fc]">private</span> map = <span class="text-[#c084fc]">new</span> <span class="text-[#38bdf8]">Map</span>&lt;K, Node&lt;K, V&gt;&gt;();
<span class="text-[#94a3b8]">5 </span>  <span class="text-[#c084fc]">private</span> head: Node&lt;K, V&gt;;
<span class="text-[#94a3b8]">6 </span>  <span class="text-[#c084fc]">private</span> tail: Node&lt;K, V&gt;;
<span class="text-[#94a3b8]">7 </span>
<span class="text-[#94a3b8]">8 </span>  <span class="text-[#38bdf8]">get</span>(key: K): V | <span class="text-[#c084fc]">undefined</span> &#123;
<span class="text-[#94a3b8]">9 </span>    <span class="text-[#c084fc]">const</span> node = <span class="text-[#c084fc]">this</span>.map.get(key);
<span class="text-[#94a3b8]">10</span>    <span class="text-[#c084fc]">if</span> (!node) <span class="text-[#c084fc]">return undefined</span>;
<span class="text-[#94a3b8]">11</span>    <span class="text-[#c084fc]">this</span>.moveToHead(node);
<span class="text-[#94a3b8]">12</span>    <span class="text-[#c084fc]">return</span> node.val;
<span class="text-[#94a3b8]">13</span>  &#125;
<span class="text-[#94a3b8]">14</span>
<span class="text-[#94a3b8]">15</span>  <span class="text-[#38bdf8]">put</span>(key: K, val: V): <span class="text-[#c084fc]">void</span> &#123;
<span class="text-[#94a3b8]">16</span>    <span class="text-[#34d399]">// Evict least recently used when capacity reached</span>
<span class="text-[#94a3b8]">17</span>    <span class="text-[#c084fc]">if</span> (<span class="text-[#c084fc]">this</span>.map.has(key)) <span class="text-[#c084fc]">this</span>.remove(<span class="text-[#c084fc]">this</span>.map.get(key)!);
<span class="text-[#94a3b8]">18</span>    <span class="text-[#c084fc]">const</span> node = &#123; key, val &#125;;
<span class="text-[#94a3b8]">19</span>    <span class="text-[#c084fc]">this</span>.insertHead(node);
<span class="text-[#94a3b8]">20</span>  &#125;
<span class="text-[#94a3b8]">21</span>&#125;</code></pre>
          </div>

          <!-- Bottom execution status (Zero fake metrics) -->
          <div
            class="mt-4 pt-3 border-t border-[#1e293b] flex items-center justify-between text-[11px] text-[#94a3b8]"
          >
            <div class="flex items-center gap-2">
              <span class="w-2 h-2 rounded-full bg-[#10b981]"></span>
              <span>Isolated Sandbox Runtime &bull; Container Active</span>
            </div>
            <span>Collaborative Workspace</span>
          </div>
        </div>

        <!-- Right: Co-Pilot Panel & Human Decision Gate (5 cols) -->
        <div
          class="lg:col-span-5 p-4 sm:p-5 bg-[var(--surface-card)] flex flex-col justify-between space-y-4"
        >
          <div class="space-y-4">
            <!-- Co-Pilot Header -->
            <div class="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <div class="flex items-center gap-2">
                <span class="text-[var(--ai)] font-bold text-sm">✦ AI Co-Pilot</span>
                <span
                  class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--ai)]"
                >
                  Technical Probe
                </span>
              </div>
              <span class="text-[11px] text-[var(--text-muted)] font-mono">Real-time Stream</span>
            </div>

            <!-- Co-Pilot Suggestion Stream -->
            <div
              class="p-3.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)] space-y-2"
            >
              <div class="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                <span class="font-mono uppercase font-semibold text-[var(--ai)]">
                  Architectural Probe
                </span>
                <span>Advisory Suggestion</span>
              </div>

              <app-streaming-text
                [text]="suggestionText"
                [cadenceMs]="35"
                fontFamily="sans"
                [autoStart]="streamActive()"
              ></app-streaming-text>
            </div>

            <!-- Advisory Integrity Signal (Non-blocking) -->
            <div
              class="p-3 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border)] flex items-start gap-2.5"
            >
              <svg
                class="w-4 h-4 text-[#f59e0b] shrink-0 mt-0.5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                ></path>
              </svg>
              <div class="text-[11px] space-y-0.5">
                <span class="font-bold text-[var(--text-primary)]">
                  Advisory Integrity Signal
                </span>
                <p class="text-[var(--text-secondary)] leading-relaxed">
                  Focus change detected for official documentation reference. Advisory signal only;
                  never automated rejection.
                </p>
              </div>
            </div>
          </div>

          <!-- Human Interviewer Decision Gate -->
          <div class="pt-3 border-t border-[var(--border)] space-y-2">
            <div class="flex items-center justify-between text-[11px]">
              <span class="font-medium text-[var(--text-secondary)]"
                >Human-in-the-Loop Authority:</span
              >
              <span class="font-mono text-[var(--primary)] font-bold">
                {{ questionApproved() ? 'VERDICT CONFIRMED' : 'AWAITING APPROVAL' }}
              </span>
            </div>

            <button
              type="button"
              class="w-full py-2.5 px-4 rounded-lg font-medium text-xs flex items-center justify-center gap-2 transition-all min-h-[44px] cursor-pointer"
              [class.bg-[var(--primary)]]="!questionApproved()"
              [class.text-[var(--primary-contrast)]]="!questionApproved()"
              [class.bg-[var(--surface-elevated)]]="questionApproved()"
              [class.text-[var(--success)]]="questionApproved()"
              [class.border]="questionApproved()"
              [class.border-[var(--border)]]="questionApproved()"
              (click)="triggerApproval()"
              aria-label="Approve AI question suggestion"
            >
              @if (questionApproved()) {
                <svg
                  class="w-4 h-4 text-[var(--success)]"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M5 13l4 4L19 7"
                  ></path>
                </svg>
                <span>Approved &bull; Dispatched to Candidate</span>
              } @else {
                <svg
                  class="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M5 13l4 4L19 7"
                  ></path>
                </svg>
                <span>Approve Suggestion (Human Sign-off)</span>
              }
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .stroke-ai {
        stroke-dasharray: 20;
        stroke-dashoffset: 20;
        animation: drawAi 0.45s cubic-bezier(0.16, 1, 0.3, 1) forwards;
      }
      .stroke-human {
        stroke-dasharray: 32;
        stroke-dashoffset: 32;
        animation: drawHuman 0.45s cubic-bezier(0.16, 1, 0.3, 1) 0.45s forwards;
      }
      @keyframes drawAi {
        to {
          stroke-dashoffset: 0;
        }
      }
      @keyframes drawHuman {
        to {
          stroke-dashoffset: 0;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .stroke-ai,
        .stroke-human {
          animation: none !important;
          stroke-dashoffset: 0;
        }
      }
    `,
  ],
})
export class InterviewSimulationComponent implements OnDestroy {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly el = inject(ElementRef);
  private readonly motionService = inject(MotionService);

  readonly isPlaying = signal<boolean>(true);
  readonly questionApproved = signal<boolean>(false);
  readonly streamActive = signal<boolean>(false);

  readonly suggestionText =
    'Candidate verified O(1) hash map lookups. Probe next architectural constraint: "How does your eviction strategy handle concurrent write lock contention under cache stampedes?"';

  private observer: IntersectionObserver | null = null;
  private loopTimer: any = null;
  private resetTimeout: any = null;

  constructor() {
    afterNextRender(() => {
      if (isPlatformBrowser(this.platformId)) {
        if (this.motionService.isReduced()) {
          this.isPlaying.set(false);
          this.streamActive.set(true);
          return;
        }

        this.observer = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (!entry.isIntersecting) {
                this.isPlaying.set(false);
              } else if (!this.motionService.isReduced()) {
                this.isPlaying.set(true);
                this.streamActive.set(true);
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
      this.streamActive.set(true);
      this.startLoop();
    } else {
      this.clearTimers();
    }
  }

  triggerApproval(): void {
    if (this.questionApproved()) return;
    this.questionApproved.set(true);

    // If reduced motion, leave approved or reset after delay
    if (this.motionService.isReduced()) return;

    // Reset after 900ms animation + 1200ms hold time
    this.resetTimeout = setTimeout(() => {
      this.questionApproved.set(false);
    }, 2100);
  }

  private startLoop(): void {
    this.clearTimers();
    if (!isPlatformBrowser(this.platformId)) return;

    // Trigger initial streaming
    this.streamActive.set(true);

    // Run cycle every 7.5 seconds
    this.loopTimer = setInterval(() => {
      if (this.isPlaying() && !this.motionService.isReduced()) {
        this.triggerApproval();
      }
    }, 7500);
  }

  private clearTimers(): void {
    if (this.loopTimer) clearInterval(this.loopTimer);
    if (this.resetTimeout) clearTimeout(this.resetTimeout);
  }

  ngOnDestroy(): void {
    if (this.observer) this.observer.disconnect();
    this.clearTimers();
  }
}
