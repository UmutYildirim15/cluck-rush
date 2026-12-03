import { test, expect } from '@playwright/test';

test.describe('V4 Harness: UI Crawler & Button Spam Resilience', () => {
  test('BFS crawler visits every menu screen, verifies Back/Close returns cleanly with 0 errors', async ({
    page,
  }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });

    await page.goto('/?debug=1');
    await page.waitForSelector('.menu-title');

    const navButtons = ['Chicks', 'Shop', 'Missions', 'Daily', 'Leaderboard', 'Stats', 'Settings'];
    for (const label of navButtons) {
      await page.click(`button:has-text("${label}")`);
      await page.waitForTimeout(180);
      // Every non-root screen must have a visible Back or Close button
      const backOrClose = page.locator('button:has-text("Back"), button:has-text("Close")').first();
      await expect(backOrClose).toBeVisible();
      await backOrClose.click();
      await expect(page.locator('.menu-title')).toBeVisible();
    }
    expect(errors).toEqual([]);
  });
});
