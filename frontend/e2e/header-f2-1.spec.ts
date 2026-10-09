import { test, expect } from '@playwright/test';

const VIEWPORT_WIDTHS = [
  320, 360, 375, 414, 640, 768, 900, 1023, 1024, 1100, 1280, 1440, 1920, 2560,
];

const THEMES = ['light', 'dark', 'midnight', 'warm-paper', 'high-contrast', 'aurora'];

test.describe('F2.1 Public Header — Multi-Viewport & Multi-Theme Rigor', () => {

  for (const width of VIEWPORT_WIDTHS) {
    for (const theme of THEMES) {
      test(`Header at ${width}px on theme '${theme}' obeys sticky, height, single-line, and 0px overflow`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto('/');
        await page.waitForLoadState('networkidle');

        // Apply theme to document
        await page.evaluate((th) => {
          document.documentElement.setAttribute('data-theme', th);
        }, theme);
        await page.waitForTimeout(50);

        const header = page.locator('#app-header');
        await expect(header).toBeVisible();

        // 1. Assert height equals 56px (< 1024px) or 64px (>= 1024px)
        const expectedHeight = width >= 1024 ? 64 : 56;
        const box = await header.boundingBox();
        expect(box).not.toBeNull();
        expect(Math.round(box!.height)).toBe(expectedHeight);

        // 2. Assert no horizontal overflow
        const overflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth > window.innerWidth + 1;
        });
        expect(overflow).toBeFalsy();

        // 3. Assert every header text node has exactly one client rect line
        const textNodeLineCheck = await page.evaluate(() => {
          const hdr = document.getElementById('app-header');
          if (!hdr) return { valid: false, reason: 'Header not found' };

          // Walker over visible text nodes
          const walker = document.createTreeWalker(hdr, NodeFilter.SHOW_TEXT);
          let node: Node | null;
          while ((node = walker.nextNode())) {
            const text = node.textContent?.trim();
            if (!text) continue;
            const parent = node.parentElement;
            if (!parent) continue;

            const style = window.getComputedStyle(parent);
            if (style.display === 'none' || style.visibility === 'hidden') continue;

            const range = document.createRange();
            range.selectNode(node);
            const rects = range.getClientRects();
            const bound = range.getBoundingClientRect();

            if (rects.length > 1) {
              const fontSize = parseFloat(style.fontSize) || 14;
              const lineHeight = parseFloat(style.lineHeight) || fontSize * 1.4;
              if (bound.height > 1.35 * lineHeight) {
                return {
                  valid: false,
                  reason: `Text '${text}' wrapped to ${rects.length} lines with height ${bound.height}px vs lineHeight ${lineHeight}px`,
                };
              }
            }
          }
          return { valid: true };
        });
        expect(textNodeLineCheck.valid).toBeTruthy();

        // 4. Scroll down 2000px and assert header's bounding rect top is 0
        await page.evaluate(() => window.scrollTo(0, 2000));
        await page.waitForTimeout(100);

        const clientTop = await header.evaluate((el) => el.getBoundingClientRect().top);
        expect(Math.round(clientTop)).toBe(0);
      });
    }
  }
});
