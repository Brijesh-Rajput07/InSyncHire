import { Injectable, signal, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export interface CookiePreferences {
  essential: boolean; // strictly true, cannot be disabled
  analytics: boolean; // false, no trackers present
  marketing: boolean; // false, no trackers present
  acknowledgedAt?: string;
}

@Injectable({
  providedIn: 'root',
})
export class CookieConsentService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly storageKey = 'insynchire_cookie_consent';

  readonly hasConsented = signal<boolean>(true); // default true for SSR to avoid layout shift
  readonly showPreferencesModal = signal<boolean>(false);
  readonly preferences = signal<CookiePreferences>({
    essential: true,
    analytics: false,
    marketing: false,
  });

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      const stored = localStorage.getItem(this.storageKey);
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          this.preferences.set(parsed);
          this.hasConsented.set(true);
        } catch {
          this.hasConsented.set(false);
        }
      } else {
        this.hasConsented.set(false);
      }
    }
  }

  acknowledge(): void {
    const updated: CookiePreferences = {
      essential: true,
      analytics: false,
      marketing: false,
      acknowledgedAt: new Date().toISOString(),
    };
    this.preferences.set(updated);
    this.hasConsented.set(true);
    this.save(updated);
  }

  savePreferences(_prefs: Partial<CookiePreferences>): void {
    const updated: CookiePreferences = {
      essential: true,
      analytics: false, // always false as platform uses no marketing or third-party trackers
      marketing: false,
      acknowledgedAt: new Date().toISOString(),
    };
    this.preferences.set(updated);
    this.hasConsented.set(true);
    this.showPreferencesModal.set(false);
    this.save(updated);
  }

  openPreferences(): void {
    this.showPreferencesModal.set(true);
  }

  closePreferences(): void {
    this.showPreferencesModal.set(false);
  }

  private save(prefs: CookiePreferences): void {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem(this.storageKey, JSON.stringify(prefs));
    }
  }
}
