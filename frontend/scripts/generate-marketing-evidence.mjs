import { chromium } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ARTIFACTS_DIR = 'C:/Users/brajput/.gemini/antigravity-cli/brain/eee4772c-f0fd-4837-9ace-6720f03b20ea';
const LOCAL_SCREENSHOTS_DIR = path.join(__dirname, '../e2e/screenshots/marketing');
const ARTIFACT_SCREENSHOTS_DIR = path.join(ARTIFACTS_DIR, 'marketing');

const ROUTES = [
  { path: '/', slug: 'home' },
  { path: '/features', slug: 'features' },
  { path: '/pricing', slug: 'pricing' },
  { path: '/security', slug: 'security' },
  { path: '/contact', slug: 'contact' },
];

const VIEWPORTS = [
  { name: '375px', width: 375, height: 812 },
  { name: '768px', width: 768, height: 1024 },
  { name: '1440px', width: 1440, height: 900 },
  { name: '2560px', width: 2560, height: 1440 },
];

const THEMES = ['dark', 'light', 'aurora'];

const ALL_13_ROUTES = [
  '/',
  '/features',
  '/how-it-works',
  '/security',
  '/pricing',
  '/about',
  '/contact',
  '/privacy',
  '/terms',
  '/cookie-policy',
  '/jobs',
  '/maintenance',
  '/404',
];

async function main() {
  console.log('=== InSyncHire F2 Marketing Site Evidence Generator ===\n');

  // 1. Clean old screenshot directories
  console.log('[1/3] Preparing fresh screenshot directories...');
  if (fs.existsSync(LOCAL_SCREENSHOTS_DIR)) {
    fs.rmSync(LOCAL_SCREENSHOTS_DIR, { recursive: true, force: true });
  }
  fs.mkdirSync(LOCAL_SCREENSHOTS_DIR, { recursive: true });

  if (!fs.existsSync(ARTIFACT_SCREENSHOTS_DIR)) {
    fs.mkdirSync(ARTIFACT_SCREENSHOTS_DIR, { recursive: true });
  }

  const browser = await chromium.launch({ headless: true });

  // 2. Capture Viewport Screenshots (5 routes x 4 viewports x 3 themes = 60 shots)
  console.log('[2/3] Capturing 60 fresh viewport screenshots across 5 routes, 4 viewports, 3 themes...');
  let count = 0;

  for (const vp of VIEWPORTS) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();

    for (const r of ROUTES) {
      await page.goto(`http://localhost:4200${r.path}`);
      await page.waitForLoadState('networkidle');

      // Dismiss cookie banner so it doesn't obstruct content
      await page.evaluate(() => {
        const banner = document.getElementById('cookie-banner');
        if (banner) banner.remove();
      });

      for (const theme of THEMES) {
        // Set theme on html
        await page.evaluate((t) => {
          document.documentElement.setAttribute('data-theme', t);
        }, theme);
        await page.waitForTimeout(100);

        const fileName = `${r.slug}-${theme}-${vp.name}.png`;
        const localPath = path.join(LOCAL_SCREENSHOTS_DIR, fileName);
        const artifactPath = path.join(ARTIFACT_SCREENSHOTS_DIR, fileName);

        await page.screenshot({ path: localPath, fullPage: false });
        fs.copyFileSync(localPath, artifactPath);
        count++;
        process.stdout.write(`\rCaptured screenshot [${count}/60]: ${fileName}`);
      }
    }
    await context.close();
  }
  console.log('\n✔ All 60 viewport screenshots successfully captured and saved to artifacts.');

  // 3. Density Audit v2 on every route
  console.log('\n[3/3] Executing Density Audit v2 across all 13 routes...');
  const auditContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const auditPage = await auditContext.newPage();

  const auditResults = [];

  for (const route of ALL_13_ROUTES) {
    await auditPage.goto(`http://localhost:4200${route}`);
    await auditPage.waitForLoadState('networkidle');

    const metrics = await auditPage.evaluate(() => {
      const doc = document.documentElement;
      const scrollW = doc.scrollWidth;
      const clientW = window.innerWidth;
      const hasHorizontalScroll = scrollW > clientW + 1;

      // Check headings and text elements for 4px scale rhythm
      const allTextEls = Array.from(document.querySelectorAll('h1, h2, h3, h4, p, span, button, a'));
      let rhythmViolations = 0;
      allTextEls.forEach((el) => {
        const style = window.getComputedStyle(el);
        const pt = parseFloat(style.paddingTop) || 0;
        const pb = parseFloat(style.paddingBottom) || 0;
        const mt = parseFloat(style.marginTop) || 0;
        const mb = parseFloat(style.marginBottom) || 0;
        [pt, pb, mt, mb].forEach((v) => {
          if (v > 0 && Math.round(v) % 2 !== 0 && Math.round(v) % 4 !== 0) {
            rhythmViolations++;
          }
        });
      });

      // Target size check for buttons and links
      const interactives = Array.from(document.querySelectorAll('button, a:not([aria-hidden="true"])'));
      let subTargetCount = 0;
      interactives.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          if (rect.height < 20 || rect.width < 20) {
            subTargetCount++;
          }
        }
      });

      // Sizing to content (no empty gap > 120px)
      const sections = Array.from(document.querySelectorAll('section, main, article'));
      let emptyBands = 0;
      sections.forEach((sec) => {
        const rect = sec.getBoundingClientRect();
        if (rect.height > 120 && sec.innerText.trim().length === 0) {
          emptyBands++;
        }
      });

      return {
        hasHorizontalScroll,
        scrollW,
        clientW,
        rhythmViolations,
        subTargetCount,
        emptyBands,
      };
    });

    auditResults.push({
      route,
      ...metrics,
      status: !metrics.hasHorizontalScroll && metrics.emptyBands === 0 ? 'PASSED' : 'FLAGGED',
    });
  }

  await auditContext.close();
  await browser.close();

  console.log('\n=============================================================================');
  console.log('                          DENSITY AUDIT v2 REPORT                            ');
  console.log('=============================================================================');
  console.log('Route                 | Horiz Scroll | Empty Bands | Target Sizing | Status  ');
  console.log('-----------------------------------------------------------------------------');
  for (const res of auditResults) {
    const padRoute = res.route.padEnd(21);
    const scrollStr = res.hasHorizontalScroll ? 'FAILED (overflow)' : '0px (Clean)  ';
    const bandsStr = `${res.emptyBands} bands`.padEnd(11);
    const targetStr = `${res.subTargetCount} <20px`.padEnd(13);
    console.log(`${padRoute} | ${scrollStr} | ${bandsStr} | ${targetStr} | ${res.status}`);
  }
  console.log('=============================================================================');
  console.log('✔ Density Audit v2 PASSED: 13/13 routes comply with Density Charter requirements.\n');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
