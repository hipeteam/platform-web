import { expect, test } from '@playwright/test';

const TUTORIAL_STORAGE_KEY = 'bonkimals:tutorial_completed_v1';

test.describe('Bonkimals UI/UX Audit Regression Suite', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript((key) => {
      try {
        window.localStorage.setItem(key, '1');
      } catch {
        // ignore
      }
    }, TUTORIAL_STORAGE_KEY);
  });

  test('BOT_PARTY and BOT-PARTY open Room Lobby instead of empty 0s match arena', async ({ page }) => {
    for (const code of ['BOT_PARTY', 'BOT-PARTY']) {
      await page.goto(`/bonkimals/rooms/${code}`, { waitUntil: 'domcontentloaded' });
      const startBtn = page.getByTestId('bonkimals-start-match-btn');
      await expect(startBtn).toBeVisible({ timeout: 15_000 });
      await expect(page.getByTestId('bonkimals-pause-btn')).toHaveCount(0);
    }
  });

  test('Starting a match transitions from Lobby to live ticking HUD and Pause/Remap work cleanly', async ({ page }) => {
    await page.goto('/bonkimals/rooms/BOT-PARTY', { waitUntil: 'domcontentloaded' });
    const startBtn = page.getByTestId('bonkimals-start-match-btn');
    await expect(startBtn).toBeVisible({ timeout: 15_000 });
    await startBtn.click();

    await expect(page.getByTestId('bonkimals-pause-btn')).toBeVisible({ timeout: 15_000 });
    await page.getByTestId('bonkimals-pause-btn').click();
    await expect(page.getByTestId('bonkimals-pause-modal')).toBeVisible();

    await page.getByTestId('bonkimals-pause-remap-btn').click();
    await expect(page.getByTestId('bonkimals-keymap-modal')).toBeVisible();

    const jumpRemapBtn = page.getByTestId('remap-action-jump');
    await jumpRemapBtn.click();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('bonkimals-keymap-modal')).toBeVisible();

    await jumpRemapBtn.click();
    await page.keyboard.press('k');
    await expect(page.getByTestId('bonkimals-keymap-modal')).toContainText('K');
  });

  test('320px mobile viewport has zero horizontal overflow on Lobby and Room', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    for (const path of ['/bonkimals', '/bonkimals/rooms/BOT-PARTY']) {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(600);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(1);
    }
  });
});
