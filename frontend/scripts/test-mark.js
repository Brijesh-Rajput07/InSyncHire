const sharp = require('sharp');

function makeSvg(bg, strokeCol, dotCol, strokeWidth = 5.2) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="256" height="256">
    <rect width="64" height="64" fill="${bg}"/>
    <!-- Top roof -->
    <path d="M 12 23 L 12 17 L 32 6 L 52 17 L 52 23" fill="none" stroke="${strokeCol}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- Bottom floor -->
    <path d="M 12 41 L 12 47 L 32 58 L 52 47 L 52 41" fill="none" stroke="${strokeCol}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- Left bracket < -->
    <path d="M 25 22.5 L 10.5 32 L 25 41.5" fill="none" stroke="${strokeCol}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- Right bracket > -->
    <path d="M 39 22.5 L 53.5 32 L 39 41.5" fill="none" stroke="${strokeCol}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- Central AI node -->
    <circle cx="32" cy="32" r="5" fill="${dotCol}"/>
  </svg>`;
}

async function run() {
  const darkSvg = makeSvg('#0f1115', '#38bdf8', '#34d399', 5.2);
  const lightSvg = makeSvg('#fcfcfb', '#1d4ed8', '#059669', 5.2);

  await sharp(Buffer.from(darkSvg)).png().toFile('../test_mark_dark_v2.png');
  await sharp(Buffer.from(lightSvg)).png().toFile('../test_mark_light_v2.png');
  console.log('v2 test marks generated');
}

run();
