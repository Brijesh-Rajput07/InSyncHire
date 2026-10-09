import { Injectable, signal, inject, PLATFORM_ID, effect } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export type MotionPreference = 'system' | 'reduced' | 'full';

@Injectable({
  providedIn: 'root',
})
export class MotionService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly storageKey = 'insynchire_motion_pref';

  readonly preference = signal<MotionPreference>('system');
  readonly isReduced = signal<boolean>(false);

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      const saved = localStorage.getItem(this.storageKey) as MotionPreference | null;
      if (saved && (saved === 'system' || saved === 'reduced' || saved === 'full')) {
        this.preference.set(saved);
      }

      this.updateState();

      // Listen for OS changes
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      mq.addEventListener('change', () => {
        if (this.preference() === 'system') {
          this.updateState();
        }
      });
    }

    effect(() => {
      const reduced = this.isReduced();
      if (isPlatformBrowser(this.platformId)) {
        if (reduced) {
          document.documentElement.setAttribute('data-reduced-motion', 'true');
        } else {
          document.documentElement.removeAttribute('data-reduced-motion');
        }
      }
    });
  }

  setPreference(pref: MotionPreference): void {
    this.preference.set(pref);
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem(this.storageKey, pref);
    }
    this.updateState();
  }

  toggleReducedMotion(): void {
    if (this.isReduced()) {
      this.setPreference('full');
    } else {
      this.setPreference('reduced');
    }
  }

  private updateState(): void {
    if (!isPlatformBrowser(this.platformId)) {
      this.isReduced.set(false);
      return;
    }

    const pref = this.preference();
    if (pref === 'reduced') {
      this.isReduced.set(true);
    } else if (pref === 'full') {
      this.isReduced.set(false);
    } else {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.isReduced.set(mq.matches);
    }
  }
}
