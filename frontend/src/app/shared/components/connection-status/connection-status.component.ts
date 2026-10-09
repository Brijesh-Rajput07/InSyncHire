import {
  Component,
  input,
  output,
  signal,
  computed,
  inject,
  PLATFORM_ID,
  OnInit,
  OnDestroy,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';

export type ConnectionState = 'connected' | 'reconnecting' | 'disconnected' | 'offline';

@Component({
  selector: 'app-connection-status',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-mono transition-all font-medium select-none shadow-sm"
      [class]="pillClasses()"
      role="status"
      aria-live="polite"
    >
      <!-- Dot indicator -->
      <span class="relative flex h-2 w-2">
        @if (effectiveState() === 'connected') {
          <span
            class="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--success)] opacity-75"
          ></span>
          <span class="relative inline-flex rounded-full h-2 w-2 bg-[var(--success)]"></span>
        } @else if (effectiveState() === 'reconnecting') {
          <span
            class="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--warning)] opacity-75"
          ></span>
          <span class="relative inline-flex rounded-full h-2 w-2 bg-[var(--warning)]"></span>
        } @else {
          <span class="relative inline-flex rounded-full h-2 w-2 bg-[var(--danger)]"></span>
        }
      </span>

      <!-- Status label text -->
      <span>{{ labelText() }}</span>

      <!-- Retry Action Button for Disconnected state -->
      @if (effectiveState() === 'disconnected' || effectiveState() === 'offline') {
        <button
          type="button"
          class="ml-1 text-[11px] underline hover:opacity-80 focus:outline-none min-h-[30px] flex items-center"
          (click)="handleRetry()"
        >
          Retry
        </button>
      }
    </div>
  `,
})
export class ConnectionStatusComponent implements OnInit, OnDestroy {
  private readonly platformId = inject(PLATFORM_ID);

  state = input<ConnectionState>('connected');
  reconnectCountdown = input<number>(0);
  customLabel = input<string>('');

  retry = output<void>();

  isBrowserOnline = signal<boolean>(true);

  private onlineListener?: () => void;
  private offlineListener?: () => void;

  effectiveState = computed<ConnectionState>(() => {
    if (!this.isBrowserOnline()) return 'offline';
    return this.state();
  });

  labelText = computed(() => {
    if (this.customLabel()) return this.customLabel();

    switch (this.effectiveState()) {
      case 'connected':
        return 'Relay Connected';
      case 'reconnecting':
        return this.reconnectCountdown() > 0
          ? `Reconnecting in ${this.reconnectCountdown()}s`
          : 'Reconnecting...';
      case 'disconnected':
        return 'Session Disconnected';
      case 'offline':
        return 'Network Offline';
    }
  });

  pillClasses = computed(() => {
    switch (this.effectiveState()) {
      case 'connected':
        return 'bg-[var(--surface-card)] border-[var(--border)] text-[var(--text-secondary)]';
      case 'reconnecting':
        return 'bg-[var(--surface-elevated)] border-[var(--warning)] text-[var(--warning)]';
      case 'disconnected':
      case 'offline':
        return 'bg-[var(--surface-elevated)] border-[var(--danger)] text-[var(--danger)]';
    }
  });

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.isBrowserOnline.set(navigator.onLine);

      this.onlineListener = () => this.isBrowserOnline.set(true);
      this.offlineListener = () => this.isBrowserOnline.set(false);

      window.addEventListener('online', this.onlineListener);
      window.addEventListener('offline', this.offlineListener);
    }
  }

  handleRetry(): void {
    this.retry.emit();
  }

  ngOnDestroy(): void {
    if (isPlatformBrowser(this.platformId)) {
      if (this.onlineListener) window.removeEventListener('online', this.onlineListener);
      if (this.offlineListener) window.removeEventListener('offline', this.offlineListener);
    }
  }
}
