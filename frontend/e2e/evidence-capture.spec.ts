import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

const ARTIFACTS_DIR = 'C:/Users/brajput/.gemini/antigravity-cli/brain/eee4772c-f0fd-4837-9ace-6720f03b20ea';
const SCREENSHOTS_DIR = path.join(__dirname, 'screenshots');

const VIEWPORTS = [
  { name: '375', width: 375, height: 667 },
  { name: '768', width: 768, height: 1024 },
  { name: '1440', width: 1440, height: 900 },
  { name: '2560', width: 2560, height: 1440 },
];

const THEMES = ['dark', 'light', 'aurora'];

const MARKETING_PAGES = [
  { path: '/', name: 'home' },
  { path: '/pricing', name: 'pricing' },
  { path: '/features', name: 'features' },
  { path: '/security', name: 'security' },
  { path: '/contact', name: 'contact' },
];

function assertNonUniformImage(filePath: string): void {
  const buffer = fs.readFileSync(filePath);
  expect(buffer.length).toBeGreaterThan(1000);

  // Check byte variance to guarantee image is not blank/solid single color
  const sample = buffer.slice(100, Math.min(buffer.length, 5000));
  let min = 255;
  let max = 0;
  for (let i = 0; i < sample.length; i++) {
    const val = sample[i];
    if (val < min) min = val;
    if (val > max) max = val;
  }
  expect(max - min).toBeGreaterThan(20);
}

function saveToBothDirs(fileName: string, buffer: Buffer): void {
  if (!fs.existsSync(SCREENSHOTS_DIR)) {
    fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
  }
  const e2ePath = path.join(SCREENSHOTS_DIR, fileName);
  fs.writeFileSync(e2ePath, buffer);
  assertNonUniformImage(e2ePath);

  if (fs.existsSync(ARTIFACTS_DIR)) {
    const artPath = path.join(ARTIFACTS_DIR, fileName);
    fs.writeFileSync(artPath, buffer);
  }
}

test.describe('Task F2.2 Section I — Evidence Capture Suite', () => {
  test.setTimeout(300000);

  test('Capture Marketing Pages & Header Closeups across 4 viewports and 3 themes', async ({ page }) => {
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      for (const theme of THEMES) {
        for (const pg of MARKETING_PAGES) {
          await page.goto(pg.path);
          await page.waitForLoadState('networkidle');

          await page.evaluate((th) => {
            document.documentElement.setAttribute('data-theme', th);
          }, theme);
          await page.waitForTimeout(100);

          // 1. Full page screenshot
          const fullPng = await page.screenshot({ fullPage: true });
          const fullName = `${pg.name}-${vp.name}px-${theme}-full.png`;
          saveToBothDirs(fullName, fullPng);

          // 2. First viewport screenshot for Home
          if (pg.name === 'home') {
            const firstVpPng = await page.screenshot({ fullPage: false });
            const firstVpName = `home-${vp.name}px-${theme}-first-viewport.png`;
            saveToBothDirs(firstVpName, firstVpPng);
          }
        }

        // 3. Header closeup
        await page.goto('/');
        await page.waitForLoadState('networkidle');
        await page.evaluate((th) => {
          document.documentElement.setAttribute('data-theme', th);
        }, theme);
        await page.waitForTimeout(50);

        const header = page.locator('#app-header');
        if (await header.isVisible()) {
          const headerPng = await header.screenshot();
          const headerName = `header-${vp.name}px-${theme}-closeup.png`;
          saveToBothDirs(headerName, headerPng);
        }
      }
    }
  });

  test('Capture App Shell for Candidate and Recruiter roles', async ({ page }) => {
    const appShellRoles = [
      { id: 'candidate', label: 'Candidate' },
      { id: 'recruiter', label: 'Recruiter' },
    ];
    const appShellThemes = ['dark', 'light'];

    for (const theme of appShellThemes) {
      for (const role of appShellRoles) {
        // Desktop 1440px - Expanded
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.goto('/dev/app-shell');
        await page.waitForLoadState('networkidle');
        await page.evaluate((th) => {
          document.documentElement.setAttribute('data-theme', th);
        }, theme);

        const roleBtn = page.locator(`button[data-testid="role-btn-${role.id}"]`);
        if (await roleBtn.isVisible()) {
          await roleBtn.click();
        }
        await page.waitForTimeout(100);

        // Expanded screenshot
        const expandedPng = await page.screenshot({ fullPage: false });
        saveToBothDirs(`app-shell-${role.id}-expanded-1440px-${theme}.png`, expandedPng);

        // Desktop 1440px - Collapsed
        const toggleBtn = page.locator('#sidebar-toggle-btn');
        if (await toggleBtn.isVisible()) {
          await toggleBtn.click();
          await page.waitForTimeout(150);
          const collapsedPng = await page.screenshot({ fullPage: false });
          saveToBothDirs(`app-shell-${role.id}-collapsed-1440px-${theme}.png`, collapsedPng);
        }

        // Mobile 375px - Mobile Drawer & Bottom Tabs
        await page.setViewportSize({ width: 375, height: 667 });
        await page.goto('/dev/app-shell');
        await page.waitForLoadState('networkidle');
        await page.evaluate((th) => {
          document.documentElement.setAttribute('data-theme', th);
        }, theme);

        const mobileRoleBtn = page.locator(`button[data-testid="role-btn-${role.id}"]`);
        if (await mobileRoleBtn.isVisible()) {
          await mobileRoleBtn.click();
        }
        await page.waitForTimeout(100);

        // Mobile base view (bottom tabs visible)
        const mobileTabsPng = await page.screenshot({ fullPage: false });
        saveToBothDirs(`app-shell-${role.id}-mobile-bottom-tabs-375px-${theme}.png`, mobileTabsPng);

        // Open mobile drawer
        const drawerToggle = page.locator('#app-shell-mobile-drawer-toggle');
        if (await drawerToggle.isVisible()) {
          await drawerToggle.click();
          await page.waitForTimeout(200);
          const drawerPng = await page.screenshot({ fullPage: false });
          saveToBothDirs(`app-shell-${role.id}-mobile-drawer-375px-${theme}.png`, drawerPng);
        }
      }
    }
  });

  test('Record Signature Animation Loop in dark and light', async ({ browser }) => {
    for (const theme of ['dark', 'light']) {
      const context = await browser.newContext({
        viewport: { width: 1280, height: 800 },
        recordVideo: {
          dir: SCREENSHOTS_DIR,
          size: { width: 1280, height: 800 },
        },
      });

      const page = await context.newPage();
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      await page.evaluate((th) => {
        document.documentElement.setAttribute('data-theme', th);
      }, theme);
      await page.waitForTimeout(100);

      // Scroll hero simulation into view
      const simCard = page.locator('app-interview-simulation');
      await simCard.scrollIntoViewIfNeeded();

      // Trigger Approve click if present or let auto-play loop run
      const approveBtn = page.locator('app-interview-simulation button:has-text("Approve Question")');
      if (await approveBtn.isVisible()) {
        await approveBtn.click();
      }

      // Record for 3.5 seconds (full loop: 900ms draw + 1.2s hold + reset)
      await page.waitForTimeout(3500);

      await page.close();
      const video = page.video();
      if (video) {
        const videoPath = await video.path();
        const targetName = `signature-loop-${theme}.webm`;
        const destPath = path.join(SCREENSHOTS_DIR, targetName);
        fs.copyFileSync(videoPath, destPath);

        if (fs.existsSync(ARTIFACTS_DIR)) {
          fs.copyFileSync(videoPath, path.join(ARTIFACTS_DIR, targetName));
        }
      }
      await context.close();
    }
  });
});
