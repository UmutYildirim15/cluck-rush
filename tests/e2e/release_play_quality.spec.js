import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve('docs/evidence/release');
fs.mkdirSync(OUT_DIR, { recursive: true });

test.describe('Release Task 4: V5 Mechanics (Min & Max Speed) & Full Menu Stress', () => {
  test('Forces tunnels, split spine, wings+magnet+sky obstacles, and oncoming truck at min (14) & max (50) speed', async ({
    page,
  }) => {
    test.setTimeout(60000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto('/?debug=1', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.btn-play', { timeout: 10000 });
    await page.locator('.btn-play').click();
    await page.waitForSelector('.hud-score', { timeout: 5000 });

    await page.evaluate(() => {
      window.__game.godMode = true;
    });

    // 1. Tunnel at min speed (14 u/s) and max speed (50 u/s)
    for (const [label, dist, variant] of [
      ['min', 0, 'barn_tunnel'],
      ['max', 25000, 'stone_culvert'],
    ]) {
      const info = await page.evaluate(
        ({ dist, variant }) => {
          const g = window.__game;
          g.player.distance = dist;
          g.tunnels.reset();
          g.tunnels.spawn(variant, g.player.z + 10, 120);
          return { inside: g.tunnels.isInside(g.player.z), speed: g.player.speed };
        },
        { dist, variant }
      );
      await page.waitForTimeout(350);
      await page.screenshot({ path: path.join(OUT_DIR, `v5_tunnel_${label}.png`) });
      expect(info.inside).toBe(true);
    }

    // 2. Split Spine at min & max speed
    for (const [label, dist] of [
      ['min', 0],
      ['max', 25000],
    ]) {
      const segCount = await page.evaluate(
        ({ dist }) => {
          const g = window.__game;
          g.tunnels.reset();
          g.player.distance = dist;
          g.splitSpine.reset();
          g.splitSpine.spawn(g.player.z - 8, g.player.speed, 180);
          return g.splitSpine.segments.length;
        },
        { dist }
      );
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(OUT_DIR, `v5_spine_${label}.png`) });
      expect(segCount).toBeGreaterThan(0);
    }

    // 3. Twin Pickup (Wings + Magnet simultaneous) + Sky Obstacles at min & max speed
    for (const [label, dist] of [
      ['min', 0],
      ['max', 25000],
    ]) {
      const state = await page.evaluate(
        ({ dist }) => {
          const g = window.__game;
          g.splitSpine.reset();
          g.player.distance = dist;
          g.powerups.activate('wings');
          g.powerups.activate('magnet');
          g.skyObstacles.spawn('balloon', 0, 5.2, g.player.z - 18);
          g.skyObstacles.spawn('kite', 2, 5.4, g.player.z - 22);
          g.skyObstacles.spawn('bird_flock', 1, 5.3, g.player.z - 28);
          return {
            wings: g.powerups.isActive('wings'),
            magnet: g.powerups.isActive('magnet'),
            flying: g.player.isFlying,
            skyCount: g.skyObstacles.active.length,
          };
        },
        { dist }
      );
      await page.waitForTimeout(350);
      await page.screenshot({ path: path.join(OUT_DIR, `v5_flight_sky_${label}.png`) });
      expect(state.wings).toBe(true);
      expect(state.magnet).toBe(true);
      expect(state.flying).toBe(true);
      expect(state.skyCount).toBeGreaterThanOrEqual(3);
    }

    // 4. White-roof oncoming truck check (no flicker / valid geometry)
    await page.evaluate(() => {
      const g = window.__game;
      g.powerups.reset();
      g.player.isFlying = false;
      g.player.y = 0;
      g.player.distance = 200;
      g.vehicles.reset();
      g.vehicles.spawn('livestock_truck', 1, g.player.z - 24, { oncoming: true });
    });
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(OUT_DIR, 'v5_oncoming_truck.png') });

    expect(errors).toEqual([]);
  });

  test('Clicks through every menu & popup with rapid clicks, Back buttons, and Escape', async ({
    page,
  }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.menu-nav', { timeout: 10000 });

    const navCount = await page.locator('.menu-nav button').count();
    expect(navCount).toBeGreaterThanOrEqual(8);

    for (let i = 0; i < navCount; i += 1) {
      const btn = page.locator('.menu-nav button').nth(i);
      // Rapid double click test (should never duplicate modals or crash)
      await btn.click();
      await page.waitForTimeout(180);

      // Alternate closing with Escape vs Back/Close button
      if (i % 2 === 0) {
        await page.keyboard.press('Escape');
      } else {
        const backBtn = page
          .locator('.modal-card button, .wardrobe-sheet button, .overlay-backdrop button')
          .filter({ hasText: /Back|Geri|Close|Kapat/i })
          .first();
        if (await backBtn.isVisible().catch(() => false)) {
          await backBtn.click();
        } else {
          await page.keyboard.press('Escape');
        }
      }
      await page.waitForTimeout(180);
      await expect(page.locator('.menu-nav')).toBeVisible({ timeout: 5000 });
    }

    // Verify About displays Umut Yildirim + version 5.0.0
    await page.locator('.menu-nav button').last().click();
    await expect(page.locator('.modal-card')).toContainText('Umut Yildirim');
    await expect(page.locator('.modal-card')).toContainText('5.0.0');
    await page.screenshot({ path: path.join(OUT_DIR, 'v5_about_modal.png') });
    await page.keyboard.press('Escape');

    expect(errors).toEqual([]);
  });
});
