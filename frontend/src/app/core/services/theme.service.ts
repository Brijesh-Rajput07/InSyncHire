import { Injectable, inject, signal, computed, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export type AppTheme = 'light' | 'dark' | 'midnight' | 'warm-paper' | 'high-contrast' | 'aurora';

export interface ThemeMeta {
  id: AppTheme;
  name: string;
  tagline: string;
  isDark: boolean;
  accentColor: string;
}

export const AVAILABLE_THEMES: ThemeMeta[] = [
  {
    id: 'light',
    name: 'Editorial Light',
    tagline: 'Crisp paper white with deep charcoal ink and neutral borders',
    isDark: false,
    accentColor: '#1e3a5f',
  },
  {
    id: 'dark',
    name: 'Executive Dark',
    tagline: 'Default deep slate graphite with cobalt primary and soft cool-white text',
    isDark: true,
    accentColor: '#4f9cf9',
  },
  {
    id: 'midnight',
    name: 'OLED Midnight',
    tagline: 'Pure pitch black with electric cyan and purple accents',
    isDark: true,
    accentColor: '#00e5ff',
  },
  {
    id: 'warm-paper',
    name: 'Warm Parchment',
    tagline: 'Literary cream with warm sepia ink and terracotta accents',
    isDark: false,
    accentColor: '#8a4623',
  },
  {
    id: 'high-contrast',
    name: 'High Contrast',
    tagline: 'Maximum 7:1+ contrast black and white with vivid highlights',
    isDark: true,
    accentColor: '#ffff00',
  },
  {
    id: 'aurora',
    name: 'Cosmic Aurora',
    tagline: 'Deep cosmic indigo with glowing celestial cyan and violet',
    isDark: true,
    accentColor: '#38bdf8',
  },
];

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly storageKey = 'insynchire_theme';

  // Signal storing current active theme (default: 'dark')
  readonly currentTheme = signal<AppTheme>('dark');
  readonly themes = AVAILABLE_THEMES;

  readonly activeThemeMeta = computed(() => {
    const cur = this.currentTheme();
    return this.themes.find((t) => t.id === cur) ?? this.themes[0];
  });

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      const savedTheme = localStorage.getItem(this.storageKey) as AppTheme | null;
      if (savedTheme && this.themes.some((t) => t.id === savedTheme)) {
        this.setTheme(savedTheme, false);
      } else {
        const prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
        this.setTheme(prefersLight ? 'light' : 'dark', false);
      }
    }
  }

  setTheme(theme: AppTheme, persist = true): void {
    this.currentTheme.set(theme);

    if (isPlatformBrowser(this.platformId)) {
      document.documentElement.setAttribute('data-theme', theme);
      if (persist) {
        try {
          localStorage.setItem(this.storageKey, theme);
        } catch {
          // Ignore localStorage errors (e.g. private browsing storage quota)
        }
      }
    }
  }

  cycleTheme(): void {
    const currentIndex = this.themes.findIndex((t) => t.id === this.currentTheme());
    const nextIndex = (currentIndex + 1) % this.themes.length;
    this.setTheme(this.themes[nextIndex].id);
  }
}
