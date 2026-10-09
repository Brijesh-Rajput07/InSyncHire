/**
 * Generates Pure SVGs for InSyncHire Brand Identity Phase 1 Concepts
 * - Grid: 64x64, 2px stroke grid
 * - Pure SVG vector paths (no external fonts, wordmarks converted to outlines)
 * - Concept 1: Aligned Pair (Two offset vertical bars locking with ✦ node)
 * - Concept 2: Handshake Loop (Interlocking S-curve and H ligature)
 * - Concept 3: Gate (Rounded square decision gate with diagonal cut & notch)
 */
const fs = require('fs');
const path = require('path');
const opentype = require('opentype.js');

const interFontPath = path.join(__dirname, '../node_modules/@fontsource/inter/files/inter-latin-600-normal.woff');
const newsreaderFontPath = path.join(__dirname, '../node_modules/@fontsource/newsreader/files/newsreader-latin-500-italic.woff');

const fInter = opentype.parse(fs.readFileSync(interFontPath).buffer);
const fNews = opentype.parse(fs.readFileSync(newsreaderFontPath).buffer);

function getGlyphPath(font, text, startX, baselineY, fontSize) {
  let x = startX;
  let d = '';
  for (const char of text) {
    const glyph = font.charToGlyph(char);
    const p = glyph.getPath(x, baselineY, fontSize);
    d += p.toPathData(2) + ' ';
    x += glyph.advanceWidth * (fontSize / font.unitsPerEm);
  }
  return { pathData: d.trim(), endX: x };
}

// 1. Wordmark Outlines
// Scaled for horizontal lockup: height ~26px, baseline at 24px
const wmInSync = getGlyphPath(fInter, 'InSync', 0, 24, 24);
const wmHire = getGlyphPath(fNews, 'Hire', wmInSync.endX + 3, 24, 25);
const totalWordmarkWidth = Math.ceil(wmHire.endX); // ~132px

// Scaled for stacked lockup: height ~22px, baseline at 20px
const wmInSyncStacked = getGlyphPath(fInter, 'InSync', 0, 20, 20);
const wmHireStacked = getGlyphPath(fNews, 'Hire', wmInSyncStacked.endX + 2.5, 20, 21);
const stackedWordmarkWidth = Math.ceil(wmHireStacked.endX); // ~110px

console.log(`Wordmark Horizontal Width: ${totalWordmarkWidth}px, Stacked Width: ${stackedWordmarkWidth}px`);

// Export paths and metadata
const concepts = {
  c1: {
    id: 'aligned-pair',
    name: 'Concept 1: Aligned Pair',
    shortName: 'Aligned Pair',
    rationale: 'Human discernment and AI intelligence operate in lockstep, docking at a precise consensus node where human judgment retains the final word.',
    // Concept 1: Aligned Pair Mark (64x64)
    // AI Bar (left, violet): x: 14..28, y: 20..54, extends right with keyway
    // Human Bar (right, primary): x: 36..50, y: 10..44, extends left with keyway
    // Center meeting point (32, 32): ✦ negative node
    markSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" class="brand-mark brand-c1" role="img" aria-label="InSyncHire Aligned Pair logo mark">
  <!-- Geometric Construction: 64x64 Grid, 2px grid snap. Offset pillars (14px width) docking with central ✦ aperture -->
  <!-- AI Pillar (Violet / Lead-in) -->
  <path d="M 18 20 C 15.79 20 14 21.79 14 24 L 14 50 C 14 52.21 15.79 54 18 54 L 24 54 C 26.21 54 28 52.21 28 50 L 28 39.5 C 28 38 29.5 37 31 36.2 C 29 35 27.5 33.5 27.5 31.5 C 27.5 29 29.5 27.5 31 26.8 C 29.5 26 28 25 28 23.5 L 28 24 C 28 21.79 26.21 20 24 20 Z" fill="var(--ai, #8b5cf6)"/>
  <!-- Human Pillar (Primary / Authority Finish) -->
  <path d="M 46 10 C 48.21 10 50 11.79 50 14 L 50 40 C 50 42.21 48.21 44 46 44 L 40 44 C 37.79 44 36 42.21 36 40 L 36 32.5 C 36 31 34.5 30 33 29.2 C 35 28 36.5 26.5 36.5 24.5 C 36.5 22 34.5 20.5 33 19.8 C 34.5 19 36 18 36 16.5 L 36 14 C 36 11.79 37.79 10 40 10 Z" fill="var(--primary, #0284c7)"/>
  <!-- Central Alignment Star Node (✦) -->
  <path d="M 32 27 C 32 29.8 34.2 32 37 32 C 34.2 32 32 34.2 32 37 C 32 34.2 29.8 32 27 32 C 29.8 32 32 29.8 32 27 Z" fill="var(--text-primary, #ffffff)"/>
</svg>`,

    markSmallSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" class="brand-mark-small brand-c1-sm" role="img" aria-label="InSyncHire Aligned Pair small mark">
  <!-- Small Variant (32x32 / 16x16 optimized): Bolder 7px pillars, 3px separation, high contrast key -->
  <path d="M 8 10 C 6.9 10 6 10.9 6 12 L 6 26 C 6 27.1 6.9 28 8 28 L 12 28 C 13.1 28 14 27.1 14 26 L 14 21 L 16 19 L 14 17 L 14 12 C 14 10.9 13.1 10 12 10 Z" fill="var(--ai, #8b5cf6)"/>
  <path d="M 24 4 C 25.1 4 26 4.9 26 6 L 26 20 C 26 21.1 25.1 22 24 22 L 20 22 C 18.9 22 18 21.1 18 20 L 18 15 L 16 13 L 18 11 L 18 6 C 18 4.9 18.9 4 20 4 Z" fill="var(--primary, #0284c7)"/>
  <circle cx="16" cy="16" r="1.5" fill="var(--text-primary, #ffffff)"/>
</svg>`,
  },

  c2: {
    id: 'handshake-loop',
    name: 'Concept 2: Handshake Loop',
    shortName: 'Handshake Loop',
    rationale: 'Continuous dual-path Möbius-like geometry where AI velocity flows seamlessly into human evaluation, fusing an "S" synchronization arc with an "H" hiring portal.',
    // Concept 2: Handshake Loop Mark (64x64)
    // S-curve and H-ligature interlocking loops
    markSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" class="brand-mark brand-c2" role="img" aria-label="InSyncHire Handshake Loop logo mark">
  <!-- Geometric Construction: Dual interlocking stadium arcs forming ligature S + H. Outer rails x=18 & x=46, central crossbar y=32 -->
  <!-- AI Loop (Violet - Enters bottom-left, wraps up and right) -->
  <path d="M 23 52 C 17.5 52 14 47.5 14 41 L 14 29 C 14 25.5 16.5 23 20 23 C 23.5 23 26 25.5 26 29 L 26 38 C 26 42 29.5 45 34 45 L 43 45 C 47.5 45 50 41.5 50 37 C 50 33.5 47.5 31 44 31 L 34 31 C 29.5 31 26 27.5 26 23" stroke="var(--ai, #8b5cf6)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
  <!-- Human Loop (Primary - Enters top-right, completes down and left, overlapping as final decision) -->
  <path d="M 41 12 C 46.5 12 50 16.5 50 23 L 50 35 C 50 38.5 47.5 41 44 41 C 40.5 41 38 38.5 38 35 L 38 26 C 38 22 34.5 19 30 19 L 21 19 C 16.5 19 14 22.5 14 27 C 14 30.5 16.5 33 20 33 L 30 33 C 34.5 33 38 36.5 38 41" stroke="var(--primary, #0284c7)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`,

    markSmallSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" class="brand-mark-small brand-c2-sm" role="img" aria-label="InSyncHire Handshake Loop small mark">
  <!-- Small Variant (32x32 / 16x16 optimized): Bold 5px stroke ribbons, widened eyelets -->
  <path d="M 11 26 C 8 26 6 23.5 6 20 L 6 15 C 6 13 7.5 11.5 9.5 11.5 C 11.5 11.5 13 13 13 15 L 13 19 C 13 21.5 15 23 17.5 23 L 22 23 C 24.5 23 26 21 26 18.5" stroke="var(--ai, #8b5cf6)" stroke-width="4.5" stroke-linecap="round"/>
  <path d="M 21 6 C 24 6 26 8.5 26 12 L 26 17 C 26 19 24.5 20.5 22.5 20.5 C 20.5 20.5 19 19 19 17 L 19 13 C 19 10.5 17 9 14.5 9 L 10 9 C 7.5 9 6 11 6 13.5" stroke="var(--primary, #0284c7)" stroke-width="4.5" stroke-linecap="round"/>
</svg>`,
  },

  c3: {
    id: 'gate',
    name: 'Concept 3: Gate',
    shortName: 'Gate',
    rationale: 'A solid decision gateway divided diagonally into machine synthesis and human governance, locked together by an interlocking precision notch.',
    // Concept 3: Gate Mark (64x64)
    // 44x44 rounded square (x: 10..54, y: 10..54, r=10)
    // Diagonal cut (45°) with central rectangular notch key (x: 29..35, y: 29..35)
    markSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" class="brand-mark brand-c3" role="img" aria-label="InSyncHire Gate logo mark">
  <!-- Geometric Construction: 44x44 Decision Box (r=10) cut diagonally at 45° with 3px negative gap & interlocking keyway at (32,32) -->
  <!-- AI Half (Upper-Left Facet) -->
  <path d="M 10 20 C 10 14.48 14.48 10 20 10 L 44 10 C 49.52 10 54 14.48 54 20 L 54 23 L 36.5 40.5 L 36.5 35 L 29.5 35 L 29.5 47.5 L 10 47.5 Z" fill="var(--ai, #8b5cf6)"/>
  <!-- Human Half (Lower-Right Facet with authority notch locking in) -->
  <path d="M 54 44 C 54 49.52 49.52 54 44 54 L 20 54 C 14.48 54 10 49.52 10 44 L 10 51.5 L 27.5 51.5 L 27.5 32.5 L 34.5 32.5 L 34.5 38 L 54 18.5 Z" fill="var(--primary, #0284c7)"/>
  <!-- Precision Interlock Gap (Negative 2.5px spacer) -->
</svg>`,

    markSmallSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" class="brand-mark-small brand-c3-sm" role="img" aria-label="InSyncHire Gate small mark">
  <!-- Small Variant (32x32 / 16x16 optimized): 24x24 box (r=5), widened 3.5px diagonal gap, bold square notch -->
  <path d="M 4 9 C 4 6.2 6.2 4 9 4 L 23 4 C 25.8 4 28 6.2 28 9 L 28 11 L 18 21 L 18 18 L 14 18 L 14 25 L 4 25 Z" fill="var(--ai, #8b5cf6)"/>
  <path d="M 28 23 C 28 25.8 25.8 28 23 28 L 9 28 C 6.2 28 4 25.8 4 23 L 4 27 L 12 27 L 12 16 L 16 16 L 16 19 L 28 7 Z" fill="var(--primary, #0284c7)"/>
</svg>`,
  },
};

// Generate Full Lockups (Horizontal & Stacked)
Object.keys(concepts).forEach((key) => {
  const c = concepts[key];

  // Horizontal Lockup: Mark (36x36 at x=4, y=4) + Gap 12px + Wordmark (x=52, y=6..32)
  // Total viewBox: 0 0 200 44
  c.lockupHorizontalSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 44" fill="none" class="brand-lockup brand-lockup-h" role="img" aria-label="InSyncHire ${c.shortName} Horizontal Lockup">
  <!-- Mark (Scaled to 36x36 at x=4, y=4) -->
  <g transform="translate(4, 4) scale(0.5625)">
    ${c.markSvg.replace(/<svg[^>]*>/, '').replace(/<\/svg>/, '')}
  </g>
  <!-- Wordmark: Outlined Inter 600 ('InSync') + Newsreader 500 Italic ('Hire') -->
  <g transform="translate(48, 8)">
    <!-- 'InSync' in text-primary -->
    <path d="${wmInSync.pathData}" fill="var(--text-primary, #ffffff)"/>
    <!-- 'Hire' in primary accent -->
    <path d="${wmHire.pathData}" fill="var(--primary, #0284c7)"/>
  </g>
</svg>`;

  // Stacked Lockup: Mark centered on top (48x48 at x=46, y=6), Wordmark centered below (width 110px at x=15, y=64)
  // Total viewBox: 0 0 140 96
  c.lockupStackedSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 96" fill="none" class="brand-lockup brand-lockup-s" role="img" aria-label="InSyncHire ${c.shortName} Stacked Lockup">
  <!-- Mark (48x48 centered at x=46, y=8) -->
  <g transform="translate(46, 8) scale(0.75)">
    ${c.markSvg.replace(/<svg[^>]*>/, '').replace(/<\/svg>/, '')}
  </g>
  <!-- Wordmark centered below at x=15, y=68 -->
  <g transform="translate(15, 66)">
    <!-- 'InSync' in text-primary -->
    <path d="${wmInSyncStacked.pathData}" fill="var(--text-primary, #ffffff)"/>
    <!-- 'Hire' in primary accent -->
    <path d="${wmHireStacked.pathData}" fill="var(--primary, #0284c7)"/>
  </g>
</svg>`;
});

// Save standalone SVG files to public/brand/concepts/
const publicDir = path.join(__dirname, '../public/brand/concepts');
fs.mkdirSync(publicDir, { recursive: true });

Object.keys(concepts).forEach((key, index) => {
  const c = concepts[key];
  const prefix = `c${index + 1}`;
  
  // Standard multi-color SVGs
  fs.writeFileSync(path.join(publicDir, `${prefix}-mark.svg`), c.markSvg, 'utf-8');
  fs.writeFileSync(path.join(publicDir, `${prefix}-mark-small.svg`), c.markSmallSvg, 'utf-8');
  fs.writeFileSync(path.join(publicDir, `${prefix}-lockup-horizontal.svg`), c.lockupHorizontalSvg, 'utf-8');
  fs.writeFileSync(path.join(publicDir, `${prefix}-lockup-stacked.svg`), c.lockupStackedSvg, 'utf-8');

  // Monochrome (currentColor) variants
  const toMono = (svg) => svg
    .replace(/var\(--ai,[^)]+\)/g, 'currentColor')
    .replace(/var\(--primary,[^)]+\)/g, 'currentColor')
    .replace(/var\(--text-primary,[^)]+\)/g, 'currentColor');

  fs.writeFileSync(path.join(publicDir, `${prefix}-mark-mono.svg`), toMono(c.markSvg), 'utf-8');
  fs.writeFileSync(path.join(publicDir, `${prefix}-mark-small-mono.svg`), toMono(c.markSmallSvg), 'utf-8');
  fs.writeFileSync(path.join(publicDir, `${prefix}-lockup-horizontal-mono.svg`), toMono(c.lockupHorizontalSvg), 'utf-8');
  fs.writeFileSync(path.join(publicDir, `${prefix}-lockup-stacked-mono.svg`), toMono(c.lockupStackedSvg), 'utf-8');
});

console.log(`Saved standalone SVG concepts to: ${publicDir}`);

// Output JSON file for use by Angular Brand Preview component
const outputPath = path.join(__dirname, '../src/app/features/brand-preview/brand-concepts.data.ts');
const fileContent = `/**
 * Auto-generated brand concepts data with true vector outlines
 */
export interface BrandConcept {
  id: string;
  name: string;
  shortName: string;
  rationale: string;
  markSvg: string;
  markSmallSvg: string;
  lockupHorizontalSvg: string;
  lockupStackedSvg: string;
}

export const BRAND_CONCEPTS: BrandConcept[] = ${JSON.stringify(Object.values(concepts), null, 2)};
`;

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, fileContent, 'utf-8');
console.log(`Saved brand concepts data to: ${outputPath}`);
