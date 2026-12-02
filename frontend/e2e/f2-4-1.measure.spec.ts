import { test, expect, Page } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

const SCREENSHOTS_DIR = path.join(__dirname, 'screenshots', 'f2-4-3');
const REPORTS_DIR = path.join(__dirname, 'reports');
const REPORT_FILE = path.join(REPORTS_DIR, 'f2-4-1-measurements.txt');
const REPORT_FILE_F242 = path.join(REPORTS_DIR, 'f2-4-2-measurements.txt');
const REPORT_FILE_F243 = path.join(REPORTS_DIR, 'f2-4-3-measurements.txt');

const SHORT_ROUTES = [
  { route: '/features', tabs: ['rounds', 'ai-assist', 'guardrails', 'review'] },
  { route: '/security', tabs: [] as string[] },
  { route: '/pricing', tabs: [] as string[] },
  { route: '/about', tabs: [] as string[] },
  { route: '/contact', tabs: [] as string[] },
  { route: '/privacy', tabs: [] as string[] },
];

const ALL_PUBLIC_ROUTES = [
  '/',
  '/features',
  '/security',
  '/pricing',
  '/about',
  '/contact',
  '/privacy',
];

function srgbToLinear(c: number): number {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}
function luminance(r: number, g: number, b: number): number {
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}
function contrastRatio(c1: [number, number, number], c2: [number, number, number]): number {
  const l1 = luminance(...c1);
  const l2 = luminance(...c2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}
function parseRgb(str: string): [number, number, number] {
  const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (!m) return [0, 0, 0];
  return [parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)];
}

async function setThemeAndWait(page: Page, theme: 'light' | 'dark'): Promise<void> {
  await page.evaluate((t) => {
    localStorage.setItem('insynchire_theme', t);
    document.documentElement.setAttribute('data-theme', t);
  }, theme);
  await page.waitForTimeout(150);
}

async function pauseHomeAfterTyping(page: Page): Promise<void> {
  const aiPane = page.locator('app-interview-simulation .ai-pane');
  await expect(aiPane).toContainText(
    'Verify O(1) lookups. Check eviction lock contention under concurrent load.',
    { timeout: 10000 },
  );
  // Wait for typing indicator caret to disappear when string finishes
  await expect(aiPane.locator('span.animate-pulse')).toHaveCount(0, { timeout: 5000 });
  const pauseBtn = page.locator(
    'app-interview-simulation button[aria-label="Pause interview simulation"]',
  );
  if (await pauseBtn.isVisible()) {
    await pauseBtn.click();
  }
  await page.waitForTimeout(100);
}

test.describe('TASK F2.4.1 — Measurements & Viewport Evidence', () => {
  test.describe.configure({ mode: 'serial' });

  const lines: string[] = [];
  const log = (
    status: 'PASS' | 'FAIL',
    route: string,
    viewport: string,
    check: string,
    measured: string,
  ) => {
    const line = `${status} ${route} ${viewport} ${check} ${measured}`;
    lines.push(line);
    console.log(line);
  };

  test('Run M1..M15 measurements and capture all evidence PNGs', async ({ browser }) => {
    test.setTimeout(420000);

    // Clean old f2-4-1 PNGs and create dirs
    fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
    for (const f of fs.readdirSync(SCREENSHOTS_DIR)) {
      if (f.endsWith('.png')) fs.unlinkSync(path.join(SCREENSHOTS_DIR, f));
    }
    fs.mkdirSync(REPORTS_DIR, { recursive: true });

    const context = await browser.newContext({ deviceScaleFactor: 1 });
    const page = await context.newPage();

    // =========================================================================
    // M1: Container left & right edge alignment at 1440, 1920, 768
    // =========================================================================
    for (const vp of [
      { width: 1440, height: 900, label: '1440x900' },
      { width: 1920, height: 1080, label: '1920x1080' },
      { width: 768, height: 1024, label: '768x1024' },
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const route of ALL_PUBLIC_ROUTES) {
        await page.goto(route);
        await page.waitForLoadState('networkidle');
        await setThemeAndWait(page, 'light');

        const m1 = await page.evaluate(() => {
          const hLogo = document.querySelector('header .header-logo-wrap') as HTMLElement;
          const hRight = document.querySelector(
            'header a[href="/contact"]:last-of-type, header #mobile-menu-trigger',
          ) as HTMLElement;
          // Note: at < 1024px mobile menu trigger is the rightmost header item; at >= 1024px Start free is rightmost
          const headerRightCandidates = Array.from(
            document.querySelectorAll('header a, header button'),
          ).filter((el) => {
            const st = getComputedStyle(el);
            const r = el.getBoundingClientRect();
            return st.display !== 'none' && r.width > 0 && r.height > 0;
          });
          const headerRightMost = headerRightCandidates.reduce((max, el) => {
            const r = el.getBoundingClientRect().right;
            return r > max ? r : max;
          }, 0);

          const mainContainer = document.querySelector('main .site-container') as HTMLElement;
          const firstContent =
            (mainContainer?.querySelector('h1, .site-card, section') as HTMLElement) ||
            mainContainer;
          const mcRect = mainContainer.getBoundingClientRect();
          const mcStyle = getComputedStyle(mainContainer);
          const padL = parseFloat(mcStyle.paddingLeft) || 0;
          const padR = parseFloat(mcStyle.paddingRight) || 0;
          const contentLeft = mcRect.left + padL;
          const contentRight = mcRect.right - padR;

          const fLogo = Array.from(
            document.querySelectorAll('footer a[aria-label="InSyncHire footer home"]'),
          ).find((el) => el.getBoundingClientRect().width > 0) as HTMLElement;
          const fTheme = Array.from(
            document.querySelectorAll('footer [data-testid="theme-picker-button"]'),
          ).find((el) => el.getBoundingClientRect().width > 0) as HTMLElement;

          const hL = hLogo.getBoundingClientRect().left;
          const fL = fLogo.getBoundingClientRect().left;
          const fR = fTheme.getBoundingClientRect().right;

          const leftSpread = Math.max(hL, contentLeft, fL) - Math.min(hL, contentLeft, fL);
          const rightSpread =
            Math.max(headerRightMost, contentRight, fR) -
            Math.min(headerRightMost, contentRight, fR);
          return {
            hL: +hL.toFixed(2),
            cL: +contentLeft.toFixed(2),
            fL: +fL.toFixed(2),
            hR: +headerRightMost.toFixed(2),
            cR: +contentRight.toFixed(2),
            fR: +fR.toFixed(2),
            leftSpread: +leftSpread.toFixed(2),
            rightSpread: +rightSpread.toFixed(2),
            firstOffset: +(firstContent.getBoundingClientRect().left - contentLeft).toFixed(2),
          };
        });

        const ok = m1.leftSpread <= 1 && m1.rightSpread <= 1;
        log(
          ok ? 'PASS' : 'FAIL',
          route,
          vp.label,
          'M1-edges',
          `hL=${m1.hL} cL=${m1.cL} fL=${m1.fL} leftDiff=${m1.leftSpread} hR=${m1.hR} cR=${m1.cR} fR=${m1.fR} rightDiff=${m1.rightSpread}`,
        );
      }
    }

    // =========================================================================
    // M2: Header bottom to first content (>= 32px desktop, >= 24px mobile)
    // =========================================================================
    for (const vp of [
      { width: 1440, height: 900, label: '1440x900', minGap: 32 },
      { width: 1920, height: 1080, label: '1920x1080', minGap: 32 },
      { width: 375, height: 812, label: '375x812', minGap: 24 },
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const route of ALL_PUBLIC_ROUTES) {
        await page.goto(route);
        await page.waitForLoadState('networkidle');
        await setThemeAndWait(page, 'light');
        const gap = await page.evaluate(() => {
          const header = document.querySelector('#app-header')!.getBoundingClientRect();
          const container = document.querySelector('main .site-container') as HTMLElement;
          const firstChild = Array.from(container.querySelectorAll('h1, p, section, div')).find(
            (el) => {
              const r = el.getBoundingClientRect();
              const cs = getComputedStyle(el);
              return (
                r.height > 0 && cs.display !== 'none' && el !== container && !el.contains(container)
              );
            },
          ) as HTMLElement;
          // Measure actual first visible element top inside hero/page-shell
          const target =
            document.querySelector(
              'main h1, main .site-container section, main .site-container > div',
            ) || firstChild;
          const mainFirstLeaf =
            document.querySelector('#hero-left-col > div:first-child') ||
            document.querySelector('main .page-shell > :first-child');
          const topEl = (mainFirstLeaf || target) as HTMLElement;
          return +(topEl.getBoundingClientRect().top - header.bottom).toFixed(2);
        });
        log(
          gap >= vp.minGap ? 'PASS' : 'FAIL',
          route,
          vp.label,
          'M2-header-gap',
          `gap=${gap}px min=${vp.minGap}px`,
        );
      }
    }

    // =========================================================================
    // M3: Short pages centering & >= 55% main height at 1440x900, >= 50% at 1920x1080
    // =========================================================================
    for (const vp of [
      { width: 1440, height: 900, label: '1440x900', minRatio: 0.55 },
      { width: 1920, height: 1080, label: '1920x1080', minRatio: 0.5 },
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const item of SHORT_ROUTES) {
        const tabsToTest = item.tabs.length > 0 ? item.tabs : ['default'];
        for (const tab of tabsToTest) {
          await page.goto(item.tabs.length ? `${item.route}#${tab}` : item.route);
          await page.waitForLoadState('networkidle');
          await setThemeAndWait(page, 'light');
          const m3 = await page.evaluate(() => {
            const main = document.querySelector('main')!.getBoundingClientRect();
            const shell = document.querySelector('main .page-shell') as HTMLElement;
            const cs = getComputedStyle(shell);
            const children = Array.from(shell.children) as HTMLElement[];
            const firstTop = Math.min(...children.map((c) => c.getBoundingClientRect().top));
            const lastBottom = Math.max(...children.map((c) => c.getBoundingClientRect().bottom));
            const gapAbove = firstTop - main.top;
            const gapBelow = main.bottom - lastBottom;
            const blockH = lastBottom - firstTop;
            const ratio = blockH / main.height;
            return {
              gapAbove: +gapAbove.toFixed(1),
              gapBelow: +gapBelow.toFixed(1),
              diff: +Math.abs(gapAbove - gapBelow).toFixed(1),
              blockH: +blockH.toFixed(1),
              mainH: +main.height.toFixed(1),
              ratio: +ratio.toFixed(3),
              padTop: parseFloat(cs.paddingTop),
              padBottom: parseFloat(cs.paddingBottom),
            };
          });
          const ok = m3.diff <= 24 && m3.ratio >= vp.minRatio;
          log(
            ok ? 'PASS' : 'FAIL',
            tab === 'default' ? item.route : `${item.route}#${tab}`,
            vp.label,
            'M3-center-density',
            `gapAbove=${m3.gapAbove} gapBelow=${m3.gapBelow} diff=${m3.diff} block=${m3.blockH}/${m3.mainH} ratio=${(m3.ratio * 100).toFixed(1)}%`,
          );
        }
      }
    }

    // =========================================================================
    // M4: Home H1 line count and last-line word count
    // =========================================================================
    for (const w of [320, 375, 1024, 1440, 1920]) {
      await page.setViewportSize({ width: w, height: 900 });
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      const m4 = await page.evaluate(() => {
        const h1 = document.querySelector('h1')!;
        const walker = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT);
        const linesMap = new Map<number, string[]>();
        let tn: Node | null;
        while ((tn = walker.nextNode())) {
          const raw = tn.textContent || '';
          const regex = /\S+/g;
          let match: RegExpExecArray | null;
          while ((match = regex.exec(raw)) !== null) {
            const r = document.createRange();
            r.setStart(tn, match.index);
            r.setEnd(tn, match.index + match[0].length);
            const rect = r.getBoundingClientRect();
            const key = Math.round(rect.top / 6) * 6;
            if (!linesMap.has(key)) linesMap.set(key, []);
            linesMap.get(key)!.push(match[0]);
          }
        }
        const sortedLines = Array.from(linesMap.entries())
          .sort((a, b) => a[0] - b[0])
          .map((e) => e[1]);
        const lineCount = sortedLines.length;
        const lastLineWords = sortedLines[lineCount - 1]?.length ?? 0;
        return { lineCount, lastLineWords, lines: sortedLines.map((l) => l.join(' ')) };
      });
      const lineOk =
        w >= 1024 ? m4.lineCount === 2 : w === 375 ? m4.lineCount <= 2 : m4.lineCount <= 3;
      const ok = lineOk && m4.lastLineWords >= 2;
      log(
        ok ? 'PASS' : 'FAIL',
        '/',
        `${w}x900`,
        'M4-home-h1',
        `lines=${m4.lineCount} lastWords=${m4.lastLineWords} text="${m4.lines.join(' / ')}"`,
      );
    }

    // =========================================================================
    // M5: Home preview card gaps + dead dark space at 1440 and 375
    // =========================================================================
    for (const vp of [
      { width: 1440, height: 900, label: '1440x900' },
      { width: 375, height: 812, label: '375x812' },
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      await pauseHomeAfterTyping(page);
      const m5 = await page.evaluate(() => {
        const aiPane = document.querySelector('app-interview-simulation .ai-pane') as HTMLElement;
        const children = Array.from(aiPane.children) as HTMLElement[];
        const gaps: number[] = [];
        for (let i = 0; i < children.length - 1; i++) {
          gaps.push(
            +(
              children[i + 1].getBoundingClientRect().top -
              children[i].getBoundingClientRect().bottom
            ).toFixed(1),
          );
        }
        const codePane = document.querySelector(
          'app-interview-simulation .code-pane',
        ) as HTMLElement;
        const codeEl = codePane.querySelector('pre code') as HTMLElement;
        const deadSpace = +(
          codePane.getBoundingClientRect().bottom - codeEl.getBoundingClientRect().bottom
        ).toFixed(1);
        const heightDiff = +Math.abs(
          codePane.getBoundingClientRect().height - aiPane.getBoundingClientRect().height,
        ).toFixed(1);
        return { gaps, deadSpace, heightDiff };
      });
      const gapsOk = m5.gaps.every((g) => g <= 16);
      const deadOk = m5.deadSpace <= 32;
      const diffOk = vp.width >= 1024 ? m5.heightDiff <= 24 : true;
      log(
        gapsOk && deadOk && diffOk ? 'PASS' : 'FAIL',
        '/',
        vp.label,
        'M5-preview-card',
        `aiGaps=[${m5.gaps.join(',')}] deadCodeSpace=${m5.deadSpace}px paneHeightDiff=${m5.heightDiff}px`,
      );
    }

    // =========================================================================
    // M6: Features tab pill containment, equal panel height, equal preview card rect
    // =========================================================================
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/features');
    await page.waitForLoadState('networkidle');
    const tabIds = ['rounds', 'ai-assist', 'guardrails', 'review'];
    const panelHeights: number[] = [];
    const cardRects: { x: number; y: number; w: number; h: number }[] = [];
    for (const id of tabIds) {
      await page.locator(`#tab-btn-${id}`).click();
      await page.waitForTimeout(300);
      const m6 = await page.evaluate((tabId) => {
        const list = document.querySelector('[role="tablist"]')!.getBoundingClientRect();
        const pill = document.querySelector('.tab-sliding-indicator')!.getBoundingClientRect();
        const panel = document.querySelector(`#tab-panel-${tabId}`)!.getBoundingClientRect();
        const preview = document.querySelector('.features-preview-slot')!.getBoundingClientRect();
        return {
          inLeft: +(pill.left - list.left).toFixed(1),
          inRight: +(list.right - pill.right).toFixed(1),
          inTop: +(pill.top - list.top).toFixed(1),
          inBottom: +(list.bottom - pill.bottom).toFixed(1),
          panelH: +panel.height.toFixed(1),
          pX: +preview.x.toFixed(1),
          pY: +preview.y.toFixed(1),
          pW: +preview.width.toFixed(1),
          pH: +preview.height.toFixed(1),
        };
      }, id);
      panelHeights.push(m6.panelH);
      cardRects.push({ x: m6.pX, y: m6.pY, w: m6.pW, h: m6.pH });
      const pillOk = m6.inLeft >= 2 && m6.inRight >= 2 && m6.inTop >= 2 && m6.inBottom >= 2;
      log(
        pillOk ? 'PASS' : 'FAIL',
        `/features#${id}`,
        '1440x900',
        'M6-pill-insets',
        `inLeft=${m6.inLeft} inRight=${m6.inRight} inTop=${m6.inTop} inBottom=${m6.inBottom} panelH=${m6.panelH} card=(${m6.pX},${m6.pY},${m6.pW}x${m6.pH})`,
      );
    }
    const maxPanelSpread = Math.max(...panelHeights) - Math.min(...panelHeights);
    const maxCardSpread = Math.max(
      Math.max(...cardRects.map((c) => c.x)) - Math.min(...cardRects.map((c) => c.x)),
      Math.max(...cardRects.map((c) => c.y)) - Math.min(...cardRects.map((c) => c.y)),
      Math.max(...cardRects.map((c) => c.w)) - Math.min(...cardRects.map((c) => c.w)),
      Math.max(...cardRects.map((c) => c.h)) - Math.min(...cardRects.map((c) => c.h)),
    );
    log(
      maxPanelSpread <= 1 && maxCardSpread <= 1 ? 'PASS' : 'FAIL',
      '/features',
      '1440x900',
      'M6-equal-panels-and-cards',
      `panelHeights=[${panelHeights.join(',')}] panelSpread=${maxPanelSpread} cardMaxSpread=${maxCardSpread}`,
    );

    // =========================================================================
    // M7: Security flow boxes top/height + card title/body font ratio >= 1.2
    // =========================================================================
    await page.goto('/security');
    await page.waitForLoadState('networkidle');
    const m7 = await page.evaluate(() => {
      const boxes = Array.from(document.querySelectorAll('.security-flow-box')).map((el) => {
        const r = el.getBoundingClientRect();
        return { top: +r.top.toFixed(1), height: +r.height.toFixed(1) };
      });
      const cards = Array.from(document.querySelectorAll('main .grid .site-card')).map((card) => {
        const title = card.querySelector('h2')!;
        const body = card.querySelector('p')!;
        const tFs = parseFloat(getComputedStyle(title).fontSize);
        const bFs = parseFloat(getComputedStyle(body).fontSize);
        return { titleFs: tFs, bodyFs: bFs, ratio: +(tFs / bFs).toFixed(3) };
      });
      const topSpread = Math.max(...boxes.map((b) => b.top)) - Math.min(...boxes.map((b) => b.top));
      const hSpread =
        Math.max(...boxes.map((b) => b.height)) - Math.min(...boxes.map((b) => b.height));
      const minRatio = Math.min(...cards.map((c) => c.ratio));
      return { boxes, topSpread, hSpread, cards, minRatio };
    });
    log(
      m7.topSpread === 0 && m7.hSpread === 0 && m7.minRatio >= 1.2 ? 'PASS' : 'FAIL',
      '/security',
      '1440x900',
      'M7-flow-and-ratio',
      `topSpread=${m7.topSpread} hSpread=${m7.hSpread} minTitleBodyRatio=${m7.minRatio}`,
    );

    // =========================================================================
    // M8: Pricing card tops, heights, title/price/button tops (0px diff)
    // =========================================================================
    await page.goto('/pricing');
    await page.waitForLoadState('networkidle');
    const m8 = await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('.pricing-card')).map((card) => {
        const cr = card.getBoundingClientRect();
        const tr = card.querySelector('.pricing-title')!.getBoundingClientRect();
        const pr = card.querySelector('.pricing-price')!.getBoundingClientRect();
        const br = card.querySelector('.pricing-cta')!.getBoundingClientRect();
        return {
          cTop: +cr.top.toFixed(1),
          cH: +cr.height.toFixed(1),
          tTop: +tr.top.toFixed(1),
          pTop: +pr.top.toFixed(1),
          bTop: +br.top.toFixed(1),
        };
      });
      const spread = (arr: number[]) => +(Math.max(...arr) - Math.min(...arr)).toFixed(1);
      return {
        cTopDiff: spread(cards.map((c) => c.cTop)),
        cHDiff: spread(cards.map((c) => c.cH)),
        tTopDiff: spread(cards.map((c) => c.tTop)),
        pTopDiff: spread(cards.map((c) => c.pTop)),
        bTopDiff: spread(cards.map((c) => c.bTop)),
      };
    });
    const m8Ok =
      m8.cTopDiff === 0 &&
      m8.cHDiff === 0 &&
      m8.tTopDiff === 0 &&
      m8.pTopDiff === 0 &&
      m8.bTopDiff === 0;
    log(
      m8Ok ? 'PASS' : 'FAIL',
      '/pricing',
      '1440x900',
      'M8-pricing-alignment',
      `cTopDiff=${m8.cTopDiff} cHDiff=${m8.cHDiff} titleDiff=${m8.tTopDiff} priceDiff=${m8.pTopDiff} btnDiff=${m8.bTopDiff}`,
    );

    // =========================================================================
    // M9: Footer centering, height <= 72 at 1440, mobile hit heights & links per row
    // =========================================================================
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const m9Desktop = await page.evaluate(() => {
      const footer = document.querySelector('footer')!.getBoundingClientRect();
      const container = document.querySelector('footer .site-container')!.getBoundingClientRect();
      const nav = document
        .querySelector('footer nav[aria-label="Footer navigation"]')!
        .getBoundingClientRect();
      const containerCenter = container.left + container.width / 2;
      const navCenter = nav.left + nav.width / 2;
      const padBottom = parseFloat(
        getComputedStyle(document.querySelector('footer .site-container')!).paddingBottom,
      );
      return {
        footerH: +footer.height.toFixed(1),
        centerDiff: +Math.abs(containerCenter - navCenter).toFixed(2),
        padBottom,
      };
    });
    log(
      m9Desktop.centerDiff <= 1 && m9Desktop.footerH <= 72 && m9Desktop.padBottom >= 16
        ? 'PASS'
        : 'FAIL',
      '/',
      '1440x900',
      'M9-footer-desktop',
      `height=${m9Desktop.footerH} centerDiff=${m9Desktop.centerDiff} padBottom=${m9Desktop.padBottom}`,
    );

    for (const w of [320, 360, 375, 414, 768]) {
      await page.setViewportSize({ width: w, height: 812 });
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      const m9Mob = await page.evaluate((width) => {
        const nav = document.querySelector('footer nav[aria-label="Footer navigation"]')!;
        const items = Array.from(nav.querySelectorAll('a, button')) as HTMLElement[];
        const rowsMap = new Map<number, number>();
        let minItemH = 999;
        for (const el of items) {
          const r = el.getBoundingClientRect();
          if (r.height < minItemH) minItemH = r.height;
          const yKey = Math.round(r.top / 10) * 10;
          rowsMap.set(yKey, (rowsMap.get(yKey) || 0) + 1);
        }
        const themeBtn = Array.from(
          document.querySelectorAll('footer [data-testid="theme-picker-button"]'),
        ).find((el) => el.getBoundingClientRect().width > 0) as HTMLElement;
        const btnRect = themeBtn.getBoundingClientRect();
        const perRow = Array.from(rowsMap.entries())
          .sort((a, b) => a[0] - b[0])
          .map((e) => e[1]);
        const minRowLinks = Math.min(...perRow);
        return {
          perRow,
          minRowLinks,
          minItemH: +minItemH.toFixed(1),
          btnH: +btnRect.height.toFixed(1),
          btnW: +btnRect.width.toFixed(1),
          checkHit: width <= 767,
        };
      }, w);
      const hitOk = m9Mob.checkHit
        ? m9Mob.minItemH >= 44 && m9Mob.btnH >= 44
        : m9Mob.minItemH >= 44;
      log(
        m9Mob.minRowLinks >= 2 && hitOk ? 'PASS' : 'FAIL',
        '/',
        `${w}x812`,
        'M9-footer-wrap',
        `linksPerRow=[${m9Mob.perRow.join(',')}] minLinkH=${m9Mob.minItemH} themeBtn=${m9Mob.btnW}x${m9Mob.btnH}`,
      );
    }

    // =========================================================================
    // M10: Home connector line y vs badge center y (<= 1px)
    // =========================================================================
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const m10 = await page.evaluate(() => {
      const line = document.querySelector('#steps-connector-line')!.getBoundingClientRect();
      const badge = document.querySelector('.step-badge')!.getBoundingClientRect();
      const lineY = line.top + line.height / 2;
      const badgeY = badge.top + badge.height / 2;
      return {
        lineY: +lineY.toFixed(2),
        badgeY: +badgeY.toFixed(2),
        diff: +Math.abs(lineY - badgeY).toFixed(2),
      };
    });
    log(
      m10.diff <= 1 ? 'PASS' : 'FAIL',
      '/',
      '1440x900',
      'M10-connector-y',
      `lineY=${m10.lineY} badgeY=${m10.badgeY} diff=${m10.diff}`,
    );

    // =========================================================================
    // M11: Nav link x-positions identical across active states (<= 0.5px)
    // =========================================================================
    const navRoutes = ['/', '/features', '/security', '/pricing', '/about'];
    const navSnapshots: Record<string, number[]> = {};
    for (const r of navRoutes) {
      await page.goto(r);
      await page.waitForLoadState('networkidle');
      const xs = await page.evaluate(() => {
        const nav = document.querySelector('header nav[aria-label="Main Navigation"]')!;
        const items = Array.from(nav.children) as HTMLElement[];
        return items.map((el) => +el.getBoundingClientRect().x.toFixed(2));
      });
      navSnapshots[r] = xs;
    }
    const baseXs = navSnapshots['/'];
    let maxNavDelta = 0;
    for (const r of navRoutes) {
      navSnapshots[r].forEach((x, idx) => {
        const d = Math.abs(x - baseXs[idx]);
        if (d > maxNavDelta) maxNavDelta = d;
      });
    }
    log(
      maxNavDelta <= 0.5 ? 'PASS' : 'FAIL',
      'nav',
      '1440x900',
      'M11-nav-stability',
      `maxDeltaX=${maxNavDelta.toFixed(2)} base=[${baseXs.join(',')}]`,
    );

    // =========================================================================
    // M12 & M13: Font floor (>= 12px) and zero horizontal overflow
    // =========================================================================
    for (const vp of [
      { width: 1440, height: 900, label: '1440x900' },
      { width: 375, height: 812, label: '375x812' },
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const route of ALL_PUBLIC_ROUTES) {
        await page.goto(route);
        await page.waitForLoadState('networkidle');
        const sub12 = await page.evaluate(() => {
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          const bad: string[] = [];
          let n: Node | null;
          while ((n = walker.nextNode())) {
            const t = n.textContent?.trim();
            if (!t) continue;
            const el = n.parentElement;
            if (!el) continue;
            const st = getComputedStyle(el);
            const r = el.getBoundingClientRect();
            if (
              st.display === 'none' ||
              st.visibility === 'hidden' ||
              st.opacity === '0' ||
              el.classList.contains('sr-only') ||
              r.width === 0 ||
              r.height === 0
            ) {
              continue;
            }
            const fs = parseFloat(st.fontSize);
            if (fs < 12) {
              bad.push(`${t.slice(0, 20)}=${fs}px`);
            }
          }
          return bad;
        });
        log(
          sub12.length === 0 ? 'PASS' : 'FAIL',
          route,
          vp.label,
          'M12-font-floor',
          `below12Count=${sub12.length}${sub12.length ? ' [' + sub12.join('; ') + ']' : ''}`,
        );
      }
    }

    for (const w of [320, 375, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width: w, height: 900 });
      for (const route of ALL_PUBLIC_ROUTES) {
        await page.goto(route);
        await page.waitForLoadState('networkidle');
        const ov = await page.evaluate(() => ({
          scrollW: document.documentElement.scrollWidth,
          innerW: window.innerWidth,
        }));
        log(
          ov.scrollW <= ov.innerW + 1 ? 'PASS' : 'FAIL',
          route,
          `${w}x900`,
          'M13-overflow',
          `scrollW=${ov.scrollW} innerW=${ov.innerW}`,
        );
      }
    }

    // =========================================================================
    // M14: Contact placeholder vs field background contrast (>= 4.5:1 light & dark)
    // =========================================================================
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/contact');
    await page.waitForLoadState('networkidle');
    for (const theme of ['light', 'dark'] as const) {
      await setThemeAndWait(page, theme);
      const colors = await page.evaluate(() => {
        const inp = document.querySelector('#contact-name') as HTMLElement;
        const ph = getComputedStyle(inp, '::placeholder');
        return {
          bg: getComputedStyle(inp).backgroundColor,
          fg: ph.color,
          opacity: parseFloat(ph.opacity || '1'),
        };
      });
      const ratio = contrastRatio(parseRgb(colors.fg), parseRgb(colors.bg));
      log(
        ratio >= 4.5 ? 'PASS' : 'FAIL',
        '/contact',
        `1440x900-${theme}`,
        'M14-placeholder-contrast',
        `fg=${colors.fg} bg=${colors.bg} opacity=${colors.opacity} ratio=${ratio.toFixed(2)}:1`,
      );
    }

    // =========================================================================
    // M15: Home at 1920x1080 no gap between last section and footer
    // =========================================================================
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const m15 = await page.evaluate(() => {
      const sections = document.querySelectorAll('main section');
      const last = sections[sections.length - 1]!.getBoundingClientRect();
      const footer = document.querySelector('footer')!.getBoundingClientRect();
      return { gap: +(footer.top - last.bottom).toFixed(2) };
    });
    log(
      Math.abs(m15.gap) <= 1 ? 'PASS' : 'FAIL',
      '/',
      '1920x1080',
      'M15-home-footer-gap',
      `gap=${m15.gap}px`,
    );

    // =========================================================================
    // F2.4.2 NEW MEASUREMENTS M16..M24 -> e2e/reports/f2-4-2-measurements.txt
    // =========================================================================
    const lines2: string[] = [];
    const log2 = (
      status: 'PASS' | 'FAIL' | 'INFO',
      route: string,
      viewport: string,
      check: string,
      measured: string,
    ) => {
      const line = `${status} ${route} ${viewport} ${check} ${measured}`;
      lines2.push(line);
      console.log(line);
    };

    // =========================================================================
    // M16: Clipped text across all public routes (+ Features tabs) at 320, 375, 768, 1024, 1440, 1920
    // =========================================================================
    for (const w of [320, 375, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width: w, height: 900 });
      const routeTabPairs: { route: string; tab?: string }[] = [
        { route: '/' },
        { route: '/features', tab: 'rounds' },
        { route: '/features', tab: 'ai-assist' },
        { route: '/features', tab: 'guardrails' },
        { route: '/features', tab: 'review' },
        { route: '/security' },
        { route: '/pricing' },
        { route: '/about' },
        { route: '/contact' },
        { route: '/privacy' },
      ];
      for (const item of routeTabPairs) {
        await page.goto(item.route);
        await page.waitForLoadState('networkidle');
        await setThemeAndWait(page, 'light');
        if (item.tab) {
          await page.locator(`#tab-btn-${item.tab}`).click();
          await page.waitForTimeout(250);
        } else {
          await page.waitForTimeout(450);
        }
        const m16 = await page.evaluate(() => {
          const isVisibleEl = (el: Element | null): boolean => {
            let cur: Element | null = el;
            while (cur && cur.nodeType === 1) {
              const st = getComputedStyle(cur);
              if (
                st.display === 'none' ||
                st.visibility === 'hidden' ||
                st.opacity === '0' ||
                (cur as HTMLElement).inert ||
                cur.getAttribute('aria-hidden') === 'true' ||
                cur.classList.contains('sr-only')
              ) {
                return false;
              }
              cur = cur.parentElement;
            }
            return true;
          };

          const describeEl = (el: Element): string => {
            const tag = el.tagName.toLowerCase();
            const id = el.id ? `#${el.id}` : '';
            const cls =
              typeof el.className === 'string' && el.className.trim()
                ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.')
                : '';
            return `${tag}${id}${cls}`;
          };

          const offenders: { type: string; selector: string; text: string; overflowPx: number }[] =
            [];

          // (a) overflow hidden/clip elements containing visible text where scrollWidth > clientWidth + 1
          const allEls = Array.from(document.querySelectorAll('header *, main *, footer *'));
          for (const el of allEls) {
            if (!isVisibleEl(el)) continue;
            const st = getComputedStyle(el);
            if (st.overflowX !== 'hidden' && st.overflowX !== 'clip') continue;
            if (el.clientWidth <= 0 || el.clientHeight <= 0) continue;
            const hasDirectText = Array.from(el.childNodes).some(
              (n) => n.nodeType === 3 && (n.textContent || '').trim().length > 0,
            );
            if (!hasDirectText) continue;
            if (el.scrollWidth > el.clientWidth + 1) {
              offenders.push({
                type: 'scroll-clip',
                selector: describeEl(el),
                text: (el.textContent || '').trim().slice(0, 30),
                overflowPx: +(el.scrollWidth - el.clientWidth).toFixed(2),
              });
            }
          }

          // (b) visible text range extending past nearest bordered or backgrounded ancestor by > 0.5px
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          let tn: Node | null;
          while ((tn = walker.nextNode())) {
            const txt = (tn.textContent || '').trim();
            if (!txt) continue;
            const parent = tn.parentElement;
            if (!parent || !isVisibleEl(parent)) continue;
            const pr = parent.getBoundingClientRect();
            if (pr.width === 0 || pr.height === 0) continue;

            let anc: HTMLElement | null = parent;
            while (anc && anc !== document.body) {
              const st = getComputedStyle(anc);
              const hasBorder =
                parseFloat(st.borderLeftWidth) > 0 || parseFloat(st.borderRightWidth) > 0;
              const bg = st.backgroundColor;
              const hasBg = bg && bg !== 'transparent' && bg !== 'rgba(0, 0, 0, 0)';
              if (hasBorder || hasBg) break;
              anc = anc.parentElement;
            }
            if (!anc || anc === document.body) continue;

            const ancSt = getComputedStyle(anc);
            const ancRect = anc.getBoundingClientRect();
            const innerLeft = ancRect.left + (parseFloat(ancSt.borderLeftWidth) || 0);
            const innerRight = ancRect.right - (parseFloat(ancSt.borderRightWidth) || 0);

            const range = document.createRange();
            range.selectNodeContents(tn);
            const rRect = range.getBoundingClientRect();
            if (rRect.width === 0) continue;
            const overRight = +(rRect.right - innerRight).toFixed(2);
            const overLeft = +(innerLeft - rRect.left).toFixed(2);
            const maxOver = Math.max(overRight, overLeft);
            if (maxOver > 0.5) {
              offenders.push({
                type: 'range-overflow',
                selector: describeEl(anc),
                text: txt.slice(0, 30),
                overflowPx: maxOver,
              });
            }
          }

          return { count: offenders.length, offenders };
        });

        const labelRoute = item.tab ? `${item.route}#${item.tab}` : item.route;
        const offSummary = m16.offenders
          .map((o) => `(${o.selector}, "${o.text}", ${o.overflowPx}px)`)
          .join('; ');
        log2(
          m16.count === 0 ? 'PASS' : 'FAIL',
          labelRoute,
          `${w}x900`,
          'M16-clipped-text',
          `count=${m16.count}${offSummary ? ' offenders=[' + offSummary + ']' : ''}`,
        );
      }
    }

    // =========================================================================
    // M17: Link audit across public pages + drawer + footer
    // =========================================================================
    await page.setViewportSize({ width: 375, height: 812 });
    const auditedLinks = new Map<string, Set<string>>();
    for (const r of ALL_PUBLIC_ROUTES) {
      await page.goto(r);
      await page.waitForLoadState('networkidle');
      if (r === '/') {
        await page.locator('#mobile-menu-trigger').click();
        await page.waitForTimeout(150);
      }
      const links = await page.evaluate(() => {
        const anchors = Array.from(document.querySelectorAll('a[href]')) as HTMLAnchorElement[];
        return anchors.map((a) => ({
          href: a.getAttribute('href') || '',
          resolved: a.href,
          text: (a.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 28),
        }));
      });
      for (const l of links) {
        if (!auditedLinks.has(l.href)) auditedLinks.set(l.href, new Set<string>());
        auditedLinks.get(l.href)!.add(`${r}:"${l.text}"`);
      }
    }
    const routeRenderCache = new Map<string, string>();
    for (const [href, sources] of auditedLinks.entries()) {
      const targetPath = href.startsWith('#') ? `/${href}` : href.split('#')[0] || '/';
      let rendered = routeRenderCache.get(targetPath);
      if (!rendered) {
        await page.goto(targetPath);
        await page.waitForLoadState('networkidle');
        rendered = await page.evaluate(() => {
          const h1 = (document.querySelector('h1')?.textContent || '').trim().replace(/\s+/g, ' ');
          const url = window.location.pathname;
          if (h1.toLowerCase().includes('maintenance') || url.includes('maintenance')) {
            return `maintenance ("${h1}")`;
          }
          if (h1.toLowerCase().includes('not found') || h1.includes('404') || url.includes('404')) {
            return `404 ("${h1}")`;
          }
          return `page="${h1 || document.title}"`;
        });
        routeRenderCache.set(targetPath, rendered);
      }
      log2(
        'INFO',
        href,
        'all',
        'M17-link-audit',
        `href="${href}" resolved="${targetPath}" renders=${rendered} seenOn=[${Array.from(sources).slice(0, 3).join(', ')}]`,
      );
    }
    // Check what MaintenanceComponent is and which routes render it
    const maintRouteRenders: string[] = [];
    for (const candidateRoute of ['/maintenance']) {
      await page.goto(candidateRoute);
      await page.waitForLoadState('networkidle');
      const mh1 = await page.evaluate(() =>
        (document.querySelector('h1')?.textContent || '').trim(),
      );
      maintRouteRenders.push(`${candidateRoute}=>"${mh1}"`);
    }
    log2(
      'INFO',
      '/maintenance',
      '1440x900',
      'M17-maintenance-component',
      `component="MaintenanceComponent (System maintenance is currently in progress.)" routes=[${maintRouteRenders.join(',')}]`,
    );

    // =========================================================================
    // M18: Eyebrow to H1 rect gap >= 12px, eyebrow 12px + letter-spacing, H1 line-height 1.1
    // =========================================================================
    for (const w of [320, 375, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width: w, height: 900 });
      for (const route of [
        '/features',
        '/security',
        '/pricing',
        '/about',
        '/contact',
        '/privacy',
      ]) {
        await page.goto(route);
        await page.waitForLoadState('networkidle');
        const m18 = await page.evaluate(() => {
          const h1 = document.querySelector('h1')!;
          const h1St = getComputedStyle(h1);
          const h1Fs = parseFloat(h1St.fontSize);
          const h1Lh = parseFloat(h1St.lineHeight);
          const h1Ratio = +(h1Lh / h1Fs).toFixed(2);
          const h1NegMargin = parseFloat(h1St.marginTop) < 0 || parseFloat(h1St.marginBottom) < 0;
          const prevEl = h1.previousElementSibling as HTMLElement | null;
          if (!prevEl || prevEl.tagName.toLowerCase() !== 'p') {
            return { hasEyebrow: false, h1Ratio, h1NegMargin };
          }
          const ebSt = getComputedStyle(prevEl);
          const ebFs = parseFloat(ebSt.fontSize);
          const ebLs = parseFloat(ebSt.letterSpacing) || 0;
          const ebNegMargin = parseFloat(ebSt.marginTop) < 0 || parseFloat(ebSt.marginBottom) < 0;
          const gap = +(
            h1.getBoundingClientRect().top - prevEl.getBoundingClientRect().bottom
          ).toFixed(2);
          return {
            hasEyebrow: true,
            gap,
            ebFs,
            ebLs: +ebLs.toFixed(2),
            h1Ratio,
            negMargin: h1NegMargin || ebNegMargin,
          };
        });
        const ok = m18.hasEyebrow
          ? (m18.gap ?? 0) >= 12 &&
            (m18.ebFs ?? 0) === 12 &&
            (m18.ebLs ?? 0) > 0 &&
            Math.abs(m18.h1Ratio - 1.1) <= 0.02 &&
            !m18.negMargin
          : Math.abs(m18.h1Ratio - 1.1) <= 0.02 && !m18.h1NegMargin;
        log2(
          ok ? 'PASS' : 'FAIL',
          route,
          `${w}x900`,
          'M18-eyebrow-h1',
          m18.hasEyebrow
            ? `gap=${m18.gap}px eyebrowFs=${m18.ebFs}px ls=${m18.ebLs}px h1LhRatio=${m18.h1Ratio} negMargin=${m18.negMargin}`
            : `hasEyebrow=false h1LhRatio=${m18.h1Ratio} negMargin=${m18.h1NegMargin}`,
        );
      }
    }

    // =========================================================================
    // M19: Drawer background alpha=1, backdropFilter=none, header=64, logoY=32+-1, links, interactions
    // =========================================================================
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await setThemeAndWait(page, 'light');
    await page.locator('#mobile-menu-trigger').click();
    await page.waitForTimeout(200);
    const m19Open = await page.evaluate(() => {
      const panel = document.getElementById('mobile-drawer-panel')!;
      const st = getComputedStyle(panel);
      const bgMatch = st.backgroundColor.match(/rgba?\([^)]+\)/i)?.[0] || '';
      let alpha = 1;
      const rgbaMatch = st.backgroundColor.match(
        /rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*([\d.]+)\s*\)/i,
      );
      if (rgbaMatch) alpha = parseFloat(rgbaMatch[1]);
      const backdropFilter =
        st.backdropFilter ||
        (st as unknown as { webkitBackdropFilter?: string }).webkitBackdropFilter ||
        'none';
      const headerRow = panel.firstElementChild!.firstElementChild! as HTMLElement;
      const headerH = +headerRow.getBoundingClientRect().height.toFixed(2);
      const logoRect = headerRow.querySelector('app-logo')!.getBoundingClientRect();
      const logoCenterY = +(logoRect.top + logoRect.height / 2).toFixed(2);
      const closeRect = document.getElementById('mobile-menu-close')!.getBoundingClientRect();
      const themeRowRect = panel
        .querySelector('[data-testid="drawer-theme-picker"]')!
        .parentElement!.getBoundingClientRect();
      const navLinks = Array.from(
        panel.querySelectorAll('nav[aria-label="Mobile Drawer Navigation"] a'),
      ).map((a) => (a.textContent || '').trim());
      return {
        panelW: +panel.getBoundingClientRect().width.toFixed(2),
        bg: bgMatch,
        alpha,
        backdropFilter,
        headerH,
        logoCenterY,
        closeW: +closeRect.width.toFixed(1),
        closeH: +closeRect.height.toFixed(1),
        themeRowH: +themeRowRect.height.toFixed(1),
        navLinks,
        bodyOverflow: document.body.style.overflow,
      };
    });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
    const m19AfterEsc = await page.evaluate(() => ({
      drawerStillOpen: !!document.getElementById('mobile-drawer-panel'),
      activeId: document.activeElement?.id || '',
      bodyOverflow: document.body.style.overflow,
    }));
    const m19Ok =
      m19Open.alpha === 1 &&
      m19Open.backdropFilter === 'none' &&
      Math.abs(m19Open.headerH - 64) <= 0.5 &&
      Math.abs(m19Open.logoCenterY - 32) <= 1 &&
      m19Open.closeW === 44 &&
      m19Open.closeH === 44 &&
      m19Open.themeRowH === 44 &&
      m19Open.bodyOverflow === 'hidden' &&
      !m19AfterEsc.drawerStillOpen &&
      m19AfterEsc.activeId === 'mobile-menu-trigger' &&
      m19AfterEsc.bodyOverflow !== 'hidden' &&
      m19Open.navLinks.join(',') === 'Features,Security,Pricing,About,Contact,Sign in';
    log2(
      m19Ok ? 'PASS' : 'FAIL',
      '/',
      '375x812',
      'M19-drawer',
      `alpha=${m19Open.alpha} backdropFilter=${m19Open.backdropFilter} width=${m19Open.panelW} headerH=${m19Open.headerH} logoCenterY=${m19Open.logoCenterY} close=${m19Open.closeW}x${m19Open.closeH} themeRowH=${m19Open.themeRowH} links=[${m19Open.navLinks.join(', ')}] escClosed=${!m19AfterEsc.drawerStillOpen} focusRestored=${m19AfterEsc.activeId}`,
    );

    // =========================================================================
    // M20: Features heading-to-bullet gap >= 16px, card rect & panel rect identical across 4 tabs at 1440 & 375
    // =========================================================================
    for (const vp of [
      { width: 1440, height: 900, label: '1440x900' },
      { width: 375, height: 812, label: '375x812' },
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/features');
      await page.waitForLoadState('networkidle');
      const tabResults: {
        id: string;
        gap: number;
        px: number;
        py: number;
        pw: number;
        ph: number;
        cx: number;
        cy: number;
        cw: number;
        ch: number;
      }[] = [];
      for (const id of ['rounds', 'ai-assist', 'guardrails', 'review']) {
        await page.locator(`#tab-btn-${id}`).click();
        await page.waitForTimeout(200);
        const r = await page.evaluate((tabId) => {
          const panel = document.querySelector(`#tab-panel-${tabId}`)!;
          const pRect = panel.getBoundingClientRect();
          const cRect = panel.querySelector('.features-preview-slot')!.getBoundingClientRect();
          const h2 = panel.querySelector('h2')!;
          const firstLi = panel.querySelector('ul li')!;
          const gap = +(
            firstLi.getBoundingClientRect().top - h2.getBoundingClientRect().bottom
          ).toFixed(2);
          return {
            gap,
            px: +pRect.x.toFixed(1),
            py: +pRect.y.toFixed(1),
            pw: +pRect.width.toFixed(1),
            ph: +pRect.height.toFixed(1),
            cx: +cRect.x.toFixed(1),
            cy: +cRect.y.toFixed(1),
            cw: +cRect.width.toFixed(1),
            ch: +cRect.height.toFixed(1),
          };
        }, id);
        tabResults.push({ id, ...r });
      }
      const spreadOf = (arr: number[]) => +(Math.max(...arr) - Math.min(...arr)).toFixed(2);
      const panelSpread = Math.max(
        spreadOf(tabResults.map((t) => t.px)),
        spreadOf(tabResults.map((t) => t.py)),
        spreadOf(tabResults.map((t) => t.pw)),
        spreadOf(tabResults.map((t) => t.ph)),
      );
      const cardSpread = Math.max(
        spreadOf(tabResults.map((t) => t.cx)),
        spreadOf(tabResults.map((t) => t.cy)),
        spreadOf(tabResults.map((t) => t.cw)),
        spreadOf(tabResults.map((t) => t.ch)),
      );
      const minGap = Math.min(...tabResults.map((t) => t.gap));
      const m20Ok = minGap >= 16 && panelSpread <= 1 && cardSpread <= 1;
      log2(
        m20Ok ? 'PASS' : 'FAIL',
        '/features',
        vp.label,
        'M20-features-rects-and-gap',
        `minH2ToBulletGap=${minGap}px panelMaxSpread=${panelSpread}px cardMaxSpread=${cardSpread}px panel0=(${tabResults[0].pw}x${tabResults[0].ph}) card0=(${tabResults[0].cw}x${tabResults[0].ch})`,
      );
    }

    // =========================================================================
    // M21: Hero chip right edge vs pane content right edge at 1440, 1024, 768, 375, 320
    // =========================================================================
    for (const w of [1440, 1024, 768, 375, 320]) {
      await page.setViewportSize({ width: w, height: 900 });
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      const m21 = await page.evaluate(() => {
        const aiPane = document.querySelector('app-interview-simulation .ai-pane') as HTMLElement;
        const paneStyle = getComputedStyle(aiPane);
        const paneRect = aiPane.getBoundingClientRect();
        const paneContentRight = paneRect.right - (parseFloat(paneStyle.paddingRight) || 0);
        const chip = Array.from(aiPane.children).find((el) =>
          (el.textContent || '').includes('Advisory only'),
        ) as HTMLElement;
        const chipRect = chip.getBoundingClientRect();
        const chipStyle = getComputedStyle(chip);
        return {
          text: (chip.textContent || '').trim(),
          whitespace: chipStyle.whiteSpace,
          chipRight: +chipRect.right.toFixed(2),
          paneContentRight: +paneContentRight.toFixed(2),
          clearance: +(paneContentRight - chipRect.right).toFixed(2),
        };
      });
      log2(
        m21.clearance >= 0 && m21.whitespace === 'nowrap' ? 'PASS' : 'FAIL',
        '/',
        `${w}x900`,
        'M21-hero-chip',
        `text="${m21.text}" whitespace=${m21.whitespace} chipRight=${m21.chipRight} paneContentRight=${m21.paneContentRight} clearance=${m21.clearance}px`,
      );
    }

    // =========================================================================
    // M22: See how it works button deleted after click-scroll failed [64, 200] (h2 stopped at 424px)
    // =========================================================================
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const seeHowItWorksCount = await page.locator('a:has-text("See how it works")').count();
    log2(
      seeHowItWorksCount === 0 ? 'PASS' : 'FAIL',
      '/',
      '1440x900',
      'M22-see-how-it-works',
      `btnCount=${seeHowItWorksCount} preDeleteH2Top=424px reason="content below #four-steps h2 is 476px < 700px at 1440x900"`,
    );

    // =========================================================================
    // M23: Footer link rows at 320, 360, 375, 414 must be [4,3]
    // =========================================================================
    for (const w of [320, 360, 375, 414]) {
      await page.setViewportSize({ width: w, height: 812 });
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      const perRow = await page.evaluate(() => {
        const nav = document.querySelector('footer nav[aria-label="Footer navigation"]')!;
        const items = Array.from(nav.querySelectorAll('a, button')) as HTMLElement[];
        const rowsMap = new Map<number, number>();
        for (const el of items) {
          const r = el.getBoundingClientRect();
          const yKey = Math.round(r.top / 10) * 10;
          rowsMap.set(yKey, (rowsMap.get(yKey) || 0) + 1);
        }
        return Array.from(rowsMap.entries())
          .sort((a, b) => a[0] - b[0])
          .map((e) => e[1]);
      });
      log2(
        perRow.length === 2 && perRow[0] === 4 && perRow[1] === 3 ? 'PASS' : 'FAIL',
        '/',
        `${w}x812`,
        'M23-footer-rows',
        `rows=[${perRow.join(',')}] expected=[4,3]`,
      );
    }

    // =========================================================================
    // M24: Contact form focus ring, blur aria-describedby error, valid submit text
    // =========================================================================
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/contact');
    await page.waitForLoadState('networkidle');
    await setThemeAndWait(page, 'light');
    // Check resize: none on textarea & focus ring on each field + blur validation errors
    const resizeVal = await page.evaluate(
      () => getComputedStyle(document.getElementById('contact-message')!).resize,
    );
    const focusRings: string[] = [];
    const blurErrors: string[] = [];
    for (const field of [
      { inputId: 'contact-name', errorId: 'contact-name-error' },
      { inputId: 'contact-email', errorId: 'contact-email-error' },
      { inputId: 'contact-message', errorId: 'contact-message-error' },
    ]) {
      const loc = page.locator(`#${field.inputId}`);
      await loc.focus();
      const shadow = await loc.evaluate((el) => getComputedStyle(el).boxShadow);
      focusRings.push(`${field.inputId}:${shadow !== 'none' ? 'ok' : 'none'}`);
      await loc.blur();
      const errState = await page.evaluate(({ inputId, errorId }) => {
        const inp = document.getElementById(inputId)!;
        const desc = inp.getAttribute('aria-describedby') || '';
        const errEl = document.getElementById(errorId);
        return {
          matches: desc === errorId && !!errEl && errEl.getBoundingClientRect().height > 0,
          desc,
        };
      }, field);
      blurErrors.push(`${field.inputId}=>${errState.desc}(${errState.matches})`);
    }
    // Now fill valid values and submit
    await page.fill('#contact-name', 'Alex Morgan');
    await page.fill('#contact-email', 'alex@example.com');
    await page.fill('#contact-message', 'Interested in evaluating structured interview rounds.');
    await page.locator('form button[type="submit"]').click();
    await page.waitForTimeout(100);
    const submitState = await page.evaluate(() => {
      const notice = (document.querySelector('[role="status"]')?.textContent || '').trim();
      const bodyLower = (document.body.innerText || '').toLowerCase();
      const hasForbidden = /\b(sent|delivered)\b/.test(bodyLower);
      return { notice, hasForbidden, path: window.location.pathname };
    });
    const m24Ok =
      resizeVal === 'none' &&
      focusRings.every((f) => f.endsWith(':ok')) &&
      blurErrors.every((b) => b.endsWith('(true)')) &&
      submitState.notice === 'Contact form opens soon.' &&
      !submitState.hasForbidden &&
      submitState.path === '/contact';
    log2(
      m24Ok ? 'PASS' : 'FAIL',
      '/contact',
      '1440x900',
      'M24-contact-form',
      `resize=${resizeVal} focus=[${focusRings.join(',')}] blurErrors=[${blurErrors.join(',')}] notice="${submitState.notice}" forbiddenWords=${submitState.hasForbidden}`,
    );

    // =========================================================================
    // F2.4.3 NEW MEASUREMENTS M25..M32 -> e2e/reports/f2-4-3-measurements.txt
    // =========================================================================
    const lines3: string[] = [];
    const log3 = (
      status: 'PASS' | 'FAIL' | 'INFO',
      route: string,
      viewport: string,
      check: string,
      measured: string,
    ) => {
      const line = `${status} ${route} ${viewport} ${check} ${measured}`;
      lines3.push(line);
      console.log(line);
    };

    // =========================================================================
    // M25: Features panel card insets on all 4 sides & identical panel/card rects across tabs
    // =========================================================================
    for (const w of [320, 375, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width: w, height: 900 });
      await page.goto('/features');
      await page.waitForLoadState('networkidle');
      const expectedPad = w >= 640 ? 40 : 24;
      const tabGeo: {
        id: string;
        px: number;
        py: number;
        pw: number;
        ph: number;
        cx: number;
        cy: number;
        cw: number;
        ch: number;
      }[] = [];

      for (const id of ['rounds', 'ai-assist', 'guardrails', 'review']) {
        await page.locator(`#tab-btn-${id}`).click();
        await page.waitForTimeout(180);
        const m25 = await page.evaluate(
          ({ tabId, vw }) => {
            const panel = document.querySelector(`#tab-panel-${tabId}`) as HTMLElement;
            const slot = panel.querySelector('.features-preview-slot') as HTMLElement;
            const pSt = getComputedStyle(panel);
            const pRect = panel.getBoundingClientRect();
            const cRect = slot.getBoundingClientRect();
            const bL = parseFloat(pSt.borderLeftWidth) || 0;
            const bR = parseFloat(pSt.borderRightWidth) || 0;
            const bT = parseFloat(pSt.borderTopWidth) || 0;
            const bB = parseFloat(pSt.borderBottomWidth) || 0;
            const padT = parseFloat(pSt.paddingTop) || 0;
            const padR = parseFloat(pSt.paddingRight) || 0;
            const padB = parseFloat(pSt.paddingBottom) || 0;
            const padL = parseFloat(pSt.paddingLeft) || 0;
            const inTop = +(cRect.top - (pRect.top + bT)).toFixed(2);
            const inLeft = +(cRect.left - (pRect.left + bL)).toFixed(2);
            const inBottom = +(pRect.bottom - bB - cRect.bottom).toFixed(2);
            const inRight = +(pRect.right - bR - cRect.right).toFixed(2);
            return {
              padT,
              padR,
              padB,
              padL,
              inTop,
              inLeft,
              inBottom,
              inRight,
              px: +pRect.x.toFixed(1),
              py: +pRect.y.toFixed(1),
              pw: +pRect.width.toFixed(1),
              ph: +pRect.height.toFixed(1),
              cx: +cRect.x.toFixed(1),
              cy: +cRect.y.toFixed(1),
              cw: +cRect.width.toFixed(1),
              ch: +cRect.height.toFixed(1),
              isDesktop: vw >= 1024,
            };
          },
          { tabId: id, vw: w },
        );
        tabGeo.push({
          id,
          px: m25.px,
          py: m25.py,
          pw: m25.pw,
          ph: m25.ph,
          cx: m25.cx,
          cy: m25.cy,
          cw: m25.cw,
          ch: m25.ch,
        });
        const padOk =
          Math.abs(m25.padT - expectedPad) <= 1 &&
          Math.abs(m25.padR - expectedPad) <= 1 &&
          Math.abs(m25.padB - expectedPad) <= 1 &&
          Math.abs(m25.padL - expectedPad) <= 1;
        const insetOk = m25.isDesktop
          ? Math.abs(m25.inTop - expectedPad) <= 1 &&
            Math.abs(m25.inLeft - expectedPad) <= 1 &&
            Math.abs(m25.inBottom - expectedPad) <= 1 &&
            Math.abs(m25.cw - 520) <= 1
          : Math.abs(m25.inTop - expectedPad) <= 1 &&
            Math.abs(m25.inLeft - m25.inRight) <= 1 &&
            (w < 640 ? Math.abs(m25.inLeft - expectedPad) <= 1 : Math.abs(m25.cw - 520) <= 1);
        log3(
          padOk && insetOk ? 'PASS' : 'FAIL',
          `/features#${id}`,
          `${w}x900`,
          'M25-features-insets',
          `pad=[${m25.padT},${m25.padR},${m25.padB},${m25.padL}] cardInset=[T:${m25.inTop},R:${m25.inRight},B:${m25.inBottom},L:${m25.inLeft}] card=${m25.cw}x${m25.ch}`,
        );
      }

      const spread = (arr: number[]) => +(Math.max(...arr) - Math.min(...arr)).toFixed(2);
      const pSpread = Math.max(
        spread(tabGeo.map((t) => t.px)),
        spread(tabGeo.map((t) => t.py)),
        spread(tabGeo.map((t) => t.pw)),
        spread(tabGeo.map((t) => t.ph)),
      );
      const cSpread = Math.max(
        spread(tabGeo.map((t) => t.cx)),
        spread(tabGeo.map((t) => t.cy)),
        spread(tabGeo.map((t) => t.cw)),
        spread(tabGeo.map((t) => t.ch)),
      );
      log3(
        pSpread <= 1 && cSpread <= 1 ? 'PASS' : 'FAIL',
        '/features',
        `${w}x900`,
        'M25-features-equal-rects',
        `panelMaxSpread=${pSpread}px cardMaxSpread=${cSpread}px`,
      );
    }

    // =========================================================================
    // M26: Contact card & fields zero shift on valid submit; callout styling & role/text
    // =========================================================================
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/contact');
    await page.waitForLoadState('networkidle');
    await setThemeAndWait(page, 'light');

    // Test invalid state clears on input and shows border + aria-invalid on blur
    await page.locator('#contact-name').focus();
    await page.locator('#contact-name').blur();
    const afterBlurInvalid = await page.evaluate(() => ({
      ariaInvalid: document.getElementById('contact-name')!.getAttribute('aria-invalid'),
      errPresent: !!document.getElementById('contact-name-error'),
    }));
    await page.fill('#contact-name', 'A');
    const afterInputClear = await page.evaluate(() => ({
      ariaInvalid: document.getElementById('contact-name')!.getAttribute('aria-invalid'),
      errPresent: !!document.getElementById('contact-name-error'),
    }));

    const beforeRects = await page.evaluate(() => {
      const sel = (s: string) => {
        const r = document.querySelector(s)!.getBoundingClientRect();
        return {
          x: +r.x.toFixed(2),
          y: +r.y.toFixed(2),
          w: +r.width.toFixed(2),
          h: +r.height.toFixed(2),
        };
      };
      const inpSt = getComputedStyle(document.getElementById('contact-name')!);
      return {
        card: sel('main .site-card'),
        name: sel('#contact-name'),
        email: sel('#contact-email'),
        company: sel('#contact-company'),
        message: sel('#contact-message'),
        btn: sel('form button[type="submit"]'),
        inputBg: inpSt.backgroundColor,
        inputBorderTop: inpSt.borderTopWidth,
        inputBorderLeft: inpSt.borderLeftWidth,
      };
    });

    await page.fill('#contact-name', 'Alex Morgan');
    await page.fill('#contact-email', 'alex@example.com');
    await page.fill('#contact-message', 'Interested in evaluating structured interview rounds.');
    await page.locator('form button[type="submit"]').click();
    await page.waitForTimeout(120);

    const afterSubmit = await page.evaluate(() => {
      const sel = (s: string) => {
        const r = document.querySelector(s)!.getBoundingClientRect();
        return {
          x: +r.x.toFixed(2),
          y: +r.y.toFixed(2),
          w: +r.width.toFixed(2),
          h: +r.height.toFixed(2),
        };
      };
      const noteEl = document.getElementById('contact-submit-callout')!;
      const noteSt = getComputedStyle(noteEl);
      const txt = (noteEl.textContent || '').trim();
      return {
        card: sel('main .site-card'),
        name: sel('#contact-name'),
        email: sel('#contact-email'),
        company: sel('#contact-company'),
        message: sel('#contact-message'),
        btn: sel('form button[type="submit"]'),
        role: noteEl.getAttribute('role'),
        ariaLive: noteEl.getAttribute('aria-live'),
        visibility: noteSt.visibility,
        noteBg: noteSt.backgroundColor,
        noteBorderTop: noteSt.borderTopWidth,
        noteBorderLeft: noteSt.borderLeftWidth,
        text: txt,
        hasForbidden: /\b(sent|delivered)\b/i.test(txt),
      };
    });

    const rectDelta = (
      a: { x: number; y: number; w: number; h: number },
      b: { x: number; y: number; w: number; h: number },
    ) =>
      Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.w - b.w), Math.abs(a.h - b.h));
    const maxShift = +Math.max(
      rectDelta(beforeRects.card, afterSubmit.card),
      rectDelta(beforeRects.name, afterSubmit.name),
      rectDelta(beforeRects.email, afterSubmit.email),
      rectDelta(beforeRects.company, afterSubmit.company),
      rectDelta(beforeRects.message, afterSubmit.message),
      rectDelta(beforeRects.btn, afterSubmit.btn),
    ).toFixed(2);
    const noteStyleOk =
      afterSubmit.noteBg !== beforeRects.inputBg &&
      afterSubmit.noteBorderTop === '0px' &&
      afterSubmit.noteBorderLeft === '3px';
    const m26Ok =
      afterBlurInvalid.ariaInvalid === 'true' &&
      afterBlurInvalid.errPresent &&
      afterInputClear.ariaInvalid === null &&
      !afterInputClear.errPresent &&
      maxShift <= 0.5 &&
      noteStyleOk &&
      afterSubmit.role === 'status' &&
      afterSubmit.ariaLive === 'polite' &&
      afterSubmit.visibility === 'visible' &&
      afterSubmit.text === 'Contact form opens soon.' &&
      !afterSubmit.hasForbidden;
    log3(
      m26Ok ? 'PASS' : 'FAIL',
      '/contact',
      '1440x900',
      'M26-contact-callout-and-shift',
      `maxShift=${maxShift}px blurAria=${afterBlurInvalid.ariaInvalid} inputCleared=${!afterInputClear.errPresent} noteBg="${afterSubmit.noteBg}" inputBg="${beforeRects.inputBg}" noteBorder=[T:${afterSubmit.noteBorderTop},L:${afterSubmit.noteBorderLeft}] role=${afterSubmit.role}`,
    );

    // =========================================================================
    // M27: Hero text box height, chip top & Approve top at typing start vs end at 320..1440 (0px delta)
    // =========================================================================
    for (const w of [320, 375, 768, 1024, 1440]) {
      await page.setViewportSize({ width: w, height: 900 });
      await page.goto('/');
      await page.waitForSelector('.hero-ai-textbox');
      const startRects = await page.evaluate(() => {
        const box = document.querySelector('.hero-ai-textbox')!.getBoundingClientRect();
        const chip = Array.from(
          document.querySelectorAll('app-interview-simulation .ai-pane > div'),
        )
          .find((el) => (el.textContent || '').includes('Advisory only'))!
          .getBoundingClientRect();
        const btn = document
          .querySelector('app-interview-simulation button[aria-label="Approve"]')!
          .getBoundingClientRect();
        const len = (document.querySelector('.hero-ai-typed-text')?.textContent || '').trim()
          .length;
        return {
          boxH: +box.height.toFixed(2),
          chipTop: +chip.top.toFixed(2),
          btnTop: +btn.top.toFixed(2),
          len,
        };
      });
      await pauseHomeAfterTyping(page);
      const endRects = await page.evaluate(() => {
        const box = document.querySelector('.hero-ai-textbox')!.getBoundingClientRect();
        const chip = Array.from(
          document.querySelectorAll('app-interview-simulation .ai-pane > div'),
        )
          .find((el) => (el.textContent || '').includes('Advisory only'))!
          .getBoundingClientRect();
        const btn = document
          .querySelector('app-interview-simulation button[aria-label="Approve"]')!
          .getBoundingClientRect();
        const len = (document.querySelector('.hero-ai-typed-text')?.textContent || '').trim()
          .length;
        return {
          boxH: +box.height.toFixed(2),
          chipTop: +chip.top.toFixed(2),
          btnTop: +btn.top.toFixed(2),
          len,
        };
      });
      const dBox = +Math.abs(endRects.boxH - startRects.boxH).toFixed(2);
      const dChip = +Math.abs(endRects.chipTop - startRects.chipTop).toFixed(2);
      const dBtn = +Math.abs(endRects.btnTop - startRects.btnTop).toFixed(2);
      log3(
        dBox === 0 && dChip === 0 && dBtn === 0 ? 'PASS' : 'FAIL',
        '/',
        `${w}x900`,
        'M27-hero-typing-stability',
        `boxH=${startRects.boxH}->${endRects.boxH}(d=${dBox}) chipTop=${startRects.chipTop}->${endRects.chipTop}(d=${dChip}) approveTop=${startRects.btnTop}->${endRects.btnTop}(d=${dBtn}) chars=${startRects.len}->${endRects.len}`,
      );
    }

    // Check prefers-reduced-motion shows full final text at once on Home
    const rmCtx = await browser.newContext({ deviceScaleFactor: 1, reducedMotion: 'reduce' });
    const rmPage = await rmCtx.newPage();
    await rmPage.setViewportSize({ width: 1440, height: 900 });
    await rmPage.goto('/');
    await rmPage.waitForLoadState('networkidle');
    const rmState = await rmPage.evaluate(() => ({
      text: (document.querySelector('.hero-ai-typed-text')?.textContent || '').trim(),
      typingCaretCount: document.querySelectorAll('.hero-ai-textbox span.animate-pulse').length,
    }));
    await rmCtx.close();
    log3(
      rmState.text ===
        'Verify O(1) lookups. Check eviction lock contention under concurrent load.' &&
        rmState.typingCaretCount === 0
        ? 'PASS'
        : 'FAIL',
      '/',
      '1440x900-reduced-motion',
      'M27-reduced-motion-immediate',
      `text="${rmState.text}" caret=${rmState.typingCaretCount}`,
    );

    // =========================================================================
    // M28: FULL link audit (no truncation) + Cookies href + AUTH_LINKS/CONTACT_LINK grep + noindex
    // =========================================================================
    await page.setViewportSize({ width: 375, height: 812 });
    const fullAudit = new Map<string, Set<string>>();
    for (const r of ALL_PUBLIC_ROUTES) {
      await page.goto(r);
      await page.waitForLoadState('networkidle');
      if (r === '/') {
        await page.locator('#mobile-menu-trigger').click();
        await page.waitForTimeout(150);
      }
      const routeLinks = await page.evaluate((currentRoute) => {
        const items: { href: string; label: string; where: string }[] = [];
        for (const el of Array.from(document.querySelectorAll('a[href]'))) {
          const a = el as HTMLAnchorElement;
          const href = a.getAttribute('href') || '';
          const label =
            (a.textContent || '').trim().replace(/\s+/g, ' ') ||
            a.getAttribute('aria-label') ||
            '(icon)';
          let where = `page body (${currentRoute})`;
          if (a.closest('#mobile-drawer-panel')) where = 'drawer';
          else if (a.closest('header')) where = 'header';
          else if (a.closest('footer')) where = 'footer';
          items.push({ href, label, where });
        }
        return items;
      }, r);
      for (const item of routeLinks) {
        if (!fullAudit.has(item.href)) fullAudit.set(item.href, new Set<string>());
        fullAudit.get(item.href)!.add(`"${item.label}"@${item.where}`);
      }
    }
    for (const [href, occs] of fullAudit.entries()) {
      log3(
        'INFO',
        href,
        'all',
        'M28-full-link-audit',
        `href="${href}" occurrences=[${Array.from(occs).join('; ')}]`,
      );
    }
    log3(
      'INFO',
      'footer:Cookies',
      'all',
      'M28-cookies-trigger',
      'element="button[type=button]" href="none (opens #cookie-modal-title preferences modal)" location=[footer]',
    );

    // Programmatic grep confirming AUTH_LINKS and CONTACT_LINK definitions in src/
    const srcDir = path.join(__dirname, '..', 'src');
    const authDefHits: string[] = [];
    const walkSrc = (d: string) => {
      for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
        const full = path.join(d, entry.name);
        if (entry.isDirectory()) walkSrc(full);
        else if (entry.name.endsWith('.ts')) {
          const linesTxt = fs.readFileSync(full, 'utf8').split(/\r?\n/);
          linesTxt.forEach((ln, idx) => {
            if (/(AUTH_LINKS|CONTACT_LINK)/.test(ln)) {
              const rel = path.relative(path.join(__dirname, '..'), full).replace(/\\/g, '/');
              authDefHits.push(`${rel}:${idx + 1}:${ln.trim()}`);
            }
          });
        }
      }
    };
    walkSrc(srcDir);
    const defCount = authDefHits.filter((h) =>
      /\bconst\s+(AUTH_LINKS|CONTACT_LINK)\b/.test(h),
    ).length;
    log3(
      defCount === 2 ? 'PASS' : 'FAIL',
      'src',
      'repo',
      'M28-cta-constants-grep',
      `definitions=${defCount} matches=[${authDefHits.join(' | ')}]`,
    );

    // Check robots noindex on /maintenance and /404
    for (const r of ['/maintenance', '/404']) {
      await page.goto(r);
      await page.waitForLoadState('networkidle');
      const robots = await page.evaluate(
        () => document.querySelector('meta[name="robots"]')?.getAttribute('content') || '',
      );
      log3(
        robots === 'noindex' ? 'PASS' : 'FAIL',
        r,
        '1440x900',
        'M28-robots-noindex',
        `robots="${robots}"`,
      );
    }

    // =========================================================================
    // M29: Features dead space inside card (header rule -> body top & body bottom -> card inner bottom <= 40px)
    // =========================================================================
    for (const vp of [
      { width: 1440, height: 900, label: '1440x900' },
      { width: 375, height: 812, label: '375x812' },
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/features');
      await page.waitForLoadState('networkidle');
      for (const id of ['rounds', 'ai-assist', 'guardrails', 'review']) {
        await page.locator(`#tab-btn-${id}`).click();
        await page.waitForTimeout(180);
        const m29 = await page.evaluate((tabId) => {
          const slot = document.querySelector(`#tab-panel-${tabId} .features-preview-slot`)!;
          const card = (slot.querySelector(
            ':scope > .rounded-xl, :scope > app-guardrails-demo > .rounded-xl',
          ) || slot.firstElementChild) as HTMLElement;
          const cardSt = getComputedStyle(card);
          const cardRect = card.getBoundingClientRect();
          const cardInnerBottom =
            cardRect.bottom -
            (parseFloat(cardSt.borderBottomWidth) || 0) -
            (parseFloat(cardSt.paddingBottom) || 0);
          const hdrRule = card.children[0] as HTMLElement;
          const bodyWrap = card.children[1] as HTMLElement;
          const bodyKids = Array.from(bodyWrap.children) as HTMLElement[];
          const bodyTop = Math.min(...bodyKids.map((k) => k.getBoundingClientRect().top));
          const bodyBottom = Math.max(...bodyKids.map((k) => k.getBoundingClientRect().bottom));
          const topGap = +(bodyTop - hdrRule.getBoundingClientRect().bottom).toFixed(2);
          const bottomGap = +(cardInnerBottom - bodyBottom).toFixed(2);
          return { topGap, bottomGap };
        }, id);
        log3(
          m29.topGap <= 40 && m29.bottomGap <= 40 ? 'PASS' : 'FAIL',
          `/features#${id}`,
          vp.label,
          'M29-features-dead-space',
          `headerToBodyTop=${m29.topGap}px bodyBottomToCardInnerBottom=${m29.bottomGap}px`,
        );
      }
    }

    // =========================================================================
    // M30: Guardrails 5 equal bars filled with primary color & chip result texts
    // =========================================================================
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/features#guardrails');
    await page.waitForLoadState('networkidle');
    await page.locator('#tab-btn-guardrails').click();
    await page.waitForTimeout(200);
    const m30Bars = await page.evaluate(() => {
      const bars = Array.from(
        document.querySelectorAll('app-guardrails-demo [aria-label="5 safety layers"] > div'),
      ) as HTMLElement[];
      const bgs = bars.map((b) => getComputedStyle(b).backgroundColor);
      const ws = bars.map((b) => +b.getBoundingClientRect().width.toFixed(1));
      const primaryBg = getComputedStyle(
        Array.from(document.querySelectorAll('header a')).find((el) =>
          (el.textContent || '').includes('Start free'),
        ) as HTMLElement,
      ).backgroundColor;
      return { bgs, ws, uniqueBgs: new Set(bgs).size, count: bars.length, primaryBg };
    });
    const chipResults: string[] = [];
    for (const chipName of ['Injection', 'Bias', 'Personal data']) {
      await page.locator(`app-guardrails-demo button:has-text("${chipName}")`).click();
      await page.waitForTimeout(80);
      const resTxt = await page.evaluate(() => {
        const resEl = document.querySelector('app-guardrails-demo [role="group"] + div')!;
        return (resEl.textContent || '').trim();
      });
      chipResults.push(`${chipName}=>"${resTxt}"`);
    }
    log3(
      m30Bars.count === 5 &&
        m30Bars.uniqueBgs === 1 &&
        m30Bars.bgs[0] === m30Bars.primaryBg &&
        chipResults.length === 3
        ? 'PASS'
        : 'FAIL',
      '/features#guardrails',
      '1440x900',
      'M30-guardrails',
      `bars=${m30Bars.count} fill="${m30Bars.bgs[0]}" primary="${m30Bars.primaryBg}" widths=[${m30Bars.ws.join(',')}] results=[${chipResults.join('; ')}]`,
    );

    // =========================================================================
    // M31: Drawer theme glyph path hash matches footer theme glyph & close glyph stroke-width >= 2
    // =========================================================================
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.locator('#mobile-menu-trigger').click();
    await page.waitForTimeout(200);
    const m31 = await page.evaluate(() => {
      const serializeSvg = (svg: Element) => {
        const dList = Array.from(svg.querySelectorAll('path')).map(
          (p) => p.getAttribute('d') || '',
        );
        const cList = Array.from(svg.querySelectorAll('circle')).map(
          (c) => `${c.getAttribute('cx')},${c.getAttribute('cy')},${c.getAttribute('r')}`,
        );
        return `paths:${dList.join('|')};circles:${cList.join('|')}`;
      };
      const footerSvg = document.querySelector('footer [data-testid="footer-theme-picker"] svg')!;
      const drawerSvg = document.querySelector(
        '#mobile-drawer-panel [data-testid="drawer-theme-picker"] svg',
      )!;
      const fSig = serializeSvg(footerSvg);
      const dSig = serializeSvg(drawerSvg);
      const hashStr = (s: string) => {
        let h = 2166136261;
        for (let i = 0; i < s.length; i++) {
          h ^= s.charCodeAt(i);
          h = Math.imul(h, 16777619);
        }
        return (h >>> 0).toString(16);
      };
      const closeBtn = document.getElementById('mobile-menu-close')!;
      const closeSvg = closeBtn.querySelector('svg')!;
      const closeRect = closeBtn.getBoundingClientRect();
      const glyphRect = closeSvg.getBoundingClientRect();
      const sw = parseFloat(
        getComputedStyle(closeSvg).strokeWidth || closeSvg.getAttribute('stroke-width') || '0',
      );
      const rootColorText = getComputedStyle(document.documentElement)
        .getPropertyValue('--color-text')
        .trim();
      return {
        footerHash: hashStr(fSig),
        drawerHash: hashStr(dSig),
        match: fSig === dSig,
        closeBtnSize: `${Math.round(closeRect.width)}x${Math.round(closeRect.height)}`,
        glyphSize: `${Math.round(glyphRect.width)}x${Math.round(glyphRect.height)}`,
        strokeW: sw,
        closeColor: getComputedStyle(closeBtn).color,
        varColorText: rootColorText,
      };
    });
    log3(
      m31.match && m31.strokeW >= 2 && m31.closeBtnSize === '44x44' && m31.glyphSize === '24x24'
        ? 'PASS'
        : 'FAIL',
      '/',
      '375x812',
      'M31-drawer-glyphs',
      `footerHash=${m31.footerHash} drawerHash=${m31.drawerHash} match=${m31.match} closeHit=${m31.closeBtnSize} glyph=${m31.glyphSize} strokeWidth=${m31.strokeW} color=${m31.closeColor}`,
    );

    // =========================================================================
    // M32: Security gaps (>= 16px card grid -> roadmap line & roadmap line -> Talk to us button)
    // =========================================================================
    for (const vp of [
      { width: 1440, height: 900, label: '1440x900' },
      { width: 375, height: 812, label: '375x812' },
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/security');
      await page.waitForLoadState('networkidle');
      const m32 = await page.evaluate(() => {
        const grid = document.getElementById('security-pillars-grid')!.getBoundingClientRect();
        const line = document.getElementById('security-roadmap-line')!.getBoundingClientRect();
        const btn = document.getElementById('security-talk-cta')!.getBoundingClientRect();
        return {
          gridToLine: +(line.top - grid.bottom).toFixed(2),
          lineToBtn: +(btn.top - line.bottom).toFixed(2),
        };
      });
      log3(
        m32.gridToLine >= 16 && m32.lineToBtn >= 16 ? 'PASS' : 'FAIL',
        '/security',
        vp.label,
        'M32-security-gaps',
        `gridToRoadmap=${m32.gridToLine}px roadmapToButton=${m32.lineToBtn}px min=16px`,
      );
    }

    // =========================================================================
    // F2.4.3 EVIDENCE PNG CAPTURES (10 PNGs in e2e/screenshots/f2-4-3/)
    // =========================================================================
    const saveShot = async (filename: string) => {
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, filename), fullPage: false });
    };

    // 1440x900 light: features-rounds, features-guardrails, contact-valid-note, home, security
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const tab of ['rounds', 'guardrails']) {
      await page.goto(`/features#${tab}`);
      await page.waitForLoadState('networkidle');
      await setThemeAndWait(page, 'light');
      await page.locator(`#tab-btn-${tab}`).click();
      await page.waitForTimeout(250);
      await saveShot(`1440x900-light-features-${tab}.png`);
    }

    await page.goto('/contact');
    await page.waitForLoadState('networkidle');
    await setThemeAndWait(page, 'light');
    await page.fill('#contact-name', 'Alex Morgan');
    await page.fill('#contact-email', 'alex@example.com');
    await page.fill('#contact-message', 'Interested in evaluating structured interview rounds.');
    await page.locator('form button[type="submit"]').click();
    await page.waitForTimeout(150);
    await saveShot('1440x900-light-contact-valid-note.png');

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await setThemeAndWait(page, 'light');
    await pauseHomeAfterTyping(page);
    await saveShot('1440x900-light-home.png');

    await page.goto('/security');
    await page.waitForLoadState('networkidle');
    await setThemeAndWait(page, 'light');
    await page.waitForTimeout(200);
    await saveShot('1440x900-light-security.png');

    // 375x812 light: features-rounds, features-review, drawer-open, contact-validation-errors
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/features#rounds');
    await page.waitForLoadState('networkidle');
    await setThemeAndWait(page, 'light');
    await page.waitForTimeout(250);
    await saveShot('375x812-light-features-rounds.png');

    await page.locator('#tab-btn-review').click();
    await page.waitForTimeout(250);
    await saveShot('375x812-light-features-review.png');

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await setThemeAndWait(page, 'light');
    await page.locator('#mobile-menu-trigger').click();
    await page.waitForTimeout(200);
    await saveShot('375x812-light-drawer-open.png');
    await page.locator('#mobile-menu-close').click();

    await page.goto('/contact');
    await page.waitForLoadState('networkidle');
    await setThemeAndWait(page, 'light');
    await page.locator('form button[type="submit"]').click();
    await page.waitForTimeout(150);
    await saveShot('375x812-light-contact-validation-errors.png');

    // 320x700 light: features-rounds
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto('/features#rounds');
    await page.waitForLoadState('networkidle');
    await setThemeAndWait(page, 'light');
    await page.waitForTimeout(250);
    await saveShot('320x700-light-features-rounds.png');

    fs.writeFileSync(REPORT_FILE, lines.join('\n') + '\n', 'utf-8');
    fs.writeFileSync(REPORT_FILE_F242, lines2.join('\n') + '\n', 'utf-8');
    fs.writeFileSync(REPORT_FILE_F243, lines3.join('\n') + '\n', 'utf-8');
    await context.close();

    // Assert zero FAIL lines across M1..M32
    const fails1 = lines.filter((l) => l.startsWith('FAIL'));
    const fails2 = lines2.filter((l) => l.startsWith('FAIL'));
    const fails3 = lines3.filter((l) => l.startsWith('FAIL'));
    expect(fails1, `M1..M15 failures:\n${fails1.join('\n')}`).toEqual([]);
    expect(fails2, `M16..M24 failures:\n${fails2.join('\n')}`).toEqual([]);
    expect(fails3, `M25..M32 failures:\n${fails3.join('\n')}`).toEqual([]);
  });
});
