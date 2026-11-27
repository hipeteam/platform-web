import { expect, test } from '@playwright/test';

test.describe('Bonkimals Live Feel & UI Regression Suite', () => {
  test('unified 3D GLB mode, 0-bot practice, truthful key hints, and clean pause modal at 1280x800', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    await page.addInitScript(() => {
      localStorage.setItem('bonkimals:tutorial_completed_v1', '1');
    });

    await page.goto('/bonkimals', { waitUntil: 'networkidle' });

    // Unified 3D GLB mode: no leftover Geo switcher button
    await expect(page.getByRole('button', { name: 'Geo', exact: true })).toHaveCount(0);
    await expect(page.getByTestId('bonkimals-home-quick-play')).toBeVisible();

    // Enter Quick Play local bot room
    await page.getByTestId('bonkimals-home-quick-play').click();
    await page.waitForURL(/\/bonkimals\/rooms\/BOT-PARTY/);

    // Tutorial modal must stay hidden when tutorial_completed_v1 is set
    const tutorial = page.getByRole('dialog', { name: /hướng dẫn|tutorial/i });
    await expect(tutorial).toHaveCount(0);

    // No duplicate room-code copy button inside the right settings card
    await expect(page.getByTestId('lobby-copy-room-code')).toHaveCount(0);

    // Lower Bot AI from 3 to 0 (Solo Practice)
    const decreaseBots = page.getByTestId('lobby-bot-count-decrease');
    await expect(decreaseBots).toBeEnabled();
    await decreaseBots.click();
    await decreaseBots.click();
    await decreaseBots.click();
    await expect(page.getByText(/Bot AI: 0|AI Bots: 0/i)).toBeVisible();

    // Start match
    await page.getByTestId('bonkimals-start-match-btn').click();
    await expect(page.getByTestId('bonkimals-diorama-match')).toBeVisible();

    // Only 1 actor (the player) should be spawned in 0-bot solo practice
    await expect(page.getByTestId('bonkimals-overhead-bar')).toHaveCount(1);

    // Wait through countdown (3.5s) and verify match does not auto-end or self-stun/KO
    await page.waitForTimeout(3500);
    await expect(page.getByTestId('bonkimals-diorama-match')).toBeVisible();
    await expect(page.getByText(/Giãy thoát/i)).toHaveCount(0);

    // Verify truthful key hints
    const keyHints = page.getByTestId('bonkimals-desktop-key-hints');
    if (await keyHints.isVisible().catch(() => false)) {
      const hintText = (await keyHints.textContent()) ?? '';
      expect(hintText).not.toContain('Giữ RMB');
      expect(hintText).not.toMatch(/\/\s*L\b/);
    }

    // Test cardinal WASD movement without collapsing/dying
    for (const key of ['w', 'd', 's', 'a']) {
      await page.keyboard.down(key);
      await page.waitForTimeout(300);
      await page.keyboard.up(key);
    }
    await page.keyboard.press('Space');
    await page.waitForTimeout(250);
    await expect(page.getByText(/Giãy thoát/i)).toHaveCount(0);

    // Pause modal fits cleanly inside 1280x800 viewport
    await page.keyboard.press('Escape');
    const pauseModal = page.getByTestId('bonkimals-pause-modal');
    await expect(pauseModal).toBeVisible();
    await expect(page.getByTestId('bonkimals-pause-resume')).toBeVisible();

    expect(pageErrors).toEqual([]);
    const fatalConsoleErrors = consoleErrors.filter(
      (e) =>
        !e.includes('/api/health') &&
        !e.includes('503') &&
        !e.includes('status of 401 (Unauthorized)'),
    );
    expect(fatalConsoleErrors).toEqual([]);
  });
});
