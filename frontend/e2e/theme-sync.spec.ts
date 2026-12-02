import { test, expect } from '@playwright/test';

const THEMES = [
  { id: 'dark', name: 'Executive Dark', bg: 'rgb(15, 17, 21)' },
  { id: 'light', name: 'Editorial Light', bg: 'rgb(252, 252, 251)' },
  { id: 'midnight', name: 'OLED Midnight', bg: 'rgb(0, 0, 0)' },
  { id: 'warm-paper', name: 'Warm Parchment', bg: 'rgb(245, 237, 227)' },
  { id: 'high-contrast', name: 'High Contrast', bg: 'rgb(0, 0, 0)' },
  { id: 'aurora', name: 'Cosmic Aurora', bg: 'rgb(10, 11, 22)' },
];

test.describe('Theme Single Source of Truth — Signal, Controls Sync & Persistence', () => {
  for (const th of THEMES) {
    test(`selecting theme '${th.id}' updates all controls, body token, and persists on reload`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1024, height: 768 });
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      // 1. Open footer theme picker and verify menu stays inside viewport bounds
      const footerPicker = page.locator('[data-testid="footer-theme-picker"]');
      const footerButton = footerPicker.locator('[data-testid="theme-picker-button"]');
      await footerButton.scrollIntoViewIfNeeded();
      await footerButton.click();

      const themeMenu = footerPicker.locator('[role="menu"]');
      await expect(themeMenu).toBeVisible();
      const menuBox = await themeMenu.boundingBox();
      expect(menuBox).not.toBeNull();
      const viewport = page.viewportSize();
      expect(menuBox!.x).toBeGreaterThanOrEqual(0);
      expect(menuBox!.x + menuBox!.width).toBeLessThanOrEqual(viewport!.width);
      expect(menuBox!.y).toBeGreaterThanOrEqual(0);
      expect(menuBox!.y + menuBox!.height).toBeLessThanOrEqual(viewport!.height);

      // 2. Click target theme option
      const themeOption = page.locator(`[data-testid="theme-option-${th.id}"]`);
      await themeOption.click();

      // 3. Assert HTML data-theme matches
      await expect(page.locator('html')).toHaveAttribute('data-theme', th.id);

      // 4. Assert Footer Theme Picker displays the active theme name
      const footerLabel = footerPicker.locator('[data-testid="active-theme-label"]');
      await expect(footerLabel).toHaveText(th.name);

      // 5. Open mobile drawer and verify theme picker inside drawer displays the same name
      await page.setViewportSize({ width: 375, height: 667 });
      const menuTrigger = page.locator('#mobile-menu-trigger');
      await menuTrigger.click();
      const drawer = page.locator('#mobile-drawer');
      await expect(drawer).toBeVisible();

      const drawerPicker = drawer.locator('[data-testid="drawer-theme-picker"]');
      const drawerLabel = drawerPicker.locator('[data-testid="active-theme-label"]');
      await expect(drawerLabel).toHaveText(th.name);

      // Close drawer
      const closeBtn = page.locator('#mobile-menu-close');
      await closeBtn.click();
      await expect(drawer).toBeHidden();

      // 6. Assert body background matches theme token
      const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      expect(bodyBg).toBe(th.bg);

      // 7. Assert localStorage persistence
      const saved = await page.evaluate(() => localStorage.getItem('insynchire_theme'));
      expect(saved).toBe(th.id);

      // 8. Reload page and assert persistence
      await page.reload();
      await page.waitForLoadState('networkidle');

      await expect(page.locator('html')).toHaveAttribute('data-theme', th.id);
      const reloadedFooterLabel = page.locator(
        '[data-testid="footer-theme-picker"] [data-testid="active-theme-label"]',
      );
      await expect(reloadedFooterLabel).toHaveText(th.name);

      const reloadedBodyBg = await page.evaluate(
        () => getComputedStyle(document.body).backgroundColor,
      );
      expect(reloadedBodyBg).toBe(th.bg);
    });
  }
});
