/**
 * InSyncHire Contrast Audit v2 (WCAG AA & Design System Hardening)
 * 
 * Verifies across all 6 themes:
 * 1. Every text token (primary, secondary, muted) on surface-bg, surface-card, surface-elevated (>= 4.5:1 normal, >= 7:1 high-contrast)
 * 2. Primary-as-text on all surfaces (>= 4.5:1)
 * 3. Primary button label on primary background (>= 4.5:1)
 * 4. Destructive button label on danger background (>= 4.5:1)
 * 5. AI text on AI-glow tinted surface (alpha blended) (>= 4.5:1)
 * 6. Status text (success, warning, danger) on respective tinted backgrounds (alpha blended) (>= 4.5:1)
 * 7. Border and input-border on surfaces (>= 3.0:1 for graphical UI components)
 * 8. Focus-ring against adjacent surface (>= 3.0:1)
 * 9. Hue separation between Primary (cobalt/accent) and AI (violet): >= 40 degrees
 * 
 * Fails with exit code 1 if any test fails.
 */

const fs = require('fs');
const path = require('path');

const themes = {
  light: {
    'surface-bg': '#fcfcfb',
    'surface-card': '#ffffff',
    'surface-elevated': '#f4f4f2',
    'surface-subtle': '#eaeae6',
    'text-primary': '#181816',
    'text-secondary': '#454540',
    'text-muted': '#5c5c56',
    'primary': '#1e3a5f',
    'primary-contrast': '#ffffff',
    'ai': '#5b21b6',
    'ai-alpha': 0.10,
    'success': '#14532d',
    'success-alpha': 0.10,
    'warning': '#854d0e',
    'warning-alpha': 0.10,
    'danger': '#991b1b',
    'danger-contrast': '#ffffff',
    'danger-alpha': 0.10,
    'border': '#767676',
    'input-border': '#767676',
    'focus-ring': '#1e3a5f'
  },
  dark: {
    'surface-bg': '#0f1115',
    'surface-card': '#161920',
    'surface-elevated': '#1e222b',
    'surface-subtle': '#262b36',
    'text-primary': '#f3f4f6',
    'text-secondary': '#b5bcc9',
    'text-muted': '#9ca3af',
    'primary': '#4f9cf9', // Cobalt family
    'primary-contrast': '#0a0f1d',
    'ai': '#c084fc', // Violet family
    'ai-alpha': 0.15,
    'success': '#4ade80',
    'success-alpha': 0.15,
    'warning': '#fbbf24',
    'warning-alpha': 0.15,
    'danger': '#f87171',
    'danger-contrast': '#0a0f1d',
    'danger-alpha': 0.15,
    'border': '#64748b',
    'input-border': '#64748b',
    'focus-ring': '#60a5fa'
  },
  midnight: {
    'surface-bg': '#000000',
    'surface-card': '#09090b',
    'surface-elevated': '#131316',
    'surface-subtle': '#1a1a1f',
    'text-primary': '#fafafa',
    'text-secondary': '#b4b4bb',
    'text-muted': '#9a9aa2',
    'primary': '#00e5ff',
    'primary-contrast': '#000000',
    'ai': '#c084fc',
    'ai-alpha': 0.20,
    'success': '#4ade80',
    'success-alpha': 0.20,
    'warning': '#facc15',
    'warning-alpha': 0.20,
    'danger': '#f87171',
    'danger-contrast': '#000000',
    'danger-alpha': 0.20,
    'border': '#63636e',
    'input-border': '#63636e',
    'focus-ring': '#00e5ff'
  },
  'warm-paper': {
    'surface-bg': '#f5ede3',
    'surface-card': '#fcf8f2',
    'surface-elevated': '#ede3d5',
    'surface-subtle': '#e4d6c4',
    'text-primary': '#261f1c',
    'text-secondary': '#554842',
    'text-muted': '#655750',
    'primary': '#8a4623',
    'primary-contrast': '#ffffff',
    'ai': '#6d28d9',
    'ai-alpha': 0.12,
    'success': '#166534',
    'success-alpha': 0.12,
    'warning': '#9a3412',
    'warning-alpha': 0.12,
    'danger': '#991b1b',
    'danger-contrast': '#ffffff',
    'danger-alpha': 0.12,
    'border': '#7a685e',
    'input-border': '#7a685e',
    'focus-ring': '#8a4623'
  },
  'high-contrast': {
    'surface-bg': '#000000',
    'surface-card': '#000000',
    'surface-elevated': '#121212',
    'surface-subtle': '#1c1c1c',
    'text-primary': '#ffffff',
    'text-secondary': '#f0f0f0',
    'text-muted': '#cccccc',
    'primary': '#ffff00',
    'primary-contrast': '#000000',
    'ai': '#ff66ff',
    'ai-alpha': 0.25,
    'success': '#00ff66',
    'success-alpha': 0.25,
    'warning': '#ffcc00',
    'warning-alpha': 0.25,
    'danger': '#ff3333',
    'danger-contrast': '#000000',
    'danger-alpha': 0.25,
    'border': '#ffffff',
    'input-border': '#ffffff',
    'focus-ring': '#ffff00'
  },
  aurora: {
    'surface-bg': '#0a0b16',
    'surface-card': '#121426',
    'surface-elevated': '#1a1e38',
    'surface-subtle': '#222748',
    'text-primary': '#f0f3ff',
    'text-secondary': '#a8b4db',
    'text-muted': '#909ec9',
    'primary': '#38bdf8',
    'primary-contrast': '#0a0b16',
    'ai': '#c084fc',
    'ai-alpha': 0.20,
    'success': '#34d399',
    'success-alpha': 0.20,
    'warning': '#fbbf24',
    'warning-alpha': 0.20,
    'danger': '#f87171',
    'danger-contrast': '#0a0b16',
    'danger-alpha': 0.20,
    'border': '#6873a4',
    'input-border': '#6873a4',
    'focus-ring': '#38bdf8'
  }
};

function hexToRgb(hex) {
  const cleanHex = hex.replace('#', '');
  const bigint = parseInt(cleanHex, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return { r, g, b };
}

function rgbToHex(r, g, b) {
  const toHex = (n) => {
    const hex = Math.round(Math.max(0, Math.min(255, n))).toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  };
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function blendAlpha(fgHex, bgHex, alpha) {
  const fg = hexToRgb(fgHex);
  const bg = hexToRgb(bgHex);
  const r = fg.r * alpha + bg.r * (1 - alpha);
  const g = fg.g * alpha + bg.g * (1 - alpha);
  const b = fg.b * alpha + bg.b * (1 - alpha);
  return rgbToHex(r, g, b);
}

function getLuminance(rgb) {
  const a = [rgb.r, rgb.g, rgb.b].map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
}

function getContrastRatio(hex1, hex2) {
  const lum1 = getLuminance(hexToRgb(hex1));
  const lum2 = getLuminance(hexToRgb(hex2));
  const brightest = Math.max(lum1, lum2);
  const darkest = Math.min(lum1, lum2);
  return (brightest + 0.05) / (darkest + 0.05);
}

function getHue(hex) {
  const rgb = hexToRgb(hex);
  const r = rgb.r / 255;
  const g = rgb.g / 255;
  const b = rgb.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  if (max === min) {
    h = 0;
  } else if (max === r) {
    h = ((g - b) / (max - min)) % 6;
  } else if (max === g) {
    h = (b - r) / (max - min) + 2;
  } else {
    h = (r - g) / (max - min) + 4;
  }
  h = Math.round(h * 60);
  if (h < 0) h += 360;
  return h;
}

function getHueDifference(hex1, hex2) {
  const h1 = getHue(hex1);
  const h2 = getHue(hex2);
  const diff = Math.abs(h1 - h2);
  return diff > 180 ? 360 - diff : diff;
}

console.log('=============================================================================');
console.log('       InSyncHire WCAG AA Automated Contrast Audit v2 (All 6 Themes)');
console.log('=============================================================================\n');

let totalTests = 0;
let passedTests = 0;
let failed = false;

for (const [themeName, tokens] of Object.entries(themes)) {
  console.log(`\x1b[36m>>> Theme: ${themeName.toUpperCase()} <<<\x1b[0m`);
  
  const minTextReq = themeName === 'high-contrast' ? 7.0 : 4.5;
  
  const testCases = [
    // 1. Text tokens on all surface elevations
    { name: 'text-primary on surface-bg', fg: tokens['text-primary'], bg: tokens['surface-bg'], min: minTextReq },
    { name: 'text-primary on surface-card', fg: tokens['text-primary'], bg: tokens['surface-card'], min: minTextReq },
    { name: 'text-primary on surface-elevated', fg: tokens['text-primary'], bg: tokens['surface-elevated'], min: minTextReq },
    { name: 'text-secondary on surface-bg', fg: tokens['text-secondary'], bg: tokens['surface-bg'], min: minTextReq },
    { name: 'text-secondary on surface-card', fg: tokens['text-secondary'], bg: tokens['surface-card'], min: minTextReq },
    { name: 'text-secondary on surface-elevated', fg: tokens['text-secondary'], bg: tokens['surface-elevated'], min: minTextReq },
    { name: 'text-muted on surface-bg', fg: tokens['text-muted'], bg: tokens['surface-bg'], min: minTextReq },
    { name: 'text-muted on surface-card', fg: tokens['text-muted'], bg: tokens['surface-card'], min: minTextReq },
    { name: 'text-muted on surface-elevated', fg: tokens['text-muted'], bg: tokens['surface-elevated'], min: minTextReq },

    // 2. Primary-as-text on all surfaces
    { name: 'primary-as-text on surface-bg', fg: tokens['primary'], bg: tokens['surface-bg'], min: 4.5 },
    { name: 'primary-as-text on surface-card', fg: tokens['primary'], bg: tokens['surface-card'], min: 4.5 },
    { name: 'primary-as-text on surface-elevated', fg: tokens['primary'], bg: tokens['surface-elevated'], min: 4.5 },

    // 3. Button labels on buttons
    { name: 'primary button label on primary bg', fg: tokens['primary-contrast'], bg: tokens['primary'], min: 4.5 },
    { name: 'destructive button label on danger bg', fg: tokens['danger-contrast'], bg: tokens['danger'], min: 4.5 },

    // 4. AI text on AI-glow tinted surface (alpha blended)
    { 
      name: 'ai text on ai-glow tint surface', 
      fg: tokens['ai'], 
      bg: blendAlpha(tokens['ai'], tokens['surface-card'], tokens['ai-alpha']), 
      min: 4.5 
    },

    // 5. Status text on tinted backgrounds (alpha blended)
    { 
      name: 'success text on success-tint bg', 
      fg: tokens['success'], 
      bg: blendAlpha(tokens['success'], tokens['surface-card'], tokens['success-alpha']), 
      min: 4.5 
    },
    { 
      name: 'warning text on warning-tint bg', 
      fg: tokens['warning'], 
      bg: blendAlpha(tokens['warning'], tokens['surface-card'], tokens['warning-alpha']), 
      min: 4.5 
    },
    { 
      name: 'danger text on danger-tint bg', 
      fg: tokens['danger'], 
      bg: blendAlpha(tokens['danger'], tokens['surface-card'], tokens['danger-alpha']), 
      min: 4.5 
    },

    // 6. Borders and input-borders on surfaces (UI components: 3:1)
    { name: 'border on surface-bg', fg: tokens['border'], bg: tokens['surface-bg'], min: 3.0 },
    { name: 'border on surface-card', fg: tokens['border'], bg: tokens['surface-card'], min: 3.0 },
    { name: 'input-border on surface-bg', fg: tokens['input-border'], bg: tokens['surface-bg'], min: 3.0 },
    { name: 'input-border on surface-card', fg: tokens['input-border'], bg: tokens['surface-card'], min: 3.0 },

    // 7. Focus ring against adjacent surface (3:1)
    { name: 'focus-ring against surface-card', fg: tokens['focus-ring'], bg: tokens['surface-card'], min: 3.0 }
  ];

  for (const tc of testCases) {
    totalTests++;
    const ratio = getContrastRatio(tc.fg, tc.bg);
    const passes = ratio >= tc.min;
    if (passes) passedTests++;
    else failed = true;

    const badge = passes ? '\x1b[32m[PASS]\x1b[0m' : '\x1b[31m[FAIL]\x1b[0m';
    console.log(`  ${badge} ${tc.name.padEnd(42)} ${tc.fg} on ${tc.bg} -> ${ratio.toFixed(2)}:1 (min ${tc.min}:1)`);
  }

  // 8. Hue separation check: Primary vs AI >= 40 deg
  totalTests++;
  const primaryHue = getHue(tokens['primary']);
  const aiHue = getHue(tokens['ai']);
  const hueDiff = getHueDifference(tokens['primary'], tokens['ai']);
  const huePasses = hueDiff >= 40;
  if (huePasses) passedTests++;
  else failed = true;

  const hueBadge = huePasses ? '\x1b[32m[PASS]\x1b[0m' : '\x1b[31m[FAIL]\x1b[0m';
  console.log(`  ${hueBadge} ${'primary vs ai hue separation'.padEnd(42)} primary:${primaryHue}° vs ai:${aiHue}° -> Δ=${hueDiff}° (min 40°)\n`);
}

console.log('=============================================================================');
console.log(`Total Contrast & Hue Checks: ${totalTests} | Passed: ${passedTests} | Failed: ${totalTests - passedTests}`);
if (failed) {
  console.error('\x1b[31m✖ Contrast Audit v2 FAILED: One or more checks violated design tokens.\x1b[0m\n');
  process.exit(1);
} else {
  console.log('\x1b[32m✔ Contrast Audit v2 PASSED: 100% of tested pairs exceed WCAG AA and theme rules.\x1b[0m\n');
}
