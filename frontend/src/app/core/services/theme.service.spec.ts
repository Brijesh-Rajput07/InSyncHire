import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { ThemeService, AVAILABLE_THEMES } from './theme.service';

describe('ThemeService', () => {
  let service: ThemeService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), ThemeService],
    });
    service = TestBed.inject(ThemeService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should be created and have all 6 themes defined', () => {
    expect(service).toBeTruthy();
    expect(AVAILABLE_THEMES.length).toBe(6);
    const themeIds = AVAILABLE_THEMES.map((t) => t.id);
    expect(themeIds).toEqual([
      'light',
      'dark',
      'midnight',
      'warm-paper',
      'high-contrast',
      'aurora',
    ]);
  });

  it('should update currentTheme signal and apply data-theme attribute on document', () => {
    service.setTheme('midnight');
    expect(service.currentTheme()).toBe('midnight');
    expect(document.documentElement.getAttribute('data-theme')).toBe('midnight');
    expect(localStorage.getItem('insynchire_theme')).toBe('midnight');

    service.setTheme('warm-paper');
    expect(service.currentTheme()).toBe('warm-paper');
    expect(document.documentElement.getAttribute('data-theme')).toBe('warm-paper');
    expect(localStorage.getItem('insynchire_theme')).toBe('warm-paper');
  });

  it('should persist theme to localStorage across re-instantiation', () => {
    service.setTheme('aurora');
    expect(localStorage.getItem('insynchire_theme')).toBe('aurora');

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), ThemeService],
    });
    const newService = TestBed.inject(ThemeService);
    expect(newService.currentTheme()).toBe('aurora');
    expect(document.documentElement.getAttribute('data-theme')).toBe('aurora');
  });

  it('should cycle through all 6 themes sequentially', () => {
    service.setTheme('light');
    expect(service.currentTheme()).toBe('light');

    service.cycleTheme();
    expect(service.currentTheme()).toBe('dark');

    service.cycleTheme();
    expect(service.currentTheme()).toBe('midnight');

    service.cycleTheme();
    expect(service.currentTheme()).toBe('warm-paper');

    service.cycleTheme();
    expect(service.currentTheme()).toBe('high-contrast');

    service.cycleTheme();
    expect(service.currentTheme()).toBe('aurora');

    service.cycleTheme();
    expect(service.currentTheme()).toBe('light');
  });
});
