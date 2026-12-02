import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

const ARTIFACTS_DIR =
  'C:/Users/brajput/.gemini/antigravity-cli/brain/eee4772c-f0fd-4837-9ace-6720f03b20ea';
const SCREENSHOTS_DIR = path.join(__dirname, 'screenshots');

function assertNonUniformPixels(buffer: Buffer, fileName: string): void {
  expect(buffer.length, `${fileName} size must be non-trivial`).toBeGreaterThan(2000);
  // Verify that the PNG has visual variation (entropy)
  const sample = buffer.subarray(50, Math.min(buffer.length, 2000));
  const uniqueBytes = new Set(sample).size;
  expect(uniqueBytes, `${fileName} must not have uniform blank pixels`).toBeGreaterThan(15);
}

function savePng(fileName: string, buffer: Buffer): void {
  assertNonUniformPixels(buffer, fileName);

  if (!fs.existsSync(SCREENSHOTS_DIR)) {
    fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
  }
  const e2ePath = path.join(SCREENSHOTS_DIR, fileName);
  fs.writeFileSync(e2ePath, buffer);

  if (fs.existsSync(ARTIFACTS_DIR)) {
    const artPath = path.join(ARTIFACTS_DIR, fileName);
    fs.writeFileSync(artPath, buffer);
  }
}

test.describe('Task F2.4 Section 7 — Visual Polish Evidence Capture Suite', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeAll(() => {
    if (fs.existsSync(SCREENSHOTS_DIR)) {
      for (const file of fs.readdirSync(SCREENSHOTS_DIR)) {
        if (file.endsWith('.png')) {
          fs.unlinkSync(path.join(SCREENSHOTS_DIR, file));
        }
      }
    }
  });

  test('Capture Home viewports at 1440x900, 1920x1080 (dark and light), and 375x812', async ({
    page,
  }) => {
    // 1440x900 and 1920x1080 (both dark and light)
    for (const vp of [
      { name: '1440x900', width: 1440, height: 900 },
      { name: '1920x1080', width: 1920, height: 1080 },
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      for (const theme of ['dark', 'light']) {
        await page.goto('/');
        await page.waitForLoadState('networkidle');
        await page.evaluate((th) => {
          document.documentElement.setAttribute('data-theme', th);
        }, theme);
        await page.waitForTimeout(300);

        const png = await page.screenshot({ fullPage: false });
        savePng(`home-${vp.name}-${theme}.png`, png);
      }
    }

    // 375x812 (dark and light)
    await page.setViewportSize({ width: 375, height: 812 });
    for (const theme of ['dark', 'light']) {
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      await page.evaluate((th) => {
        document.documentElement.setAttribute('data-theme', th);
      }, theme);
      await page.waitForTimeout(300);
      const mobileHomePng = await page.screenshot({ fullPage: false });
      savePng(`home-375x812-${theme}.png`, mobileHomePng);
    }
  });

  test('Capture 1440x900 & 1920x1080: features (all four tabs), security, pricing, about, contact, footer close-up', async ({
    page,
  }) => {
    const viewports = [
      { name: '1440x900', width: 1440, height: 900 },
      { name: '1920x1080', width: 1920, height: 1080 },
    ];

    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // Features all four tabs
      const tabs = ['rounds', 'ai-assist', 'guardrails', 'review'];
      for (const tab of tabs) {
        await page.goto(`/features#${tab}`);
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(200);

        const tabBtn = page.locator(`#tab-btn-${tab}`);
        if (await tabBtn.isVisible()) {
          await tabBtn.click();
          await page.waitForTimeout(250);
        }

        const png = await page.screenshot({ fullPage: false });
        savePng(`features-tab-${tab}-${vp.name}.png`, png);
      }

      // Other pages: security, pricing, about, contact
      const pages = ['security', 'pricing', 'about', 'contact'];
      for (const pg of pages) {
        await page.goto(`/${pg}`);
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(250);

        const png = await page.screenshot({ fullPage: false });
        savePng(`${pg}-${vp.name}.png`, png);
      }

      // Footer close-up
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(200);
      const footer = page.locator('footer');
      await expect(footer).toBeVisible();
      const footerPng = await footer.screenshot();
      savePng(`footer-closeup-${vp.name === '1440x900' ? '1440' : '1920'}.png`, footerPng);

      // Opened theme picker popover above footer on 1440x900
      if (vp.name === '1440x900') {
        const themeBtn = page.locator(
          '[data-testid="footer-theme-picker"] [data-testid="theme-picker-button"]',
        );
        await themeBtn.scrollIntoViewIfNeeded();
        await themeBtn.click();
        await page.waitForTimeout(200);
        const openMenu = page.locator('[data-testid="footer-theme-picker"] [role="menu"]');
        await expect(openMenu).toBeVisible();
        const themeMenuPng = await page.screenshot({ fullPage: false });
        savePng('footer-theme-menu-1440.png', themeMenuPng);
      }
    }
  });

  test('Capture 375x812: pricing, footer close-up', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });

    // Pricing
    await page.goto('/pricing');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(250);
    const pricing375 = await page.screenshot({ fullPage: false });
    savePng('pricing-375x812.png', pricing375);

    // Footer close-up at 375
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(200);
    const footer = page.locator('footer');
    await expect(footer).toBeVisible();
    const footer375 = await footer.screenshot();
    savePng('footer-closeup-375.png', footer375);
  });

  test('Capture header logo at 4x zoom', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Capture full unclipped header logo scaled 4x without overlapping sibling nav links
    const headerLogo = page.locator('header a[aria-label="InSyncHire home"] app-logo');
    await expect(headerLogo).toBeVisible();

    await page.evaluate(() => {
      const header = document.querySelector('header#app-header') as HTMLElement;
      const nav = header?.querySelector('nav') as HTMLElement;
      const rightActions = header?.querySelector('div.flex.items-center.gap-3') as HTMLElement;
      const logoLink = document.querySelector(
        'header a[aria-label="InSyncHire home"]',
      ) as HTMLElement;
      const logo = logoLink?.querySelector('app-logo') as HTMLElement;
      if (nav) nav.style.display = 'none';
      if (rightActions) rightActions.style.display = 'none';
      if (header && logoLink && logo) {
        header.style.height = 'auto';
        header.style.minHeight = '180px';
        header.style.overflow = 'visible';
        logoLink.style.overflow = 'visible';
        logo.style.transform = 'scale(4)';
        logo.style.transformOrigin = 'top left';
        logo.style.margin = '28px 0 96px 24px';
        logo.style.display = 'inline-block';
      }
    });
    await page.waitForTimeout(200);

    const headerZoomPng = await page.screenshot({
      clip: { x: 140, y: 0, width: 760, height: 185 },
    });
    savePng('header-logo-4x.png', headerZoomPng);
  });
});
