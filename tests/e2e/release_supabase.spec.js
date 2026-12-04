import { test, expect } from '@playwright/test';

test.describe('Release Task 2: Supabase Offline Fallback & Browser Auth', () => {
  test('Blocked Supabase network keeps game playable, shows offline badge, and queues score', async ({
    browser,
  }) => {
    const context = await browser.newContext();
    await context.route('**/*supabase.co/**', (route) => route.abort('failed'));
    const page = await context.newPage();

    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.menu-title', { timeout: 10000 });

    // Open Leaderboard -> must show Offline leaderboard badge and not hang
    await page
      .locator('button', { hasText: /Leaderboard|Liderlik/i })
      .first()
      .click();
    await expect(page.locator('.lb-status-badge')).toContainText(/Offline|Çevrimdışı/i, {
      timeout: 8000,
    });

    // Submitting a score while offline queues it cleanly
    const sub = await page.evaluate(async () => {
      const res = await window.__game.online.submitScore(null, {
        displayName: 'V5TestOffline',
        score: 321,
        distance: 20,
        feathers: 3,
        bestCombo: 1,
        characterId: 'pip',
        region: 'meadow',
        durationMs: 1200,
      });
      return { res, queued: window.__game.online.getOfflineQueueCount() };
    });
    expect(sub.res.status).toBe('offline_queued');
    expect(sub.queued).toBeGreaterThanOrEqual(1);

    // Close leaderboard and verify PLAY starts a run normally
    await page
      .locator('.modal-card button', { hasText: /Back|Geri|Close|Kapat/i })
      .first()
      .click();
    await page.locator('button', { hasText: /^PLAY$|^OYNA$/i }).click();
    await page.waitForSelector('.hud-score', { timeout: 5000 });
    expect(errors).toEqual([]);

    await context.close();
  });
});
