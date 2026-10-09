import { chromium } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

const outDir = path.resolve('e2e/screenshots');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

async function capture() {
  const browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();

  const themes = ['dark', 'light', 'aurora'];

  // Helper to set theme
  async function setTheme(th) {
    await page.evaluate((theme) => {
      document.documentElement.setAttribute('data-theme', theme);
    }, th);
    await page.waitForTimeout(100);
  }

  console.log('Capturing Home at multiple viewports and themes...');
  // 1. Home 375px (viewport and full)
  for (const th of themes) {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('http://localhost:4200/');
    await page.waitForLoadState('networkidle');
    await setTheme(th);
    await page.screenshot({ path: path.join(outDir, `home-375px-${th}.png`), fullPage: false });
    await page.screenshot({ path: path.join(outDir, `home-375px-${th}-full.png`), fullPage: true });
    console.log(`Saved home-375px-${th}.png and home-375px-${th}-full.png`);
  }

  // 2. Home 768px, 1440px, 2560px
  const otherWidths = [
    { width: 768, height: 1024 },
    { width: 1440, height: 900 },
    { width: 2560, height: 1440 }
  ];

  for (const vp of otherWidths) {
    await page.setViewportSize(vp);
    for (const th of themes) {
      await page.goto('http://localhost:4200/');
      await page.waitForLoadState('networkidle');
      await setTheme(th);
      await page.screenshot({ path: path.join(outDir, `home-${vp.width}px-${th}.png`), fullPage: false });
      console.log(`Saved home-${vp.width}px-${th}.png`);
    }
  }

  // 3. Pricing 1440px (dark, light, aurora)
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const th of themes) {
    await page.goto('http://localhost:4200/pricing');
    await page.waitForLoadState('networkidle');
    await setTheme(th);
    await page.screenshot({ path: path.join(outDir, `pricing-1440px-${th}.png`), fullPage: false });
    console.log(`Saved pricing-1440px-${th}.png`);
  }

  // 4. Features 1440px (dark, light, aurora)
  for (const th of themes) {
    await page.goto('http://localhost:4200/features');
    await page.waitForLoadState('networkidle');
    await setTheme(th);
    await page.screenshot({ path: path.join(outDir, `features-1440px-${th}.png`), fullPage: false });
    console.log(`Saved features-1440px-${th}.png`);
  }

  // 5. Header close crops at 320, 414, 768, 1023, 1024, 1440 in dark & light
  console.log('Capturing Header close crops...');
  const headerWidths = [320, 414, 768, 1023, 1024, 1440];
  const headerThemes = ['dark', 'light'];

  for (const width of headerWidths) {
    await page.setViewportSize({ width, height: 800 });
    for (const th of headerThemes) {
      await page.goto('http://localhost:4200/');
      await page.waitForLoadState('networkidle');
      await setTheme(th);
      const header = page.locator('#app-header');
      await header.screenshot({ path: path.join(outDir, `header-${width}px-${th}.png`) });
      console.log(`Saved header-${width}px-${th}.png`);
    }
  }

  // 6. App Shell captures:
  // app-shell-candidate-1440px.png (expanded)
  // app-shell-recruiter-1440px.png (expanded)
  // app-shell-recruiter-collapsed-1440px.png (sidebar collapsed)
  // app-shell-candidate-375px.png (mobile drawer open)
  console.log('Capturing App Shell states...');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('http://localhost:4200/dev/app-shell');
  await page.waitForLoadState('networkidle');
  await setTheme('dark');

  // Candidate expanded
  const candBtn = page.locator('button:has-text("candidate")').first();
  await candBtn.click();
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(outDir, 'app-shell-candidate-1440px.png'), fullPage: false });
  console.log('Saved app-shell-candidate-1440px.png');

  // Recruiter expanded
  const recBtn = page.locator('button:has-text("recruiter")').first();
  await recBtn.click();
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(outDir, 'app-shell-recruiter-1440px.png'), fullPage: false });
  console.log('Saved app-shell-recruiter-1440px.png');

  // Recruiter collapsed
  const collapseToggle = page.locator('button[aria-label="Collapse sidebar"]');
  if (await collapseToggle.isVisible()) {
    await collapseToggle.click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(outDir, 'app-shell-recruiter-collapsed-1440px.png'), fullPage: false });
    console.log('Saved app-shell-recruiter-collapsed-1440px.png');
  }

  // Candidate mobile with drawer open
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('http://localhost:4200/dev/app-shell');
  await page.waitForLoadState('networkidle');
  await setTheme('dark');
  const candBtnMob = page.locator('button:has-text("candidate")').first();
  if (await candBtnMob.isVisible()) {
    await candBtnMob.click();
    await page.waitForTimeout(100);
  }
  const mobileMenuToggle = page.locator('button[aria-label="Open navigation drawer"]');
  if (await mobileMenuToggle.isVisible()) {
    await mobileMenuToggle.click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(outDir, 'app-shell-candidate-375px.png'), fullPage: false });
    console.log('Saved app-shell-candidate-375px.png');
  }

  await browser.close();
  console.log('All F2.1 Section G screenshots captured successfully!');
}

capture().catch((err) => {
  console.error('Error capturing screenshots:', err);
  process.exit(1);
});
