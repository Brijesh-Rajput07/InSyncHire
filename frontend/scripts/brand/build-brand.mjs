import sharp from 'sharp';
import pngToIco from 'png-to-ico';
import { mkdir, writeFile } from 'node:fs/promises';

const out = 'public/brand';
await mkdir(out, { recursive: true });

const icon = (scale, rounded = true, bg = '#0f1115') => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" ${rounded ? 'rx="14"' : ''} fill="${bg}"/>
  <g transform="translate(32 32) scale(${scale}) translate(-32 -32)" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="M 12 23 L 12 17 L 32 6 L 52 17 L 52 23" stroke="#38bdf8" stroke-width="5.2"/>
    <path d="M 12 41 L 12 47 L 32 58 L 52 47 L 52 41" stroke="#38bdf8" stroke-width="5.2"/>
    <path d="M 25 22.5 L 10.5 32 L 25 41.5" stroke="#38bdf8" stroke-width="5.2"/>
    <path d="M 39 22.5 L 53.5 32 L 39 41.5" stroke="#38bdf8" stroke-width="5.2"/>
    <circle cx="32" cy="32" r="5" fill="#34d399" stroke="none"/>
  </g></svg>`;

const png = (svg, size, file) =>
  sharp(Buffer.from(svg), { density: 600 }).resize(size, size).png().toFile(`${out}/${file}`);

for (const s of [16, 32, 48, 192, 512]) await png(icon(0.82), s, `icon-${s}.png`);
await png(icon(0.82, false), 180, 'apple-touch-icon.png');
await png(icon(0.58, false), 512, 'icon-maskable-512.png');

const ico = await pngToIco([`${out}/icon-16.png`, `${out}/icon-32.png`, `${out}/icon-48.png`]);
await writeFile('public/favicon.ico', ico);
console.log('brand assets built');
