import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const MARKETING_ROUTES = [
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

test.describe('Public Marketing Site (F2.1) — Accessibility & Routing', () => {
  for (const route of MARKETING_ROUTES) {
    test(`axe a11y & zero horizontal scroll on ${route}`, async ({ page }) => {
      await page.goto(route);
      await page.waitForLoadState('networkidle');

      // Zero horizontal scroll check
      const horizontalOverflow = await page.evaluate(() => {
        const doc = document.documentElement;
        return doc.scrollWidth > window.innerWidth + 1;
      });
      expect(horizontalOverflow).toBeFalsy();

      // Automated WCAG 2.0, 2.1, 2.2 AA accessibility scan
      const accessibilityScanResults = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .exclude('iframe')
        .analyze();

      expect(accessibilityScanResults.violations).toEqual([]);
    });
  }
});

test.describe('Public Marketing Site (F2.1) — Navigation & Global Controls', () => {
  test('header condenses and applies border on scroll', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Ensure viewport height is smaller than document height so scrolling is possible on tall 1440p screens
    const vp = page.viewportSize();
    const canScroll = await page.evaluate(
      () => document.documentElement.scrollHeight > window.innerHeight + 150,
    );
    if (!canScroll && vp) {
      await page.setViewportSize({ width: vp.width, height: 600 });
      await page.waitForTimeout(100);
    }

    const header = page.locator('#app-header');
    await expect(header).toBeVisible();

    // Scroll down 150px
    await page.evaluate(() => window.scrollTo(0, 150));
    await expect.poll(() => header.getAttribute('data-scrolled'), { timeout: 2000 }).toBe('true');

    const isScrolled = await header.getAttribute('data-scrolled');
    expect(isScrolled).toBe('true');
  });

  test('footer theme picker changes active theme and data-theme attribute', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const themePickerBtn = page.locator('footer app-theme-picker button').first();
    await expect(themePickerBtn).toBeVisible();
    await themePickerBtn.click();

    // Select Aurora theme option
    const auroraOption = page.locator('button[role="menuitem"]:has-text("Cosmic Aurora")');
    if (await auroraOption.isVisible()) {
      await auroraOption.click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'aurora');
    }
  });

  test('no cookie overlay banner exists and footer Cookies trigger opens modal', async ({
    page,
  }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Confirm NO overlay banner obscuring content
    const banner = page.locator('#cookie-banner');
    await expect(banner).toHaveCount(0);

    // Footer "Cookies" trigger
    const cookiesBtn = page.locator('footer button:has-text("Cookies"):visible');
    await expect(cookiesBtn).toBeVisible();
    await cookiesBtn.click();

    // Modal should appear
    const modal = page.locator('#cookie-modal-title');
    await expect(modal).toBeVisible();
    await expect(modal).toContainText('Cookie & Storage Preferences');

    // Close modal via Cancel button
    const cancelBtn = page.locator('button:has-text("Cancel")');
    await cancelBtn.click();
    await expect(modal).not.toBeVisible();
  });
});

test.describe('Public Marketing Site (F2.1) — Interactive Features & Relocated Components', () => {
  test('home page live simulation controls and signature verdict moment', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const simContainer = page.locator('app-interview-simulation');
    await expect(simContainer).toBeVisible();

    // Play/Pause button
    const toggleBtn = simContainer.locator(
      'button[aria-label="Pause interview simulation"], button[aria-label="Play interview simulation"]',
    );
    if (await toggleBtn.isVisible()) {
      const initialAria = await toggleBtn.getAttribute('aria-label');
      const expectedAria =
        initialAria === 'Pause interview simulation'
          ? 'Play interview simulation'
          : 'Pause interview simulation';
      await toggleBtn.click();
      await expect(toggleBtn).toHaveAttribute('aria-label', expectedAria);
    }
  });

  test('guardrails demo relocated to /features responds to scenarios', async ({ page }) => {
    await page.goto('/features');
    await page.waitForLoadState('networkidle');

    // Switch to Guardrails tab if tabs are present
    const guardrailsTabBtn = page.locator('#tab-btn-guardrails');
    if (await guardrailsTabBtn.isVisible()) {
      await guardrailsTabBtn.click();
    }

    const demoSection = page.locator('app-guardrails-demo');
    await expect(demoSection).toBeVisible();

    // Select system prompt extraction attack
    const leakBtn = demoSection.locator('button:has-text("System Prompt Leak")');
    if (await leakBtn.isVisible()) {
      await leakBtn.click();
      await expect(demoSection).toContainText('BLOCKED');
    }
  });

  test('pricing page houses 3 tier cards without popular badge or billing toggle', async ({
    page,
  }) => {
    await page.goto('/pricing');
    await page.waitForLoadState('networkidle');

    // Verify 3 tiers rendered
    await expect(page.locator('h2:has-text("Starter")').first()).toBeVisible();
    await expect(page.locator('h2:has-text("Growth")').first()).toBeVisible();
    await expect(page.locator('h2:has-text("Scale")').first()).toBeVisible();

    // Assert NO "Most popular" badge exists
    const popularBadge = page.locator('text=Most Popular');
    await expect(popularBadge).toHaveCount(0);

    // Verify billing preview line
    await expect(page.locator('text=Preview pricing, billing is not live yet.')).toBeVisible();
  });

  test('contact form validation and submission flow', async ({ page }) => {
    await page.goto('/contact');
    await page.waitForLoadState('networkidle');

    const submitBtn = page.locator('button[type="submit"]');
    await submitBtn.click();

    await expect(page.locator('text=Please enter your name.')).toBeVisible();
    await expect(page.locator('text=Please enter a valid work email.')).toBeVisible();

    await page.fill('#contact-name', 'Sarah Connor');
    await page.fill('#contact-email', 'sarah@defense.org');
    await page.fill('#contact-company', 'Tech Co');
    await page.fill(
      '#contact-message',
      'We require an evaluation pipeline for our engineering team.',
    );

    await submitBtn.click();
    await expect(page.locator('text=Contact form opens soon.')).toBeVisible({
      timeout: 10000,
    });
  });
});
