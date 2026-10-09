import { chromium } from 'playwright';
import { writeFile, unlink } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDir = path.resolve(__dirname, '..');
const outDir = path.join(frontendDir, 'public', 'brand');
const tempHtmlPath = path.join(frontendDir, 'public', 'temp-social-card.html');

const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <style>
    @font-face {
      font-family: 'Newsreader';
      src: url('/fonts/newsreader-latin-500-normal.woff2') format('woff2');
      font-weight: 500 600;
      font-style: normal;
    }
    @font-face {
      font-family: 'Inter';
      src: url('/fonts/inter-latin-400-normal.woff2') format('woff2');
      font-weight: 400;
      font-style: normal;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background-color: #0f1115;
      color: #f3f4f6;
      font-family: 'Inter', -apple-system, sans-serif;
      width: 100vw;
      height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }
    .card {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 72px 84px;
      background: radial-gradient(circle at 80% 20%, rgba(192, 132, 252, 0.08) 0%, transparent 60%),
                  radial-gradient(circle at 20% 80%, rgba(79, 156, 249, 0.08) 0%, transparent 60%),
                  #0f1115;
      border: 1px solid rgba(255, 255, 255, 0.08);
      position: relative;
    }
    .top-badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-family: 'Inter', monospace;
      font-size: 14px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: #c084fc;
      background: rgba(192, 132, 252, 0.1);
      padding: 8px 16px;
      border-radius: 9999px;
      border: 1px solid rgba(192, 132, 252, 0.25);
      width: fit-content;
    }
    .logo-row {
      display: flex;
      align-items: center;
      gap: 32px;
      margin-top: 16px;
    }
    .mark-svg {
      width: 120px;
      height: 120px;
      flex: none;
    }
    .wordmark {
      font-family: 'Newsreader', Georgia, serif;
      font-size: 88px;
      font-weight: 600;
      letter-spacing: -0.02em;
      color: #f3f4f6;
      line-height: 1;
    }
    .wordmark em {
      font-style: italic;
      font-weight: 400;
      color: #f3f4f6;
      margin-left: 2px;
    }
    .tagline {
      font-size: 32px;
      font-weight: 400;
      color: #94a3b8;
      max-width: 900px;
      line-height: 1.35;
      margin-top: 16px;
    }
    .footer-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-top: 1px solid rgba(255, 255, 255, 0.1);
      padding-top: 28px;
      font-size: 16px;
      color: #64748b;
    }
    .features {
      display: flex;
      gap: 24px;
      color: #cbd5e1;
      font-weight: 500;
    }
    .feature-item {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #4f9cf9;
    }
  </style>
</head>
<body>
  <div class="card">
    <div>
      <div class="top-badge">
        <span>✦ Multi-Tenant Hiring Architecture</span>
      </div>
      <div class="logo-row">
        <svg class="mark-svg" viewBox="0 0 64 64" fill="none">
          <!-- Hexagonal Code Prism Frame (Primary Blue) -->
          <path d="M 12 23 L 12 17 L 32 6 L 52 17 L 52 23" stroke="#4f9cf9" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M 12 41 L 12 47 L 32 58 L 52 47 L 52 41" stroke="#4f9cf9" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M 25 22.5 L 10.5 32 L 25 41.5" stroke="#4f9cf9" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M 39 22.5 L 53.5 32 L 39 41.5" stroke="#4f9cf9" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round" />
          <!-- Central Assessment Node (AI Purple) -->
          <circle cx="32" cy="32" r="5" fill="#c084fc" stroke="#c084fc" stroke-width="0.5" />
        </svg>
        <span class="wordmark">InSync<em>Hire</em></span>
      </div>
      <p class="tagline">
        The synchronized human-in-the-loop technical interview platform with objective evidence citations.
      </p>
    </div>

    <div class="footer-bar">
      <div class="features">
        <div class="feature-item"><span class="dot"></span><span>Real-Time Code Intelligence</span></div>
        <div class="feature-item"><span class="dot"></span><span>Multi-Modal Scorecard Synthesis</span></div>
        <div class="feature-item"><span class="dot"></span><span>Strict Anti-Bias Guardrails</span></div>
      </div>
      <div>insynchire.com</div>
    </div>
  </div>
</body>
</html>`;

async function main() {
  await writeFile(tempHtmlPath, htmlContent, 'utf8');

  const browser = await chromium.launch();

  // 1. OG Image: 1200 x 630
  const contextOg = await browser.newContext({ viewport: { width: 1200, height: 630 } });
  const pageOg = await contextOg.newPage();
  await pageOg.goto(`file://${tempHtmlPath}`);
  await pageOg.waitForTimeout(500);
  await pageOg.screenshot({ path: path.join(outDir, 'og-image.png') });
  await contextOg.close();
  console.log('og-image.png generated (1200x630)');

  // 2. Twitter Image: 1200 x 600
  const contextTw = await browser.newContext({ viewport: { width: 1200, height: 600 } });
  const pageTw = await contextTw.newPage();
  await pageTw.goto(`file://${tempHtmlPath}`);
  await pageTw.waitForTimeout(500);
  await pageTw.screenshot({ path: path.join(outDir, 'twitter-image.png') });
  await contextTw.close();
  console.log('twitter-image.png generated (1200x600)');

  await browser.close();
  await unlink(tempHtmlPath);
  console.log('Social cards generation complete; temporary dev page cleaned up.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
