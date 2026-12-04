import { test, expect } from '@playwright/test';

test.describe('V5-A Fixes & Regressions', () => {
  test('A5: Cracking Mystery Egg after spamming Save Name returns cleanly to playable UI (never freezes)', async ({
    page,
  }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });

    await page.goto('/?debug=1');
    await page.waitForSelector('.menu-title');
    await page.click('.btn-play');
    await page.waitForTimeout(250);

    // Finish run with score + 1 Mystery Egg
    await page.evaluate(() => {
      const g = window.__game;
      g.score.displayScore = 3600;
      g.score.distance = 280;
      g.runMysteryEggs = 1;
      g.runCtrl.finishGameOver();
    });

    // Spam Save Name 15 times
    await page.waitForSelector('.name-entry-box input');
    await page.fill('.name-entry-box input', 'EggCracker');
    const saveBtn = page.locator('.name-entry-box button');
    for (let i = 0; i < 15; i += 1) {
      await saveBtn.click({ force: true });
    }

    // Open Mystery Egg, skip crack animation, click OK
    await page.locator('button:has-text("Mystery Egg")').click();
    await page.waitForSelector('.egg-stage');
    await page.locator('.egg-skip-btn').click();
    await page.waitForSelector('.egg-reveal-box button');
    await page.locator('.egg-reveal-box button:has-text("OK")').click();

    // CRITICAL A5 CHECK: Must NOT be stuck on a blank frozen screen!
    // Either Game Over (Play Again / Home) or Main Menu (PLAY) must be visible and clickable!
    const returnControl = page.locator('button:has-text("Play Again"), .btn-play').first();
    await expect(returnControl).toBeVisible({ timeout: 3000 });
    await returnControl.click();
    await page.waitForTimeout(250);
    const isRunning = await page.evaluate(() => window.__game.state.current === 'RUNNING');
    expect(isRunning).toBe(true);
    expect(errors).toEqual([]);
  });

  test('A2+A3: Settings has no Silly Mode toggle and has collapsed Backup section with clear labels', async ({
    page,
  }) => {
    await page.goto('/?debug=1');
    await page.waitForSelector('.menu-title');
    await page.click('button:has-text("Settings")');
    await page.waitForSelector('.modal-card');

    // A2: Silly Mode toggle must be completely removed
    await expect(page.locator('text=Silly Mode')).toHaveCount(0);

    // A3: Backup section collapsed by default, opens to show Download & Restore backup file
    const backupToggle = page.locator('summary:has-text("Backup")');
    await expect(backupToggle).toBeVisible();
    await backupToggle.click();
    await expect(page.locator('button:has-text("Download backup file")')).toBeVisible();
    await expect(page.locator('button:has-text("Restore from backup file")')).toBeVisible();
  });
});
