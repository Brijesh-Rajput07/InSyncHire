import {
  Component,
  input,
  output,
  signal,
  effect,
  computed,
  inject,
  PLATFORM_ID,
  OnDestroy,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';

@Component({
  selector: 'app-streaming-text',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="relative leading-relaxed transition-colors select-text"
      [class]="fontClass()"
      [attr.aria-busy]="isStreaming()"
    >
      <!-- Rendered Streamed Content -->
      <span class="whitespace-pre-wrap break-words">{{ displayedText() }}</span>

      <!-- Blinking Cursor Caret on Active Stream -->
      @if (isStreaming() && showCursor()) {
        <span class="cursor-caret ml-0.5" aria-hidden="true"></span>
      }
    </div>
  `,
})
export class StreamingTextComponent implements OnDestroy {
  private readonly platformId = inject(PLATFORM_ID);

  text = input<string>('');
  cadenceMs = input<number>(115); // Default: Slow & Calm (115ms) per user preference
  speed = input<number | null>(null);
  fontFamily = input<'serif' | 'sans' | 'mono'>('serif'); // Editorial Serif default
  autoStart = input<boolean>(true);
  showCursor = input<boolean>(true);

  streamComplete = output<void>();

  displayedText = signal<string>('');
  isStreaming = signal<boolean>(false);

  private timeoutHandle: any = null;
  private currentIndex = 0;

  fontClass = computed(() => {
    switch (this.fontFamily()) {
      case 'serif':
        return 'font-serif text-[var(--text-primary)] text-base md:text-lg';
      case 'mono':
        return 'font-mono text-[var(--text-primary)] text-sm';
      default:
        return 'font-sans text-[var(--text-primary)] text-base';
    }
  });

  constructor() {
    effect(() => {
      const fullText = this.text();
      if (!isPlatformBrowser(this.platformId)) {
        this.displayedText.set(fullText);
        return;
      }

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        this.displayedText.set(fullText);
        this.isStreaming.set(false);
        this.streamComplete.emit();
        return;
      }

      if (this.autoStart()) {
        if (typeof requestIdleCallback !== 'undefined') {
          requestIdleCallback(() => this.startStream(fullText), { timeout: 2500 });
        } else {
          setTimeout(() => this.startStream(fullText), 1500);
        }
      } else {
        this.displayedText.set(fullText);
      }
    });
  }

  startStream(targetText: string): void {
    this.stopStream();
    this.currentIndex = 0;
    this.displayedText.set('');
    this.isStreaming.set(true);

    if (!targetText) {
      this.isStreaming.set(false);
      this.streamComplete.emit();
      return;
    }

    this.tick(targetText);
  }

  replay(): void {
    this.startStream(this.text());
  }

  effectiveCadence = computed(() => this.speed() ?? this.cadenceMs());

  private tick(targetText: string): void {
    if (this.currentIndex < targetText.length) {
      this.currentIndex++;
      this.displayedText.set(targetText.substring(0, this.currentIndex));

      const delay = this.effectiveCadence();
      this.timeoutHandle = setTimeout(() => {
        this.tick(targetText);
      }, delay);
    } else {
      this.isStreaming.set(false);
      this.streamComplete.emit();
    }
  }

  private stopStream(): void {
    if (this.timeoutHandle) {
      clearTimeout(this.timeoutHandle);
      this.timeoutHandle = null;
    }
  }

  ngOnDestroy(): void {
    this.stopStream();
  }
}
