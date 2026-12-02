import { test, expect } from '@playwright/test';

test.describe('Hero Stability & Zero Layout Shift (TASK F2.3 Section 4)', () => {
  test('measures left column bounding box every 200ms over one loop: delta is 0', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const leftCol = page.locator('#hero-left-col');
    await expect(leftCol).toBeVisible();

    const initialBox = await leftCol.boundingBox();
    expect(initialBox).not.toBeNull();

    console.log(
      `[HERO-STABILITY] Initial left column box: x=${initialBox!.x}, y=${initialBox!.y}, w=${initialBox!.width}, h=${initialBox!.height}`,
    );

    let maxDeltaX = 0;
    let maxDeltaY = 0;
    let maxDeltaW = 0;
    let maxDeltaH = 0;

    // Sample every 200ms for 6000ms (30 samples covering typing, approval animation, reset)
    const samples = 30;
    for (let i = 0; i < samples; i++) {
      await page.waitForTimeout(200);
      const currentBox = await leftCol.boundingBox();
      expect(currentBox).not.toBeNull();

      const deltaX = Math.abs(currentBox!.x - initialBox!.x);
      const deltaY = Math.abs(currentBox!.y - initialBox!.y);
      const deltaW = Math.abs(currentBox!.width - initialBox!.width);
      const deltaH = Math.abs(currentBox!.height - initialBox!.height);

      if (deltaX > maxDeltaX) maxDeltaX = deltaX;
      if (deltaY > maxDeltaY) maxDeltaY = deltaY;
      if (deltaW > maxDeltaW) maxDeltaW = deltaW;
      if (deltaH > maxDeltaH) maxDeltaH = deltaH;
    }

    console.log(
      `[HERO-STABILITY] Max recorded deltas: deltaX=${maxDeltaX}, deltaY=${maxDeltaY}, deltaW=${maxDeltaW}, deltaH=${maxDeltaH}`,
    );

    expect(maxDeltaX).toBe(0);
    expect(maxDeltaY).toBe(0);
    expect(maxDeltaW).toBe(0);
    expect(maxDeltaH).toBe(0);
  });
});
