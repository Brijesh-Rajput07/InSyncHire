const fs = require('fs');
const path = require('path');

const brandDir = path.join(__dirname, '../public/brand');
const lockupH = fs.readFileSync(path.join(brandDir, 'lockup-horizontal.svg'), 'utf8');
const lockupS = fs.readFileSync(path.join(brandDir, 'lockup-stacked.svg'), 'utf8');
const markSmall = fs.readFileSync(path.join(brandDir, 'mark-small.svg'), 'utf8');
const mark = fs.readFileSync(path.join(brandDir, 'mark.svg'), 'utf8');

const dataFile = path.join(__dirname, '../src/app/features/brand-preview/brand-concepts.data.ts');
const code = fs.readFileSync(dataFile, 'utf8');

// Parse data file
const beforeC2 = code.substring(0, code.indexOf("id: 'handshake-loop'"));
const afterC2 = code.substring(code.indexOf("id: 'gate'"));

const c2Block = `id: 'handshake-loop',
    name: 'Concept 2: Handshake Loop',
    shortName: 'Handshake Loop',
    rationale:
      'Continuous dual-path Möbius-like geometry where AI velocity flows seamlessly into human evaluation, fusing an "S" synchronization arc with an "H" hiring portal.',
    markSvg:
      ${JSON.stringify(mark)},
    markSmallSvg:
      ${JSON.stringify(markSmall)},
    lockupHorizontalSvg:
      ${JSON.stringify(lockupH)},
    lockupStackedSvg:
      ${JSON.stringify(lockupS)},
  },
  {
    `;

fs.writeFileSync(dataFile, beforeC2 + c2Block + afterC2);
console.log('Successfully updated brand-concepts.data.ts!');
