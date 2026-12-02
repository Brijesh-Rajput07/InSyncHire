import { test, expect } from '@playwright/test';

test.describe('Router Scroll Restoration (TASK F2.3 Section 1)', () => {
  test('scrolls to bottom of /security, clicks CTA, asserts scrollY === 0 on /contact', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/security');
    await page.waitForLoadState('networkidle');

    // Scroll to the bottom of /security
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(100);

    const scrolledY = await page.evaluate(() => window.scrollY);
    expect(scrolledY).toBeGreaterThan(0);
    console.log(`[SCROLL-TO-TOP] Scrolled to bottom of /security: scrollY=${scrolledY}`);

    // Click the CTA button leading to /contact
    const cta = page.locator('a[href="/contact"]:has-text("Talk to us")').first();
    await expect(cta).toBeVisible();
    await cta.click();

    await page.waitForURL('**/contact');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(200);

    // Wait for navigation and smooth scroll restoration to reach top
    await expect
      .poll(() => page.evaluate(() => window.scrollY), { timeout: 3000 })
      .toBe(0);
    const contactScrollY = await page.evaluate(() => window.scrollY);
    console.log(`[SCROLL-TO-TOP] Navigated to /contact: scrollY=${contactScrollY}`);
    expect(contactScrollY).toBe(0);
  });
});
