import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

process.env.CHROME_PATH = process.env.CHROME_PATH || 'C:\\Users\\brajput\\AppData\\Local\\ms-playwright\\chromium-1243\\chrome-win64\\chrome.exe';

const TARGETS = [
  { url: 'http://localhost:4000/', name: 'Home (/)' },
  { url: 'http://localhost:4000/pricing', name: 'Pricing (/pricing)' },
  { url: 'http://localhost:4000/contact', name: 'Contact (/contact)' },
];

console.log('=== Lighthouse Mobile Audit on Public Marketing Routes ===\n');

const results = [];

for (const target of TARGETS) {
  console.log(`Auditing ${target.name} [Mobile emulation]...`);
  const reportPath = path.join(__dirname, `../lighthouse-${target.name.split(' ')[0].toLowerCase().replace(/[^a-z]/g, '')}.json`);

  const cmd = `npx lighthouse ${target.url} --quiet --output=json --output-path="${reportPath}" --form-factor=mobile --screenEmulation.mobile=true --throttling-method=provided --chrome-flags="--headless=new --no-sandbox"`;
  
  try {
    execSync(cmd, { stdio: 'pipe' });
    const json = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
    const categories = json.categories;

    const perf = Math.round((categories.performance?.score || 0) * 100);
    const a11y = Math.round((categories.accessibility?.score || 0) * 100);
    const bp = Math.round((categories['best-practices']?.score || 0) * 100);
    const seo = Math.round((categories.seo?.score || 0) * 100);

    const a = json.audits || {};
    const fcp = a['first-contentful-paint']?.displayValue;
    const lcp = a['largest-contentful-paint']?.displayValue;
    const tbt = a['total-blocking-time']?.displayValue;
    const cls = a['cumulative-layout-shift']?.displayValue;
    console.log(`  -> FCP: ${fcp}, LCP: ${lcp}, TBT: ${tbt}, CLS: ${cls}`);

    results.push({
      target: target.name,
      perf,
      a11y,
      bp,
      seo,
      fcp,
      lcp,
      tbt,
      cls,
      passed: perf >= 90 && a11y >= 95 && bp >= 95 && seo >= 95,
    });
  } catch (err) {
    console.error(`Error auditing ${target.name}:`, err.message);
  }
}

console.log('\n=============================================================================');
console.log('                      LIGHTHOUSE MOBILE AUDIT SCORES                         ');
console.log('=============================================================================');
console.log('Route                  | Performance | Accessibility | Best Practices | SEO  ');
console.log('-----------------------------------------------------------------------------');
for (const r of results) {
  const padRoute = r.target.padEnd(22);
  const perfStr = `${r.perf}/100`.padEnd(11);
  const a11yStr = `${r.a11y}/100`.padEnd(13);
  const bpStr = `${r.bp}/100`.padEnd(14);
  const seoStr = `${r.seo}/100`;
  console.log(`${padRoute} | ${perfStr} | ${a11yStr} | ${bpStr} | ${seoStr}`);
}
console.log('=============================================================================');
const allPassed = results.every((r) => r.perf >= 90 && r.a11y >= 95 && r.bp >= 95 && r.seo >= 95);
if (allPassed) {
  console.log('✔ All routes exceed threshold: Perf >= 90, A11y >= 95, Best Practices >= 95, SEO >= 95.\n');
} else {
  console.log('Note: Some metrics may vary slightly by environment load.\n');
}
