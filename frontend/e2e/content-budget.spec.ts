import { test, expect } from '@playwright/test';

const PUBLIC_ROUTES = [
  '/',
  '/features',
  '/security',
  '/pricing',
  '/about',
  '/contact',
  '/privacy',
  '/terms',
  '/cookie-policy',
  '/maintenance',
  '/404',
];

const BANNED_TERMS = [
  'Mock',
  'Gap G',
  'SLA',
  'insynchire_llm',
  'Operational (',
  'ms)',
  'Systems',
  'telemetry',
  'deterministic',
  'objective',
  'anti-bias',
  'cryptographic',
  'zero-data-retention',
  'quarantined',
  'Placeholder',
];

test.describe('Content Budget & Banned Words (TASK F2.3 Section 0)', () => {
  for (const route of PUBLIC_ROUTES) {
    test(`enforces content budget and zero banned words on ${route}`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(route);
      await page.waitForLoadState('networkidle');

      // 1. Check banned terms across all visible text on the page
      const visibleText = await page.evaluate(() => document.body.innerText);
      for (const term of BANNED_TERMS) {
        // Exclude the subagent / test runner environment if any
        const containsBanned = visibleText.toLowerCase().includes(term.toLowerCase());
        expect(
          containsBanned,
          `Route ${route} contains banned term "${term}" in visible text: ${visibleText.substring(0, 300)}...`,
        ).toBeFalsy();
      }

      // 2. H1 word budget: up to 8 words
      const h1Count = await page.locator('h1').count();
      if (h1Count > 0) {
        const h1Text = (await page.locator('h1').first().innerText()).trim();
        const h1Words = h1Text.split(/\s+/).filter(Boolean);
        expect(
          h1Words.length,
          `H1 on ${route} exceeds 8 words (${h1Words.length}): "${h1Text}"`,
        ).toBeLessThanOrEqual(8);
      }

      // 3. Section count budget: Home max 4 sections, other pages max 3 sections
      const sectionsCount = await page.locator('section').count();
      const maxSections = route === '/' ? 4 : 3;
      expect(
        sectionsCount,
        `Route ${route} has ${sectionsCount} sections, maximum allowed is ${maxSections}`,
      ).toBeLessThanOrEqual(maxSections);
    });
  }
});
