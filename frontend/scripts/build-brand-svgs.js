/**
 * InSyncHire Brand Asset Builder
 * Generates mathematically constructed SVG marks and outlined wordmarks
 * based on true Inter 600 and Newsreader 500 Italic glyphs.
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

// Generate wordmark outlines
// Baseline at y=28, total height 40, width ~176
const insyncOutlines = getGlyphPath(fInter, 'InSync', 0, 27, 26);
const hireOutlines = getGlyphPath(fNews, 'Hire', insyncOutlines.endX + 3.5, 27, 27);

const wordmarkWidth = Math.ceil(hireOutlines.endX);
console.log(`Wordmark outline generated: InSync width = ${insyncOutlines.endX.toFixed(2)}, total width = ${wordmarkWidth}`);

module.exports = {
  insyncPath: insyncOutlines.pathData,
  hirePath: hireOutlines.pathData,
  wordmarkWidth,
};
