import { test, expect } from '@playwright/test';

test.describe('V4-A Owner-Reported Bug Regressions', () => {
  test('A1+A2+A3: Save Name spam never freezes, Leaderboard persists name, Open Mystery Egg works after Save Name', async ({
    page,
  }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });

    await page.goto('/?debug=1');
    await page.waitForSelector('.menu-title');

    // Inject rAF heartbeat watchdog
    await page.evaluate(() => {
      window.__maxGapMs = 0;
      let last = performance.now();
      const beat = (now) => {
        window.__maxGapMs = Math.max(window.__maxGapMs, now - last);
        last = now;
        requestAnimationFrame(beat);
      };
      requestAnimationFrame(beat);
    });

    // Start a run, grant score & 1 Mystery Egg, then trigger Game Over cleanly
    await page.click('.btn-play');
    await page.waitForTimeout(300);
    await page.evaluate(() => {
      const g = window.__game;
      g.score.displayScore = 4200;
      g.score.distance = 320;
      g.runMysteryEggs = 1;
      g.runCtrl.finishGameOver();
    });

    // Wait for Game Over summary, reset heartbeat right before spam so we measure Save Name spam itself
    await page.waitForSelector('.name-entry-box input');
    await page.fill('.name-entry-box input', 'OwnerTester');
    await page.evaluate(() => {
      window.__maxGapMs = 0;
    });

    // Spam Save Name 40 times rapidly
    const saveBtn = page.locator('.name-entry-box button');
    for (let i = 0; i < 40; i += 1) {
      await saveBtn.click({ force: true });
    }
    const maxGap = await page.evaluate(() => window.__maxGapMs);
    expect(maxGap).toBeLessThan(250);

    // Now click Open Mystery Egg AFTER Save Name was pressed (Bug A2)
    const eggBtn = page.locator('button:has-text("Mystery Egg")');
    await expect(eggBtn).toBeVisible();
    await eggBtn.click();
    await page.waitForTimeout(250);
    expect(errors).toEqual([]);

    // Reload and verify Leaderboard persisted "OwnerTester" (Bug A3)
    await page.reload();
    await page.waitForSelector('.menu-title');
    await page.click('button:has-text("Leaderboard")');
    await page.waitForSelector('.leaderboard-list');
    await expect(page.locator('.leaderboard-list')).toContainText('OwnerTester');
    expect(errors).toEqual([]);
  });

  test('A4: Settings has a visible top Back button that returns to Main Menu', async ({ page }) => {
    await page.goto('/?debug=1');
    await page.waitForSelector('.menu-title');
    await page.click('button:has-text("Settings")');
    await page.waitForSelector('.modal-card');
    const backBtn = page.locator('.screen-header button:has-text("Back")');
    await expect(backBtn).toBeVisible();
    await backBtn.click();
    await expect(page.locator('.menu-title')).toBeVisible();
  });

  test('A5: Character Select 3D chick is fully visible above the UI tray (zero overlap)', async ({
    page,
  }) => {
    await page.goto('/?debug=1');
    await page.waitForSelector('.menu-title');
    await page.click('button:has-text("Chicks")');
    await page.waitForSelector('.chick-tray');
    await page.waitForTimeout(350);

    const overlap = await page.evaluate(() => {
      const g = window.__game;
      const tray = document.querySelector('.chick-tray').getBoundingClientRect();
      // Project chick feet (y=0) and head (y=1.35) to screen Y pixels
      const projY = (worldY) => {
        const v = g.chick.group.position.clone();
        v.y += worldY;
        v.project(g.camera);
        return (1 - v.y) * 0.5 * window.innerHeight;
      };
      const feetY = projY(0);
      const headY = projY(1.35);
      return { feetY, headY, trayTop: tray.top };
    });

    expect(overlap.headY).toBeGreaterThan(20);
    expect(overlap.feetY).toBeLessThan(overlap.trayTop);
  });

  test('A6: Sled absorbing a hit plays sled_absorb SFX', async ({ page }) => {
    await page.goto('/?debug=1');
    await page.waitForSelector('.menu-title');
    await page.click('.btn-play');
    await page.waitForTimeout(200);
    const sfx = await page.evaluate(() => {
      const g = window.__game;
      g.powerups.activate('sled');
      g.runCtrl.applyStumble('test_bale');
      return g.audio.lastSfx;
    });
    expect(sfx).toBe('sled_absorb');
  });

  test('A7: Crossing 20,000 m changes region, signature weather, and far backdrop together', async ({
    page,
  }) => {
    await page.goto('/?debug=1');
    await page.waitForSelector('.menu-title');
    await page.click('.btn-play');
    await page.waitForTimeout(200);
    const res = await page.evaluate(() => {
      const g = window.__game;
      g.godMode = true;
      g.regionManager.jumpToDistance(19980, g.player.distance);
      const before = {
        region: g.regionManager.currentRegionId,
        weather: g.regionManager.weatherId,
        backdrop: g.world.backdrop?.currentRegionId || null,
      };
      // Advance 25m across 20,000m boundary
      g.player.distance += 30;
      const rState = g.regionManager.update(0.05, g.player.distance);
      g.world.applyRegionTheme(rState, 0);
      const after = {
        region: g.regionManager.currentRegionId,
        weather: g.regionManager.weatherId,
        backdrop: g.world.backdrop?.currentRegionId || null,
      };
      return { before, after };
    });
    expect(res.before.region).toBe('meadow');
    expect(res.after.region).toBe('autumn');
    expect(res.after.weather).not.toBe(res.before.weather);
    expect(res.after.backdrop).toBe('autumn');
  });
});
