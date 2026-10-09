/**
 * InSyncHire Brand Identity Phase 2 Generator
 * Concept 2: Handshake Loop (Ligature S + H)
 * 
 * Rules:
 * - Hand-authored geometric vector SVG, 64x64 grid (2px snap), 32x32 for small
 * - NO ✦ glyph inside the mark (AI half uses AI color shape only)
 * - Wordmark: Newsreader 700 bold "InSync" + Newsreader italic "Hire" (matching live header)
 * - Pure SVG outlines (no external font dependencies in rendered marks)
 * - Multi-theme support, currentColor mono, and reversed white variants
 * - Favicon, App Icons (180, 192, 512, maskable), Social (OG, Twitter)
 */

const fs = require('fs');
const path = require('path');
const opentype = require('opentype.js');
const { chromium } = require('playwright');

const PUBLIC_BRAND_DIR = path.join(__dirname, '../public/brand');
if (!fs.existsSync(PUBLIC_BRAND_DIR)) {
  fs.mkdirSync(PUBLIC_BRAND_DIR, { recursive: true });
}

// 1. Parse Newsreader font files
const nr700Path = path.join(__dirname, '../node_modules/@fontsource/newsreader/files/newsreader-latin-700-normal.woff');
const nrItalicPath = path.join(__dirname, '../node_modules/@fontsource/newsreader/files/newsreader-latin-400-italic.woff');

const fNewsreaderBold = opentype.parse(fs.readFileSync(nr700Path).buffer);
const fNewsreaderItalic = opentype.parse(fs.readFileSync(nrItalicPath).buffer);

function formatPathCommands(commands, precision = 2) {
  let d = '';
  for (const cmd of commands) {
    if (cmd.type === 'M') {
      d += 'M' + cmd.x.toFixed(precision) + ' ' + cmd.y.toFixed(precision);
    } else if (cmd.type === 'L') {
      d += 'L' + cmd.x.toFixed(precision) + ' ' + cmd.y.toFixed(precision);
    } else if (cmd.type === 'C') {
      d += 'C' + cmd.x1.toFixed(precision) + ' ' + cmd.y1.toFixed(precision) + ' ' +
                 cmd.x2.toFixed(precision) + ' ' + cmd.y2.toFixed(precision) + ' ' +
                 cmd.x.toFixed(precision) + ' ' + cmd.y.toFixed(precision);
    } else if (cmd.type === 'Q') {
      d += 'Q' + cmd.x1.toFixed(precision) + ' ' + cmd.y1.toFixed(precision) + ' ' +
                 cmd.x.toFixed(precision) + ' ' + cmd.y.toFixed(precision);
    } else if (cmd.type === 'Z') {
      d += 'Z';
    }
  }
  return d;
}

function getGlyphPath(font, text, startX, baselineY, fontSize) {
  let x = startX;
  let allCommands = [];
  for (const char of text) {
    const glyph = font.charToGlyph(char);
    const p = glyph.getPath(x, baselineY, fontSize);
    allCommands.push(...p.commands);
    x += glyph.advanceWidth * (fontSize / font.unitsPerEm);
  }
  return { pathData: formatPathCommands(allCommands, 2), endX: x };
}

// Wordmark Outlines (Height ~28px baseline at 24px)
// Bold 'InSync' + Italic 'Hire' (Newsreader)
const wmInSync = getGlyphPath(fNewsreaderBold, 'InSync', 0, 24, 25);
const wmHire = getGlyphPath(fNewsreaderItalic, 'Hire', wmInSync.endX + 2.5, 24, 26);
const wordmarkTotalWidth = Math.ceil(wmHire.endX + 1);

// Stacked Wordmark (slightly smaller, centered)
const wmInSyncStacked = getGlyphPath(fNewsreaderBold, 'InSync', 0, 20, 21);
const wmHireStacked = getGlyphPath(fNewsreaderItalic, 'Hire', wmInSyncStacked.endX + 2.2, 20, 22);
const stackedWordmarkWidth = Math.ceil(wmHireStacked.endX + 1);

console.log(`Wordmark Width: ${wordmarkTotalWidth}px (InSync: ${wmInSync.endX.toFixed(2)}px), Stacked: ${stackedWordmarkWidth}px`);

// SVG Path definitions for Concept 2: Handshake Loop
// Standard 64x64 grid (stroke: 7px)
// AI Loop (Violet - Enters bottom-left at 23,52, loops up to rail x=14, wraps right through 26,23, down to 34,45, wraps around 50,37 and finishes at 26,23)
const c2AiPath64 = 'M 23 52 C 17.5 52 14 47.5 14 41 L 14 29 C 14 25.5 16.5 23 20 23 C 23.5 23 26 25.5 26 29 L 26 38 C 26 42 29.5 45 34 45 L 43 45 C 47.5 45 50 41.5 50 37 C 50 33.5 47.5 31 44 31 L 34 31 C 29.5 31 26 27.5 26 23';
// Human Loop (Primary - Enters top-right at 41,12, loops down to rail x=50, wraps left through 38,41, up to 30,19, wraps around 14,27 and finishes at 38,41)
const c2HumanPath64 = 'M 41 12 C 46.5 12 50 16.5 50 23 L 50 35 C 50 38.5 47.5 41 44 41 C 40.5 41 38 38.5 38 35 L 38 26 C 38 22 34.5 19 30 19 L 21 19 C 16.5 19 14 22.5 14 27 C 14 30.5 16.5 33 20 33 L 30 33 C 34.5 33 38 36.5 38 41';

// Small-size Variant 32x32 grid (optimized for 16px and 24px)
// Thicker stroke (3.8px), widened apertures and clear optical spacing
const c2AiPath32 = 'M 11 25.5 C 7.5 25.5 5.5 23 5.5 19.5 L 5.5 15 C 5.5 12 7.5 10.5 10 10.5 C 12.5 10.5 14 12 14 15 L 14 18 C 14 20.5 16 22 18.5 22 L 22.5 22 C 25 22 26.5 20.5 26.5 18';
const c2HumanPath32 = 'M 21 6.5 C 24.5 6.5 26.5 9 26.5 12.5 L 26.5 17 C 26.5 20 24.5 21.5 22 21.5 C 19.5 21.5 18 20 18 17 L 18 14 C 18 11.5 16 10 13.5 10 L 9.5 10 C 7 10 5.5 11.5 5.5 14';

// Helper templates
function createMarkSvg({ tone = 'color', size = 64, isSmall = false }) {
  if (isSmall) {
    const aiColor = tone === 'mono' ? 'currentColor' : tone === 'reversed' ? '#ffffff' : 'var(--ai, #8b5cf6)';
    const humanColor = tone === 'mono' ? 'currentColor' : tone === 'reversed' ? '#ffffff' : 'var(--primary, #0284c7)';
    const opacityAttr = tone === 'mono' ? ' stroke-opacity="0.75"' : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="${size}" height="${size}" fill="none" class="brand-mark-small" role="img" aria-label="InSyncHire Handshake Loop small mark">
  <!-- Geometric Construction: 32x32 Grid, small-size optical optimization (16px & 24px) -->
  <!-- AI Loop (Ascending Intelligence) -->
  <path d="${c2AiPath32}" stroke="${aiColor}" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"${opacityAttr}/>
  <!-- Human Loop (Governing Intelligence & Final Decision) -->
  <path d="${c2HumanPath32}" stroke="${humanColor}" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
  }

  const aiColor = tone === 'mono' ? 'currentColor' : tone === 'reversed' ? '#ffffff' : 'var(--ai, #8b5cf6)';
  const humanColor = tone === 'mono' ? 'currentColor' : tone === 'reversed' ? '#ffffff' : 'var(--primary, #0284c7)';
  const opacityAttr = tone === 'mono' ? ' stroke-opacity="0.75"' : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}" fill="none" class="brand-mark" role="img" aria-label="InSyncHire Handshake Loop logo mark">
  <!-- Geometric Construction: 64x64 Grid, 2px stroke grid. Interlocking stadium arcs forming ligature S + H. -->
  <!-- AI Loop (Violet - Entering Foundation) -->
  <path d="${c2AiPath64}" stroke="${aiColor}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"${opacityAttr}/>
  <!-- Human Loop (Primary - Final Decision Gate) -->
  <path d="${c2HumanPath64}" stroke="${humanColor}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
}

function createWordmarkSvg({ tone = 'color' }) {
  const inSyncColor = tone === 'mono' ? 'currentColor' : tone === 'reversed' ? '#ffffff' : 'var(--text-primary, #ffffff)';
  const hireColor = tone === 'mono' ? 'currentColor' : tone === 'reversed' ? '#ffffff' : 'var(--primary, #0284c7)';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${wordmarkTotalWidth} 32" fill="none" class="brand-wordmark" role="img" aria-label="InSyncHire Wordmark">
  <!-- Outlined Newsreader 700 Bold ("InSync") and Newsreader 400 Italic ("Hire") -->
  <path d="${wmInSync.pathData}" fill="${inSyncColor}"/>
  <path d="${wmHire.pathData}" fill="${hireColor}"/>
</svg>`;
}

function createHorizontalLockupSvg({ tone = 'color' }) {
  const width = 44 + wordmarkTotalWidth + 8;
  const aiColor = tone === 'mono' ? 'currentColor' : tone === 'reversed' ? '#ffffff' : 'var(--ai, #8b5cf6)';
  const humanColor = tone === 'mono' ? 'currentColor' : tone === 'reversed' ? '#ffffff' : 'var(--primary, #0284c7)';
  const inSyncColor = tone === 'mono' ? 'currentColor' : tone === 'reversed' ? '#ffffff' : 'var(--text-primary, #ffffff)';
  const hireColor = tone === 'mono' ? 'currentColor' : tone === 'reversed' ? '#ffffff' : 'var(--primary, #0284c7)';
  const opacityAttr = tone === 'mono' ? ' stroke-opacity="0.75"' : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 44" fill="none" class="brand-lockup brand-lockup-horizontal" role="img" aria-label="InSyncHire Horizontal Lockup">
  <!-- Handshake Loop Mark (36x36 at x=4, y=4) -->
  <g transform="translate(4, 4) scale(0.5625)">
    <path d="${c2AiPath64}" stroke="${aiColor}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"${opacityAttr}/>
    <path d="${c2HumanPath64}" stroke="${humanColor}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <!-- Newsreader Wordmark (InSync Bold + Hire Italic) at x=46, y=6 -->
  <g transform="translate(46, 6)">
    <path d="${wmInSync.pathData}" fill="${inSyncColor}"/>
    <path d="${wmHire.pathData}" fill="${hireColor}"/>
  </g>
</svg>`;
}

function createStackedLockupSvg({ tone = 'color' }) {
  const width = Math.max(stackedWordmarkWidth + 24, 140);
  const markX = Math.round((width - 48) / 2);
  const wmX = Math.round((width - stackedWordmarkWidth) / 2);

  const aiColor = tone === 'mono' ? 'currentColor' : tone === 'reversed' ? '#ffffff' : 'var(--ai, #8b5cf6)';
  const humanColor = tone === 'mono' ? 'currentColor' : tone === 'reversed' ? '#ffffff' : 'var(--primary, #0284c7)';
  const inSyncColor = tone === 'mono' ? 'currentColor' : tone === 'reversed' ? '#ffffff' : 'var(--text-primary, #ffffff)';
  const hireColor = tone === 'mono' ? 'currentColor' : tone === 'reversed' ? '#ffffff' : 'var(--primary, #0284c7)';
  const opacityAttr = tone === 'mono' ? ' stroke-opacity="0.75"' : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 96" fill="none" class="brand-lockup brand-lockup-stacked" role="img" aria-label="InSyncHire Stacked Lockup">
  <!-- Handshake Loop Mark (48x48 centered at x=${markX}, y=8) -->
  <g transform="translate(${markX}, 8) scale(0.75)">
    <path d="${c2AiPath64}" stroke="${aiColor}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"${opacityAttr}/>
    <path d="${c2HumanPath64}" stroke="${humanColor}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <!-- Newsreader Wordmark Centered Below at x=${wmX}, y=64 -->
  <g transform="translate(${wmX}, 64)">
    <path d="${wmInSyncStacked.pathData}" fill="${inSyncColor}"/>
    <path d="${wmHireStacked.pathData}" fill="${hireColor}"/>
  </g>
</svg>`;
}

function createFaviconSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" role="img" aria-label="InSyncHire Favicon">
  <style>
    :root {
      --fav-ai: #8b5cf6;
      --fav-primary: #0284c7;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        --fav-ai: #a78bfa;
        --fav-primary: #38bdf8;
      }
    }
  </style>
  <path d="${c2AiPath32}" stroke="var(--fav-ai)" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${c2HumanPath32}" stroke="var(--fav-primary)" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
}

// Write out all SVG brand files
fs.writeFileSync(path.join(PUBLIC_BRAND_DIR, 'mark.svg'), createMarkSvg({ tone: 'color' }));
fs.writeFileSync(path.join(PUBLIC_BRAND_DIR, 'mark-small.svg'), createMarkSvg({ tone: 'color', isSmall: true }));
fs.writeFileSync(path.join(PUBLIC_BRAND_DIR, 'mark-mono.svg'), createMarkSvg({ tone: 'mono' }));
fs.writeFileSync(path.join(PUBLIC_BRAND_DIR, 'mark-reversed.svg'), createMarkSvg({ tone: 'reversed' }));

fs.writeFileSync(path.join(PUBLIC_BRAND_DIR, 'wordmark.svg'), createWordmarkSvg({ tone: 'color' }));
fs.writeFileSync(path.join(PUBLIC_BRAND_DIR, 'wordmark-mono.svg'), createWordmarkSvg({ tone: 'mono' }));
fs.writeFileSync(path.join(PUBLIC_BRAND_DIR, 'wordmark-reversed.svg'), createWordmarkSvg({ tone: 'reversed' }));

fs.writeFileSync(path.join(PUBLIC_BRAND_DIR, 'lockup-horizontal.svg'), createHorizontalLockupSvg({ tone: 'color' }));
fs.writeFileSync(path.join(PUBLIC_BRAND_DIR, 'lockup-horizontal-mono.svg'), createHorizontalLockupSvg({ tone: 'mono' }));
fs.writeFileSync(path.join(PUBLIC_BRAND_DIR, 'lockup-horizontal-reversed.svg'), createHorizontalLockupSvg({ tone: 'reversed' }));

fs.writeFileSync(path.join(PUBLIC_BRAND_DIR, 'lockup-stacked.svg'), createStackedLockupSvg({ tone: 'color' }));
fs.writeFileSync(path.join(PUBLIC_BRAND_DIR, 'lockup-stacked-mono.svg'), createStackedLockupSvg({ tone: 'mono' }));
fs.writeFileSync(path.join(PUBLIC_BRAND_DIR, 'lockup-stacked-reversed.svg'), createStackedLockupSvg({ tone: 'reversed' }));

fs.writeFileSync(path.join(PUBLIC_BRAND_DIR, 'favicon.svg'), createFaviconSvg());
// Also update root public/favicon.svg
fs.writeFileSync(path.join(__dirname, '../public/favicon.svg'), createFaviconSvg());

// Manifests
const webManifest = {
  name: "InSyncHire — AI-Assisted Technical Interview Platform",
  short_name: "InSyncHire",
  description: "Synchronized human and AI evaluation platform for engineering hiring.",
  start_url: "/",
  display: "standalone",
  background_color: "#0b0f19",
  theme_color: "#0284c7",
  icons: [
    { src: "/brand/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
    { src: "/brand/android-chrome-512x512.png", sizes: "512x512", type: "image/png" },
    { src: "/brand/android-chrome-maskable-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }
  ]
};

fs.writeFileSync(path.join(PUBLIC_BRAND_DIR, 'site.webmanifest'), JSON.stringify(webManifest, null, 2));
fs.writeFileSync(path.join(__dirname, '../public/manifest.webmanifest'), JSON.stringify(webManifest, null, 2));

console.log('SVG and manifest brand files successfully written to frontend/public/brand!');

// ICO Packer helper (combines multiple PNG buffers into standard ICO)
function createIco(pngBuffers) {
  const numImages = pngBuffers.length;
  const headerSize = 6;
  const dirEntrySize = 16;
  let offset = headerSize + numImages * dirEntrySize;

  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type 1 = ICO
  header.writeUInt16LE(numImages, 4);

  const dirEntries = [];
  for (const item of pngBuffers) {
    const entry = Buffer.alloc(dirEntrySize);
    entry.writeUInt8(item.width >= 256 ? 0 : item.width, 0);
    entry.writeUInt8(item.height >= 256 ? 0 : item.height, 1);
    entry.writeUInt8(0, 2); // color count
    entry.writeUInt8(0, 3); // reserved
    entry.writeUInt16LE(1, 4); // planes
    entry.writeUInt16LE(32, 6); // bit count
    entry.writeUInt32LE(item.buffer.length, 8); // size
    entry.writeUInt32LE(offset, 12); // offset

    dirEntries.push(entry);
    offset += item.buffer.length;
  }

  return Buffer.concat([header, ...dirEntries, ...pngBuffers.map(b => b.buffer)]);
}

// 2. Playwright Chromium Rasterization for High-Resolution App Icons & Social Cards
async function generateRasterAssets() {
  console.log('Launching Playwright Chromium for raster generation...');
  const browser = await chromium.launch();
  const page = await browser.newPage();

  // Helper to render HTML snippet to buffer
  async function renderToBuffer(html, width, height, deviceScaleFactor = 1) {
    await page.setViewportSize({ width, height });
    await page.setContent(`<!DOCTYPE html>
<html>
  <head>
    <style>
      * { margin:0; padding:0; box-sizing:border-box; }
      body { width:${width}px; height:${height}px; overflow:hidden; background:transparent; display:flex; align-items:center; justify-content:center; }
    </style>
  </head>
  <body>
    ${html}
  </body>
</html>`);
    return await page.screenshot({ type: 'png', omitBackground: true });
  }

  // 1. App Icons (180, 192, 512)
  const markHtml64 = `<div style="width:100%; height:100%; display:flex; align-items:center; justify-content:center; background:#0b0f19;">
    <svg viewBox="0 0 64 64" style="width:72%; height:72%;" fill="none">
      <path d="${c2AiPath64}" stroke="#8b5cf6" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${c2HumanPath64}" stroke="#0284c7" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
  </div>`;

  const bufApple = await renderToBuffer(markHtml64, 180, 180);
  fs.writeFileSync(path.join(PUBLIC_BRAND_DIR, 'apple-touch-icon.png'), bufApple);

  const bufAndroid192 = await renderToBuffer(markHtml64, 192, 192);
  fs.writeFileSync(path.join(PUBLIC_BRAND_DIR, 'android-chrome-192x192.png'), bufAndroid192);

  const bufAndroid512 = await renderToBuffer(markHtml64, 512, 512);
  fs.writeFileSync(path.join(PUBLIC_BRAND_DIR, 'android-chrome-512x512.png'), bufAndroid512);

  // Maskable 512 (Safe-zone padded 60%)
  const markMaskableHtml = `<div style="width:100%; height:100%; display:flex; align-items:center; justify-content:center; background:#0b0f19;">
    <svg viewBox="0 0 64 64" style="width:56%; height:56%;" fill="none">
      <path d="${c2AiPath64}" stroke="#8b5cf6" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${c2HumanPath64}" stroke="#0284c7" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
  </div>`;
  const bufMaskable512 = await renderToBuffer(markMaskableHtml, 512, 512);
  fs.writeFileSync(path.join(PUBLIC_BRAND_DIR, 'android-chrome-maskable-512x512.png'), bufMaskable512);

  // 2. Favicon ICO (16, 32, 48)
  const ico16Html = `<svg viewBox="0 0 32 32" style="width:16px; height:16px;" fill="none">
    <path d="${c2AiPath32}" stroke="#8b5cf6" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${c2HumanPath32}" stroke="#0284c7" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
  const ico32Html = `<svg viewBox="0 0 32 32" style="width:32px; height:32px;" fill="none">
    <path d="${c2AiPath32}" stroke="#8b5cf6" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${c2HumanPath32}" stroke="#0284c7" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
  const ico48Html = `<svg viewBox="0 0 64 64" style="width:48px; height:48px;" fill="none">
    <path d="${c2AiPath64}" stroke="#8b5cf6" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${c2HumanPath64}" stroke="#0284c7" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;

  const buf16 = await renderToBuffer(ico16Html, 16, 16);
  const buf32 = await renderToBuffer(ico32Html, 32, 32);
  const buf48 = await renderToBuffer(ico48Html, 48, 48);

  const icoBuf = createIco([
    { width: 16, height: 16, buffer: buf16 },
    { width: 32, height: 32, buffer: buf32 },
    { width: 48, height: 48, buffer: buf48 }
  ]);
  fs.writeFileSync(path.join(PUBLIC_BRAND_DIR, 'favicon.ico'), icoBuf);
  fs.writeFileSync(path.join(__dirname, '../public/favicon.ico'), icoBuf);

  // 3. Social Share Images (OG 1200x630, Twitter 1200x600)
  const ogHtml = `<div style="width:1200px; height:630px; background:radial-gradient(ellipse at 70% 30%, #1e1b4b 0%, #0b0f19 75%); display:flex; flex-direction:column; justify-content:space-between; padding:80px; font-family:'Newsreader', Georgia, serif; color:#ffffff; position:relative;">
    <div style="display:flex; align-items:center; gap:32px;">
      <svg viewBox="0 0 64 64" style="width:110px; height:110px;" fill="none">
        <path d="${c2AiPath64}" stroke="#a78bfa" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="${c2HumanPath64}" stroke="#38bdf8" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <div>
        <div style="font-size:74px; font-weight:700; letter-spacing:-0.03em; line-height:1;">
          InSync<span style="font-style:italic; font-weight:400; color:#38bdf8;">Hire</span>
        </div>
        <div style="font-family:sans-serif; font-size:20px; color:#94a3b8; margin-top:8px; letter-spacing:0.02em;">
          AI-Assisted Technical Interview Platform
        </div>
      </div>
    </div>
    <div style="max-width:850px;">
      <h2 style="font-size:46px; font-weight:400; line-height:1.2; color:#f8fafc; margin-bottom:16px;">
        Synchronized intelligence with the human always in control.
      </h2>
      <p style="font-family:sans-serif; font-size:22px; color:#94a3b8; line-height:1.5;">
        Multi-round hiring, real-time code execution, calibrated scorecards, and verifiable AI ranking.
      </p>
    </div>
    <div style="display:flex; align-items:center; gap:24px; font-family:sans-serif; font-size:16px; color:#64748b; border-top:1px solid #1e293b; padding-top:24px;">
      <span>insynchire.com</span>
      <span>•</span>
      <span>Zero Hallucinations</span>
      <span>•</span>
      <span>PostgreSQL Row-Level Security</span>
      <span>•</span>
      <span>WCAG 2.2 AAA</span>
    </div>
  </div>`;

  const bufOg = await renderToBuffer(ogHtml, 1200, 630);
  fs.writeFileSync(path.join(PUBLIC_BRAND_DIR, 'og-image.png'), bufOg);

  const twitterHtml = `<div style="width:1200px; height:600px; background:radial-gradient(ellipse at 70% 30%, #1e1b4b 0%, #0b0f19 75%); display:flex; flex-direction:column; justify-content:space-between; padding:70px; font-family:'Newsreader', Georgia, serif; color:#ffffff; position:relative;">
    <div style="display:flex; align-items:center; gap:28px;">
      <svg viewBox="0 0 64 64" style="width:100px; height:100px;" fill="none">
        <path d="${c2AiPath64}" stroke="#a78bfa" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="${c2HumanPath64}" stroke="#38bdf8" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <div>
        <div style="font-size:68px; font-weight:700; letter-spacing:-0.03em; line-height:1;">
          InSync<span style="font-style:italic; font-weight:400; color:#38bdf8;">Hire</span>
        </div>
        <div style="font-family:sans-serif; font-size:18px; color:#94a3b8; margin-top:6px;">
          AI-Assisted Technical Interview Platform
        </div>
      </div>
    </div>
    <div style="max-width:850px;">
      <h2 style="font-size:42px; font-weight:400; line-height:1.2; color:#f8fafc; margin-bottom:12px;">
        Synchronized intelligence with the human always in control.
      </h2>
      <p style="font-family:sans-serif; font-size:20px; color:#94a3b8; line-height:1.5;">
        Multi-round technical hiring, calibrated scorecards, and verifiable AI ranking.
      </p>
    </div>
    <div style="display:flex; align-items:center; gap:24px; font-family:sans-serif; font-size:15px; color:#64748b; border-top:1px solid #1e293b; padding-top:20px;">
      <span>insynchire.com</span>
      <span>•</span>
      <span>The Human Decides</span>
    </div>
  </div>`;

  const bufTwitter = await renderToBuffer(twitterHtml, 1200, 600);
  fs.writeFileSync(path.join(PUBLIC_BRAND_DIR, 'twitter-image.png'), bufTwitter);

  await browser.close();
  console.log('All raster assets (app icons, favicon.ico, social cards) generated successfully!');
}

generateRasterAssets().catch(err => {
  console.error('Error generating raster assets:', err);
  process.exit(1);
});
