import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

test.describe('Permanent Brand Standard — Single Source of Truth Logo Mark Assertion', () => {
  const markSvgPath = path.resolve(__dirname, '../public/brand/mark.svg');
  const markSvgContent = fs.readFileSync(markSvgPath, 'utf-8');

  // Permanent approved Hexagonal Code Prism paths from public/brand/mark.svg
  const expectedPaths = [
    'M 12 23 L 12 17 L 32 6 L 52 17 L 52 23',
    'M 12 41 L 12 47 L 32 58 L 52 47 L 52 41',
    'M 25 22.5 L 10.5 32 L 25 41.5',
    'M 39 22.5 L 53.5 32 L 39 41.5',
  ];

  test('public/brand/mark.svg contains permanent hexagon code prism paths and AI node', () => {
    for (const d of expectedPaths) {
      expect(markSvgContent).toContain(d);
    }
    expect(markSvgContent).toContain('cx="32" cy="32" r="5"');
  });

  test('asserts all rendered logos across Header, Footer, Drawer and App Shell match canonical source', async ({
    page,
  }) => {
    const assertHexagonMark = async (markLocator: ReturnType<typeof page.locator>) => {
      await expect(markLocator).toBeVisible();
      const paths = await markLocator
        .locator('path.human')
        .evaluateAll((els) => els.map((el) => el.getAttribute('d')?.trim()));
      expect(paths).toEqual(expectedPaths);
      const ai = await markLocator.locator('circle.ai').evaluate((el) => ({
        cx: el.getAttribute('cx'),
        cy: el.getAttribute('cy'),
        r: el.getAttribute('r'),
      }));
      expect(ai).toEqual({ cx: '32', cy: '32', r: '5' });
    };

    // 1. Check Header and Footer on desktop
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await assertHexagonMark(page.locator('header app-logo svg.mark'));
    await assertHexagonMark(page.locator('footer app-logo svg.mark').first());

    // 2. Mobile Drawer logo
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await page.locator('#mobile-menu-trigger').click();
    await page.waitForTimeout(200);
    await assertHexagonMark(page.locator('#mobile-drawer app-logo svg.mark'));

    // 3. App Shell logo (/dev/app-shell)
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/dev/app-shell');
    await page.waitForLoadState('networkidle');

    const shellMark = page
      .locator(
        'aside app-logo svg.mark, [data-testid="app-shell-sidebar"] app-logo svg.mark, app-shell app-logo svg.mark',
      )
      .first();
    await assertHexagonMark(shellMark);

    console.log(
      '[LOGO-VERIFY] All rendered logos (Header, Footer, Drawer, App Shell) reference permanent Hexagonal Code Prism mark',
    );
  });
});
