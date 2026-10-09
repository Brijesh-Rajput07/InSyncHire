/**
 * InSyncHire Brand Kit Generator — Task L1.1 Rebuild
 * 
 * Generates pure SVGs for 3 new geometric logo concepts:
 * 1. Verdict Check: AI short stroke + Primary long stroke (~1.7x), stroke-width 6, overlapping vertex
 * 2. Sync Ring: Thick ring (outer r=14, stroke 6) split into AI and Primary halves with 2-unit gaps, + primary center dot (r=3.5)
 * 3. Monogram IH: Geometric 'I' (AI) and 'H' (Primary) with equal 3-unit spacing, stroke-weight 6
 * 
 * Wordmark: Outlines extracted from self-hosted Newsreader 700 Bold ("InSync") and Newsreader Italic ("Hire")
 * Mark height = wordmark cap-height * 1.6
 */

const fs = require('fs');
const path = require('path');
const opentype = require('opentype.js');

const newsreaderBoldPath = path.resolve(__dirname, '../../node_modules/@fontsource/newsreader/files/newsreader-latin-700-normal.woff');
const newsreaderItalicPath = path.resolve(__dirname, '../../node_modules/@fontsource/newsreader/files/newsreader-latin-400-italic.woff');

const bufBold = fs.readFileSync(newsreaderBoldPath);
const bufItalic = fs.readFileSync(newsreaderItalicPath);

const fontBold = opentype.parse(bufBold.buffer.slice(bufBold.byteOffset, bufBold.byteOffset + bufBold.byteLength));
const fontItalic = opentype.parse(bufItalic.buffer.slice(bufItalic.byteOffset, bufItalic.byteOffset + bufItalic.byteLength));

function pathToSVG(path, decimals = 2) {
  const round = (val) => {
    const num = Math.round(val * Math.pow(10, decimals)) / Math.pow(10, decimals);
    return isNaN(num) ? '0' : String(num);
  };
  let d = '';
  for (const cmd of path.commands) {
    if (cmd.type === 'M') d += 'M' + round(cmd.x) + ' ' + round(cmd.y);
    else if (cmd.type === 'L') d += 'L' + round(cmd.x) + ' ' + round(cmd.y);
    else if (cmd.type === 'C') d += 'C' + round(cmd.x1) + ' ' + round(cmd.y1) + ' ' + round(cmd.x2) + ' ' + round(cmd.y2) + ' ' + round(cmd.x) + ' ' + round(cmd.y);
    else if (cmd.type === 'Q') d += 'Q' + round(cmd.x1) + ' ' + round(cmd.y1) + ' ' + round(cmd.x) + ' ' + round(cmd.y);
    else if (cmd.type === 'Z') d += 'Z';
  }
  return d;
}

function getGlyphPath(font, text, startX, baselineY, fontSize) {
  let x = startX;
  let d = '';
  for (const char of text) {
    const glyph = font.charToGlyph(char);
    const p = glyph.getPath(x, baselineY, fontSize);
    d += pathToSVG(p, 2) + ' ';
    x += glyph.advanceWidth * (fontSize / font.unitsPerEm);
  }
  return { pathData: d.trim(), endX: x };
}

// 1. Wordmark Outlines
// Cap-height for Newsreader at size 25 is 25 * (1352 / 2000) = 16.90px.
// Mark height = 16.90 * 1.6 = 27.04px.
const wmInSyncHorizontal = getGlyphPath(fontBold, 'InSync', 0, 24, 25);
const wmHireHorizontal = getGlyphPath(fontItalic, 'Hire', 85, 24, 25);
const totalWordmarkWidth = Math.ceil(wmHireHorizontal.endX); // ~132px

// Stacked wordmark outlines (font size 20, cap-height 13.52px, mark height 21.6px ~ 36px optical)
const wmInSyncStacked = getGlyphPath(fontBold, 'InSync', 0, 20.16, 21);
const wmHireStacked = getGlyphPath(fontItalic, 'Hire', 72, 20.16, 21);
const stackedWordmarkWidth = Math.ceil(wmHireStacked.endX); // ~112px

console.log(`Extracted Newsreader Outlines:`);
console.log(`- Horizontal Wordmark Width: ${totalWordmarkWidth}px`);
console.log(`- Stacked Wordmark Width: ${stackedWordmarkWidth}px`);
console.log(`- Cap-Height at 25px: 16.90px, Required Mark Height: 27.04px`);

// Geometric Mark Definitions (32x32 Grid, Max 2 shapes, Max 2 colors, no stars/sparkles)
const CONCEPTS = [
  {
    id: 'verdict-check',
    name: 'Concept 1: Verdict Check',
    shortName: 'Verdict Check',
    rationale: 'A decisive checkmark uniting AI analysis with human verdict in a single continuous forward motion.',
    // Construction:
    // Grid: 32x32. Stroke width: 6.
    // Vertex at (13, 23).
    // Short stroke (AI): (5.5, 13.5) to (13, 23). Length = 12.10.
    // Long stroke (Primary): (12, 21.7) to (26, 6.5). Length = 20.66 (~1.71x).
    // Overlapping at vertex eliminates sliver artifact.
    markElements: `  <!-- Geometric Construction: 32x32 Grid, Stroke Width 6, Geometric Lines -->
  <!-- Vertex at (13, 23). Short stroke length = 12.10. Long stroke length = 20.66 (1.71x ratio). -->
  <!-- Short Left Stroke: AI Color (5.5, 13.5) -> (13, 23) -->
  <line x1="5.5" y1="13.5" x2="13" y2="23" stroke="var(--color-ai, var(--ai, #7c3aed))" stroke-width="6" stroke-linecap="round"/>
  <!-- Long Rising Stroke: Primary Color (12, 21.7) -> (26, 6.5), 1.7x length, overlapping vertex to eliminate sliver -->
  <line x1="12" y1="21.7" x2="26" y2="6.5" stroke="var(--color-primary, var(--primary, #2563eb))" stroke-width="6" stroke-linecap="round"/>`,
    markElementsMono: `  <!-- Mono Variant -->
  <line x1="5.5" y1="13.5" x2="13" y2="23" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-opacity="0.75"/>
  <line x1="12" y1="21.7" x2="26" y2="6.5" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>`,
    markElementsReversed: `  <!-- Reversed Variant -->
  <line x1="5.5" y1="13.5" x2="13" y2="23" stroke="#a78bfa" stroke-width="6" stroke-linecap="round"/>
  <line x1="12" y1="21.7" x2="26" y2="6.5" stroke="#ffffff" stroke-width="6" stroke-linecap="round"/>`,
    // Mark height in lockup = 27.04px (scale 27/32 = 0.84375), placed at x=4, y=8.5 (center y=22)
    horizontalTransform: 'translate(4, 8.5) scale(0.84375)',
    stackedTransform: 'translate(48, 8) scale(1.375)', // 44x44 centered in 140 width
  },
  {
    id: 'sync-ring',
    name: 'Concept 2: Sync Ring',
    shortName: 'Sync Ring',
    rationale: 'Two intelligences orbiting in sync around the central human verdict.',
    // Construction:
    // Grid: 32x32. Center (16, 16).
    // Outer R = 14, Stroke = 6 => Centerline R = 11, Inner R = 8.
    // 2-unit gaps at top (y=5.05) and bottom (y=26.95).
    // Solid primary dot centered: cx=16, cy=16, r=3.5 (clearance 4.5 units to inner ring).
    markElements: `  <!-- Geometric Construction: 32x32 Grid, Center (16, 16), Outer R=14, Stroke=6, Centerline R=11 -->
  <!-- 2-unit vertical split gaps at (15, 5.05)-(17, 5.05) and (15, 26.95)-(17, 26.95) -->
  <!-- Left AI Half Ring: Centerline Arc R=11, Stroke 6 -->
  <path d="M 15 5.05 A 11 11 0 0 0 15 26.95" stroke="var(--color-ai, var(--ai, #7c3aed))" stroke-width="6" stroke-linecap="butt"/>
  <!-- Right Primary Half Ring: Centerline Arc R=11, Stroke 6 -->
  <path d="M 17 5.05 A 11 11 0 0 1 17 26.95" stroke="var(--color-primary, var(--primary, #2563eb))" stroke-width="6" stroke-linecap="butt"/>
  <!-- Central Human Decision Dot: Center (16, 16), Radius 3.5 -->
  <circle cx="16" cy="16" r="3.5" fill="var(--color-primary, var(--primary, #2563eb))"/>`,
    markElementsMono: `  <!-- Mono Variant -->
  <path d="M 15 5.05 A 11 11 0 0 0 15 26.95" stroke="currentColor" stroke-width="6" stroke-linecap="butt" stroke-opacity="0.75"/>
  <path d="M 17 5.05 A 11 11 0 0 1 17 26.95" stroke="currentColor" stroke-width="6" stroke-linecap="butt"/>
  <circle cx="16" cy="16" r="3.5" fill="currentColor"/>`,
    markElementsReversed: `  <!-- Reversed Variant -->
  <path d="M 15 5.05 A 11 11 0 0 0 15 26.95" stroke="#a78bfa" stroke-width="6" stroke-linecap="butt"/>
  <path d="M 17 5.05 A 11 11 0 0 1 17 26.95" stroke="#ffffff" stroke-width="6" stroke-linecap="butt"/>
  <circle cx="16" cy="16" r="3.5" fill="#ffffff"/>`,
    horizontalTransform: 'translate(4, 8.5) scale(0.84375)',
    stackedTransform: 'translate(48, 8) scale(1.375)',
  },
  {
    id: 'monogram-ih',
    name: 'Concept 3: Monogram IH',
    shortName: 'Monogram IH',
    rationale: 'Architectural monogram of InSync Hire joining AI insight and Human authority with balanced harmony.',
    // Construction:
    // Grid: 32x32. Stroke weight: 6.
    // Bar 1 ('I', AI): x=7, y=7..25, rounded caps.
    // Bar 2 ('H' left, Primary): x=16, y=7..25, rounded caps. (Spacing to Bar 1: (16-3)-(7+3) = 3 units).
    // Bar 3 ('H' right, Primary): x=25, y=7..25, rounded caps. (Spacing to Bar 2: (25-3)-(16+3) = 3 units).
    // Crossbar ('H', Primary): (16, 16) to (25, 16), stroke-width 6.
    markElements: `  <!-- Geometric Construction: 32x32 Grid, Stroke Weight 6, 3-unit equal spacing -->
  <!-- 'I' Glyph: Vertical bar (x=7, y=7..25), Rounded Caps, AI Color -->
  <line x1="7" y1="7" x2="7" y2="25" stroke="var(--color-ai, var(--ai, #7c3aed))" stroke-width="6" stroke-linecap="round"/>
  <!-- 'H' Glyph: Two vertical bars (x=16, x=25) + central crossbar (y=16), Primary Color -->
  <path d="M 16 7 L 16 25 M 25 7 L 25 25 M 16 16 L 25 16" stroke="var(--color-primary, var(--primary, #2563eb))" stroke-width="6" stroke-linecap="round"/>`,
    markElementsMono: `  <!-- Mono Variant -->
  <line x1="7" y1="7" x2="7" y2="25" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-opacity="0.75"/>
  <path d="M 16 7 L 16 25 M 25 7 L 25 25 M 16 16 L 25 16" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>`,
    markElementsReversed: `  <!-- Reversed Variant -->
  <line x1="7" y1="7" x2="7" y2="25" stroke="#a78bfa" stroke-width="6" stroke-linecap="round"/>
  <path d="M 16 7 L 16 25 M 25 7 L 25 25 M 16 16 L 25 16" stroke="#ffffff" stroke-width="6" stroke-linecap="round"/>`,
    horizontalTransform: 'translate(4, 8.5) scale(0.84375)',
    stackedTransform: 'translate(48, 8) scale(1.375)',
  },
];

// Helper to generate full SVG strings
function generateMarkSvg(concept, variant = 'color') {
  let inner = concept.markElements;
  if (variant === 'mono') inner = concept.markElementsMono;
  if (variant === 'reversed') inner = concept.markElementsReversed;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32" fill="none" class="brand-mark brand-${concept.id}" role="img" aria-label="InSyncHire ${concept.shortName} mark">
${inner}
</svg>`;
}

function generateHorizontalLockupSvg(concept, variant = 'color') {
  let markInner = concept.markElements;
  let inSyncColor = 'var(--text-primary, #181816)';
  let hireColor = 'var(--color-primary, var(--primary, #2563eb))';

  if (variant === 'mono') {
    markInner = concept.markElementsMono;
    inSyncColor = 'currentColor';
    hireColor = 'currentColor';
  } else if (variant === 'reversed') {
    markInner = concept.markElementsReversed;
    inSyncColor = '#ffffff';
    hireColor = '#38bdf8';
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 186 44" fill="none" class="brand-lockup brand-lockup-horizontal" role="img" aria-label="InSyncHire ${concept.shortName} Horizontal Lockup">
  <!-- Mark (Cap-Height 16.9px * 1.6 = 27.04px, placed at x=4, y=8.5) -->
  <g transform="${concept.horizontalTransform}">
${markInner}
  </g>
  <!-- Newsreader Wordmark: 'InSync' in 700 bold + 'Hire' in italic -->
  <g transform="translate(46, 6)" class="brand-wordmark-group">
    <path d="${wmInSyncHorizontal.pathData}" fill="${inSyncColor}"/>
    <path d="${wmHireHorizontal.pathData}" fill="${hireColor}"/>
  </g>
</svg>`;
}

function generateStackedLockupSvg(concept, variant = 'color') {
  let markInner = concept.markElements;
  let inSyncColor = 'var(--text-primary, #181816)';
  let hireColor = 'var(--color-primary, var(--primary, #2563eb))';

  if (variant === 'mono') {
    markInner = concept.markElementsMono;
    inSyncColor = 'currentColor';
    hireColor = 'currentColor';
  } else if (variant === 'reversed') {
    markInner = concept.markElementsReversed;
    inSyncColor = '#ffffff';
    hireColor = '#38bdf8';
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 96" fill="none" class="brand-lockup brand-lockup-stacked" role="img" aria-label="InSyncHire ${concept.shortName} Stacked Lockup">
  <!-- Mark Centered at x=48, y=8 (44x44 bounding box) -->
  <g transform="${concept.stackedTransform}">
${markInner}
  </g>
  <!-- Newsreader Wordmark Centered Below at x=14, y=64 -->
  <g transform="translate(14, 64)" class="brand-wordmark-group">
    <path d="${wmInSyncStacked.pathData}" fill="${inSyncColor}"/>
    <path d="${wmHireStacked.pathData}" fill="${hireColor}"/>
  </g>
</svg>`;
}

// Ensure target directories exist
const conceptsDir = path.resolve(__dirname, '../../public/brand/concepts');
if (!fs.existsSync(conceptsDir)) {
  fs.mkdirSync(conceptsDir, { recursive: true });
}

// Remove all old concept files (c1, c2, c3 from L1)
const existingFiles = fs.readdirSync(conceptsDir);
for (const file of existingFiles) {
  fs.unlinkSync(path.join(conceptsDir, file));
  console.log(`Deleted old concept asset: ${file}`);
}

// Generate new concept SVG files
const generatedConceptsData = [];

for (let i = 0; i < CONCEPTS.length; i++) {
  const c = CONCEPTS[i];
  const prefix = `c${i + 1}`;

  const markColor = generateMarkSvg(c, 'color');
  const markMono = generateMarkSvg(c, 'mono');
  const markReversed = generateMarkSvg(c, 'reversed');

  const lockupHColor = generateHorizontalLockupSvg(c, 'color');
  const lockupHMono = generateHorizontalLockupSvg(c, 'mono');
  const lockupHReversed = generateHorizontalLockupSvg(c, 'reversed');

  const lockupSColor = generateStackedLockupSvg(c, 'color');
  const lockupSMono = generateStackedLockupSvg(c, 'mono');
  const lockupSReversed = generateStackedLockupSvg(c, 'reversed');

  // Write SVGs to public/brand/concepts/
  fs.writeFileSync(path.join(conceptsDir, `${prefix}-mark.svg`), markColor);
  fs.writeFileSync(path.join(conceptsDir, `${prefix}-mark-mono.svg`), markMono);
  fs.writeFileSync(path.join(conceptsDir, `${prefix}-mark-reversed.svg`), markReversed);

  fs.writeFileSync(path.join(conceptsDir, `${prefix}-lockup-horizontal.svg`), lockupHColor);
  fs.writeFileSync(path.join(conceptsDir, `${prefix}-lockup-horizontal-mono.svg`), lockupHMono);
  fs.writeFileSync(path.join(conceptsDir, `${prefix}-lockup-horizontal-reversed.svg`), lockupHReversed);

  fs.writeFileSync(path.join(conceptsDir, `${prefix}-lockup-stacked.svg`), lockupSColor);
  fs.writeFileSync(path.join(conceptsDir, `${prefix}-lockup-stacked-mono.svg`), lockupSMono);
  fs.writeFileSync(path.join(conceptsDir, `${prefix}-lockup-stacked-reversed.svg`), lockupSReversed);

  console.log(`Generated SVG kit for ${c.name} (${prefix})`);

  generatedConceptsData.push({
    id: c.id,
    name: c.name,
    shortName: c.shortName,
    rationale: c.rationale,
    markSvg: markColor,
    markSmallSvg: markColor, // Pure 32x32 primitives scale natively to 16px & 24px without detail loss
    lockupHorizontalSvg: lockupHColor,
    lockupStackedSvg: lockupSColor,
  });
}

// Also write wordmark.svg, wordmark-mono.svg, wordmark-reversed.svg in public/brand/
const publicBrandDir = path.resolve(__dirname, '../../public/brand');
const wmSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 134 32" fill="none" class="brand-wordmark" role="img" aria-label="InSyncHire Wordmark">
  <g transform="translate(0, 4)">
    <path d="${wmInSyncHorizontal.pathData}" fill="var(--text-primary, #181816)"/>
    <path d="${wmHireHorizontal.pathData}" fill="var(--color-primary, var(--primary, #2563eb))"/>
  </g>
</svg>`;
const wmMonoSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 134 32" fill="none" class="brand-wordmark-mono" role="img" aria-label="InSyncHire Wordmark Mono">
  <g transform="translate(0, 4)">
    <path d="${wmInSyncHorizontal.pathData}" fill="currentColor"/>
    <path d="${wmHireHorizontal.pathData}" fill="currentColor"/>
  </g>
</svg>`;
const wmReversedSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 134 32" fill="none" class="brand-wordmark-reversed" role="img" aria-label="InSyncHire Wordmark Reversed">
  <g transform="translate(0, 4)">
    <path d="${wmInSyncHorizontal.pathData}" fill="#ffffff"/>
    <path d="${wmHireHorizontal.pathData}" fill="#38bdf8"/>
  </g>
</svg>`;

fs.writeFileSync(path.join(publicBrandDir, 'wordmark.svg'), wmSvg);
fs.writeFileSync(path.join(publicBrandDir, 'wordmark-mono.svg'), wmMonoSvg);
fs.writeFileSync(path.join(publicBrandDir, 'wordmark-reversed.svg'), wmReversedSvg);

// Write TypeScript Data File for Angular Brand Preview Component
const tsDataPath = path.resolve(__dirname, '../../src/app/features/brand-preview/brand-concepts.data.ts');
const tsContent = `/**
 * Auto-generated brand concepts data for Task L1.1 Rebuild
 * Pure geometric primitives on 32x32 grid with Newsreader vector outlines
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

export const BRAND_CONCEPTS: BrandConcept[] = ${JSON.stringify(generatedConceptsData, null, 2)};
`;

fs.writeFileSync(tsDataPath, tsContent);
console.log(`Updated brand-concepts.data.ts with 3 new geometric concepts.`);
