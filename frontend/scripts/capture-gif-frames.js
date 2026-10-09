const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { execSync } = require('child_process');

const REPO_ROOT = path.resolve(__dirname, '..', '..');
const SCREENSHOTS_DIR = path.join(__dirname, '..', 'e2e', 'screenshots');
const ARTIFACTS_DIR = 'C:\\Users\\brajput\\.gemini\\antigravity-cli\\brain\\eee4772c-f0fd-4837-9ace-6720f03b20ea';
const FRAMES_DIR = path.join(SCREENSHOTS_DIR, 'gif-frames');

async function captureAnimationFrames() {
  if (!fs.existsSync(FRAMES_DIR)) {
    fs.mkdirSync(FRAMES_DIR, { recursive: true });
  }

  console.log('Launching browser to capture signature approval animation...');
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 }
  });

  await page.goto('http://localhost:3333');
  await page.waitForLoadState('networkidle');

  const sim = page.locator('app-interview-simulation');
  await sim.scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);

  const approveBtn = sim.locator('button:has-text("Approve Suggestion")');
  
  // Capture frame 0 (idle state)
  const card = sim.locator('.border.rounded-xl').first();
  await card.screenshot({ path: path.join(FRAMES_DIR, 'frame_00.png') });

  // Click approve to start signature moment
  await approveBtn.click();

  // Capture 14 frames at 150ms intervals (total ~2.1 seconds)
  for (let i = 1; i <= 14; i++) {
    await page.waitForTimeout(150);
    const framePath = path.join(FRAMES_DIR, `frame_${String(i).padStart(2, '0')}.png`);
    await card.screenshot({ path: framePath });
  }

  await browser.close();
  console.log('Frames captured successfully. Now creating animated GIF with Python Pillow...');

  // Python script to compile GIF using Pillow
  const pyScript = path.join(__dirname, 'create-gif.py');
  fs.writeFileSync(pyScript, `
import os
import glob
from PIL import Image

frames_dir = r"${FRAMES_DIR}"
out_gif_screenshots = r"${path.join(SCREENSHOTS_DIR, 'signature-approve-loop.gif')}"
out_gif_artifacts = r"${path.join(ARTIFACTS_DIR, 'signature-approve-loop.gif')}"

frame_files = sorted(glob.glob(os.path.join(frames_dir, "frame_*.png")))
if not frame_files:
    print("No frames found!")
    exit(1)

images = [Image.open(f) for f in frame_files]

# Save as animated GIF: 150ms duration per frame, loop indefinitely
images[0].save(
    out_gif_screenshots,
    save_all=True,
    append_images=images[1:],
    duration=150,
    loop=0,
    optimize=True
)

import shutil
if os.path.exists(r"${ARTIFACTS_DIR}"):
    shutil.copyfile(out_gif_screenshots, out_gif_artifacts)

print("GIF created successfully at:", out_gif_screenshots)
`);

  execSync(`"${path.join(REPO_ROOT, 'venv', 'Scripts', 'python.exe')}" "${pyScript}"`, { stdio: 'inherit' });
  console.log('GIF generation finished!');
}

captureAnimationFrames().catch(err => {
  console.error('Error generating GIF frames:', err);
  process.exit(1);
});
