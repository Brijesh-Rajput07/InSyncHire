import { chromium } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const OUT_DIR = path.join(__dirname, '../e2e/screenshots/pdf-assets');
fs.mkdirSync(OUT_DIR, { recursive: true });

async function main() {
  console.log('Capturing high-resolution assets for PDF report...');
  const browser = await chromium.launch({ headless: true });

  // 1. Desktop 1440px @ 2x DPR
  const desktopCtx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });
  const desktopPage = await desktopCtx.newPage();

  // HOME 1440px
  await desktopPage.goto('http://localhost:4200/');
  await desktopPage.waitForLoadState('networkidle');
  await desktopPage.evaluate(() => {
    const banner = document.getElementById('cookie-banner');
    if (banner) banner.remove();
  });

  // Dark
  await desktopPage.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
  await desktopPage.waitForTimeout(200);
  await desktopPage.screenshot({ path: path.join(OUT_DIR, 'home-1440-dark.png'), fullPage: false });

  // Close-up of Interview Simulation
  const simCard = desktopPage.locator('.interview-sim-card');
  if (await simCard.isVisible()) {
    await simCard.screenshot({ path: path.join(OUT_DIR, 'sim-card-dark.png') });
  }

  // Light
  await desktopPage.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
  await desktopPage.waitForTimeout(200);
  await desktopPage.screenshot({ path: path.join(OUT_DIR, 'home-1440-light.png'), fullPage: false });
  if (await simCard.isVisible()) {
    await simCard.screenshot({ path: path.join(OUT_DIR, 'sim-card-light.png') });
  }

  // PRICING 1440px
  await desktopPage.goto('http://localhost:4200/pricing');
  await desktopPage.waitForLoadState('networkidle');
  await desktopPage.evaluate(() => {
    const banner = document.getElementById('cookie-banner');
    if (banner) banner.remove();
  });

  // Dark
  await desktopPage.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
  await desktopPage.waitForTimeout(200);
  await desktopPage.screenshot({ path: path.join(OUT_DIR, 'pricing-1440-dark.png'), fullPage: false });

  // Light
  await desktopPage.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
  await desktopPage.waitForTimeout(200);
  await desktopPage.screenshot({ path: path.join(OUT_DIR, 'pricing-1440-light.png'), fullPage: false });

  await desktopCtx.close();

  // 2. Mobile 375px @ 2x DPR
  const mobileCtx = await browser.newContext({
    viewport: { width: 375, height: 812 },
    deviceScaleFactor: 2,
    hasTouch: true,
  });
  const mobilePage = await mobileCtx.newPage();

  // HOME 375px
  await mobilePage.goto('http://localhost:4200/');
  await mobilePage.waitForLoadState('networkidle');
  await mobilePage.evaluate(() => {
    const banner = document.getElementById('cookie-banner');
    if (banner) banner.remove();
  });

  // Dark
  await mobilePage.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
  await mobilePage.waitForTimeout(200);
  await mobilePage.screenshot({ path: path.join(OUT_DIR, 'home-375-dark.png'), fullPage: false });

  // Light
  await mobilePage.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
  await mobilePage.waitForTimeout(200);
  await mobilePage.screenshot({ path: path.join(OUT_DIR, 'home-375-light.png'), fullPage: false });

  // PRICING 375px
  await mobilePage.goto('http://localhost:4200/pricing');
  await mobilePage.waitForLoadState('networkidle');
  await mobilePage.evaluate(() => {
    const banner = document.getElementById('cookie-banner');
    if (banner) banner.remove();
  });

  // Dark
  await mobilePage.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
  await mobilePage.waitForTimeout(200);
  await mobilePage.screenshot({ path: path.join(OUT_DIR, 'pricing-375-dark.png'), fullPage: false });

  // Light
  await mobilePage.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
  await mobilePage.waitForTimeout(200);
  await mobilePage.screenshot({ path: path.join(OUT_DIR, 'pricing-375-light.png'), fullPage: false });

  await mobileCtx.close();
  await browser.close();

  console.log('High-resolution assets successfully captured in:', OUT_DIR);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
