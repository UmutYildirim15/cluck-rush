import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve('docs/evidence/release');
fs.mkdirSync(OUT_DIR, { recursive: true });

test.describe('Release Task 3: Mobile Viewports, WebGL Recovery & Performance Soak', () => {
  test('Portrait (390x844) & Landscape (844x390) touch UX, tap targets >= 44px, visibility auto-pause', async ({
    browser,
  }) => {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.menu-title', { timeout: 10000 });
    await page.screenshot({ path: path.join(OUT_DIR, 'mobile_portrait_menu.png') });

    const portraitMetrics = await page.evaluate(() => {
      const canvasStyle = getComputedStyle(document.getElementById('game-canvas'));
      const htmlStyle = getComputedStyle(document.documentElement);
      const btns = [...document.querySelectorAll('.menu-screen button')];
      const minHeight = Math.min(...btns.map((b) => b.getBoundingClientRect().height));
      return {
        overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
        touchAction: canvasStyle.touchAction,
        overscroll: htmlStyle.overscrollBehavior,
        minBtnHeight: Math.round(minHeight),
        btnCount: btns.length,
      };
    });
    expect(portraitMetrics.overflowX).toBe(false);
    expect(portraitMetrics.touchAction).toBe('none');
    expect(portraitMetrics.minBtnHeight).toBeGreaterThanOrEqual(44);

    // Tap PLAY (also exercises first-gesture audio unlock)
    await page.locator('.btn-play').tap();
    await page.waitForSelector('.hud-score', { timeout: 5000 });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(OUT_DIR, 'mobile_portrait_run.png') });

    const scrollY = await page.evaluate(() => window.scrollY);
    expect(scrollY).toBe(0);

    // Simulate backgrounding tab (visibilitychange -> hidden) -> must auto-pause
    const pausedAfterHidden = await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      document.dispatchEvent(new Event('visibilitychange'));
      return window.__game.state.current;
    });
    expect(pausedAfterHidden).toBe('PAUSED');

    // Landscape check (844x390)
    await page.setViewportSize({ width: 844, height: 390 });
    await page.evaluate(() => window.__game.enterMenu());
    await page.waitForSelector('.menu-title', { timeout: 5000 });
    await page.screenshot({ path: path.join(OUT_DIR, 'mobile_landscape_menu.png') });

    const landscapeOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(landscapeOverflow).toBe(false);
    expect(errors).toEqual([]);
    await ctx.close();
  });

  test('WebGL context lost shows friendly recovery overlay and restores cleanly', async ({
    page,
  }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.btn-play', { timeout: 10000 });
    await page.locator('.btn-play').click();
    await page.waitForSelector('.hud-score', { timeout: 5000 });

    // Dispatch synthetic webglcontextlost
    await page.evaluate(() => {
      const c = document.getElementById('game-canvas');
      c.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
    });
    await expect(page.locator('.webgl-recovery-overlay')).toBeVisible({ timeout: 3000 });
    const stateWhileLost = await page.evaluate(() => window.__game.state.current);
    expect(stateWhileLost).toBe('PAUSED');

    // Dispatch synthetic webglcontextrestored
    await page.evaluate(() => {
      const c = document.getElementById('game-canvas');
      c.dispatchEvent(new Event('webglcontextrestored'));
    });
    await expect(page.locator('.webgl-recovery-overlay')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('Automated 20s soak run reports FPS, draw calls, geometries/textures, and heap stability', async ({
    page,
  }) => {
    test.setTimeout(60000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto('/?debug=1&bot=1', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.btn-play', { timeout: 10000 });
    await page.evaluate(() => {
      window.__game.godMode = true;
      window.__game.bot.enabled = true;
    });
    await page.locator('.btn-play').click();
    await page.waitForSelector('.hud-score', { timeout: 5000 });

    const sample = () =>
      page.evaluate(() => {
        const g = window.__game;
        const info = g.renderer.info;
        const mem = performance.memory
          ? Math.round(performance.memory.usedJSHeapSize / (1024 * 1024))
          : null;
        return {
          fps: g.loop.fps,
          distance: Math.round(g.player.distance),
          speed: Number(g.player.speed.toFixed(1)),
          calls: info.render.calls,
          geometries: info.memory.geometries,
          textures: info.memory.textures,
          heapMB: mem,
        };
      });

    await page.waitForTimeout(2000);
    const s1 = await sample();
    await page.waitForTimeout(9000);
    const s2 = await sample();
    await page.waitForTimeout(9000);
    const s3 = await sample();

    const report = { durationSec: 20, samples: [s1, s2, s3] };
    fs.writeFileSync(path.join(OUT_DIR, 'soak_report.json'), JSON.stringify(report, null, 2));
    console.log('SOAK REPORT:', JSON.stringify(report));

    expect(errors).toEqual([]);
    expect(s3.distance).toBeGreaterThan(s1.distance + 150);
    // Geometries and textures must not leak monotonically across the soak
    expect(s3.geometries - s1.geometries).toBeLessThan(80);
    expect(s3.textures - s1.textures).toBeLessThan(20);
  });
});
