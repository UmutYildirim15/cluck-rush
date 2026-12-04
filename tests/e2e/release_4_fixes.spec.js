import { test, expect } from '@playwright/test';

test.describe('Release Final Polish: Emotes, UI Scale, Region Switcher & Graphics Quality', () => {
  test('All 4 user-reported bugs are fixed and verified on a fresh browser context', async ({
    browser,
  }) => {
    const ctx = await browser.newContext({ deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.menu-title', { timeout: 10000 });

    // 1. Region button works immediately on a brand-new save (no 20 km run required)
    const regBtn = page.locator('.menu-top-bar button.hud-pill').first();
    await expect(regBtn).toContainText(/Meadow Farm|Çayır/i);
    await regBtn.click();
    await expect(page.locator('.menu-top-bar button.hud-pill').first()).toContainText(
      /Autumn Harvest|Sonbahar/i
    );
    await page.locator('.menu-top-bar button.hud-pill').first().click();
    await expect(page.locator('.menu-top-bar button.hud-pill').first()).toContainText(
      /Winter Homestead|Kış/i
    );

    // 2. Emotes tab in Chicks opens cleanly and plays 3D emote
    await page.locator('.menu-nav button', { hasText: /Chicks|Civcivler/i }).click();
    await page.waitForSelector('.chick-tray', { timeout: 5000 });
    await page.locator('.tab-row button', { hasText: 'Emotes' }).click();
    const emotePills = page.locator('.chick-pills .chick-pill');
    const emoteCount = await emotePills.count();
    expect(emoteCount).toBeGreaterThanOrEqual(4);
    await emotePills.nth(1).click();
    await expect(emotePills.nth(1)).toHaveClass(/active/);
    const activeEmote = await page.evaluate(() => window.__game.chick._activeEmote?.id || null);
    expect(activeEmote).not.toBeNull();
    await page.locator('.drawer-header button', { hasText: /Back|Geri/i }).click();
    await page.waitForSelector('.menu-nav', { timeout: 5000 });

    // 3. UI Scale slider in Settings actually scales the UI
    await page.locator('.menu-nav button', { hasText: /Settings|Ayarlar/i }).click();
    await page.waitForSelector('.modal-card', { timeout: 5000 });

    const scaleSlider = page.locator('.modal-card input[type="range"]').last();
    await scaleSlider.fill('85');
    await scaleSlider.dispatchEvent('input');
    const smallMetrics = await page.evaluate(() => {
      const card = document.querySelector('.modal-card');
      return {
        cssVar: getComputedStyle(document.documentElement).getPropertyValue('--ui-scale').trim(),
        zoom: getComputedStyle(card).zoom,
      };
    });

    await scaleSlider.fill('120');
    await scaleSlider.dispatchEvent('input');
    const largeMetrics = await page.evaluate(() => {
      const card = document.querySelector('.modal-card');
      return {
        cssVar: getComputedStyle(document.documentElement).getPropertyValue('--ui-scale').trim(),
        zoom: getComputedStyle(card).zoom,
      };
    });
    expect(Number(smallMetrics.cssVar)).toBeCloseTo(0.85, 2);
    expect(Number(largeMetrics.cssVar)).toBeCloseTo(1.2, 2);
    expect(Number(largeMetrics.zoom)).toBeGreaterThan(Number(smallMetrics.zoom));

    // 4. Graphics Quality (Low vs Ultra) actually toggles autoQuality, shadows, PostFX, and pixelRatio
    const qualitySelect = page.locator('.modal-card select').nth(1);
    await qualitySelect.selectOption('low');
    const lowState = await page.evaluate(() => {
      const g = window.__game;
      return {
        autoEnabled: g.autoQuality.enabled,
        shadows: g.renderer.shadowMap.enabled,
        postFX: g.postFX.enabled,
        pr: g.renderer.getPixelRatio(),
        canvasW: g.canvas.width,
      };
    });
    expect(lowState.autoEnabled).toBe(false);
    expect(lowState.shadows).toBe(false);
    expect(lowState.postFX).toBe(false);
    expect(lowState.pr).toBeLessThanOrEqual(0.75);

    await qualitySelect.selectOption('ultra');
    const ultraState = await page.evaluate(() => {
      const g = window.__game;
      return {
        autoEnabled: g.autoQuality.enabled,
        shadows: g.renderer.shadowMap.enabled,
        postFX: g.postFX.enabled,
        bloomStrength: g.postFX.bloomPass.strength,
        pr: g.renderer.getPixelRatio(),
        canvasW: g.canvas.width,
      };
    });
    expect(ultraState.autoEnabled).toBe(false);
    expect(ultraState.shadows).toBe(true);
    expect(ultraState.postFX).toBe(true);
    expect(ultraState.bloomStrength).toBeCloseTo(0.42, 2);
    expect(ultraState.pr).toBeGreaterThan(lowState.pr);
    expect(ultraState.canvasW).toBeGreaterThan(lowState.canvasW);

    expect(errors).toEqual([]);
    await ctx.close();
  });
});
