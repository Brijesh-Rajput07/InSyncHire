import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const ROLES = [
  {
    role: 'candidate',
    expectedItems: ['My interviews', 'Applications'],
  },
  {
    role: 'recruiter',
    expectedItems: ['Dashboard', 'Jobs', 'Applicants', 'Interviews', 'Team', 'Settings'],
  },
  {
    role: 'interviewer',
    expectedItems: ['Dashboard', 'My interviews'],
  },
  {
    role: 'observer',
    expectedItems: ['My interviews'],
  },
  {
    role: 'system_admin',
    expectedItems: ['Overview', 'Tenants', 'Guardrails', 'Errors', 'Audit'],
  },
];

const VIEWPORTS = [320, 375, 768, 1024, 1440, 2560];

test.describe('App Shell (/dev/app-shell) — Multi-Role & Responsive Architecture', () => {

  test('each role renders exactly its designated navigation items', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/dev/app-shell');
    await page.waitForLoadState('networkidle');

    for (const { role, expectedItems } of ROLES) {
      // Switch role via role button
      const roleBtn = page
        .locator(`button[aria-pressed]:has-text("${role.replace('_', ' ')}")`)
        .first();
      await roleBtn.click();
      await page.waitForTimeout(50);

      // Check current nav items in desktop sidebar
      const navItems = page.locator(
        'nav[aria-label="Application primary navigation"] button[role="menuitem"]',
      );
      const count = await navItems.count();
      expect(count).toBe(expectedItems.length);

      for (let i = 0; i < expectedItems.length; i++) {
        await expect(navItems.nth(i)).toContainText(expectedItems[i]);
      }
    }
  });

  test('sidebar collapse state toggles between 248px and 64px and persists across reload', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/dev/app-shell');
    await page.waitForLoadState('networkidle');

    const sidebar = page.locator('nav[aria-label="Application primary navigation"]');
    const toggleBtn = page.locator(
      'button[aria-label="Collapse sidebar"], button[aria-label="Expand sidebar"]',
    );

    // Initially expanded at 248px
    let box = await sidebar.boundingBox();
    expect(Math.abs(Math.round(box!.width) - 248)).toBeLessThanOrEqual(1);

    // Click collapse
    await toggleBtn.click();
    await page.waitForTimeout(300);
    box = await sidebar.boundingBox();
    expect(Math.abs(Math.round(box!.width) - 64)).toBeLessThanOrEqual(1);

    // Verify localStorage key
    const stored = await page.evaluate(() => localStorage.getItem('insynchire_sidebar_collapsed'));
    expect(stored).toBe('true');

    // Reload and assert state persists
    await page.reload();
    await page.waitForLoadState('networkidle');
    box = await sidebar.boundingBox();
    expect(Math.abs(Math.round(box!.width) - 64)).toBeLessThanOrEqual(1);

    // Expand again
    const expandBtn = page.locator('button[aria-label="Expand sidebar"]');
    await expandBtn.click();
    await page.waitForTimeout(300);
    box = await sidebar.boundingBox();
    expect(Math.abs(Math.round(box!.width) - 248)).toBeLessThanOrEqual(1);
  });

  test('mobile view (<1024px) supports slide-in drawer and bottom tab bar', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/dev/app-shell');
    await page.waitForLoadState('networkidle');

    // Assert bottom tab bar is visible
    const bottomNav = page.locator('nav[aria-label="Mobile bottom navigation"]');
    await expect(bottomNav).toBeVisible();

    // Open hamburger drawer
    const hamburger = page.locator('button[aria-label="Open navigation drawer"]');
    await hamburger.click();

    const drawer = page.locator('div[role="dialog"][aria-label="Mobile navigation drawer"]');
    await expect(drawer).toBeVisible();

    // Press Escape to close
    await page.keyboard.press('Escape');
    await expect(drawer).not.toBeVisible();
  });

  test('axe a11y zero violations on /dev/app-shell', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/dev/app-shell');
    await page.waitForLoadState('networkidle');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .exclude('iframe')
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  for (const width of VIEWPORTS) {
    test(`zero horizontal scroll and single-line top bar at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/dev/app-shell');
      await page.waitForLoadState('networkidle');

      // Zero horizontal scroll
      const overflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > window.innerWidth + 1;
      });
      expect(overflow).toBeFalsy();

      // Top bar height exactly 56px
      const topBar = page.locator('header.sticky');
      const box = await topBar.boundingBox();
      expect(box).not.toBeNull();
      expect(Math.round(box!.height)).toBe(56);
    });
  }
});
