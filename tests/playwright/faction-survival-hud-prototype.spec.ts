import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('Faction Survival HUD study', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('app-lang', 'en');
    });
  });

  test('shows unavailable-state HUD placeholders without enabling gameplay actions', async ({ page }) => {
    await page.goto('/__prototypes/faction-survival-hud');

    await expect(page.getByRole('heading', { name: 'Faction Survival Warfare' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Static HUD preview' })).toBeVisible();
    await expect(page.getByText(/visual placeholder only/i)).toBeVisible();
    await expect(page.getByText('Not connected')).toBeVisible();
    await expect(page.getByRole('img', { name: 'HP: unavailable' })).toBeVisible();
    await expect(page.getByRole('img', { name: 'Infection: unavailable' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Attack' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Cure' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Repair' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Flag action' })).toBeDisabled();
    await expect(page.getByRole('img', { name: /Pixel effect cue study/ }).locator('canvas')).toBeVisible();
    await expect(page.getByText('Cue preview ready; these are not match events.')).toBeVisible();

    const vfxCanvas = page.getByRole('img', { name: /Pixel effect cue study/ }).locator('canvas');
    for (const effect of ['Sword slash', 'Poison cloud', 'Healing ring', 'Explosion']) {
      const previewButton = page.getByRole('button', { name: `Preview ${effect}` });
      await expect(previewButton).toBeEnabled();
      await previewButton.click();
      await expect(previewButton).toHaveAttribute('aria-pressed', 'true');
      if (effect === 'Sword slash') {
        await expect.poll(
          () => vfxCanvas.evaluate((canvas) => {
            const data = canvas.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height).data;
            if (!data) return 0;
            const colors = new Set<number>();
            for (let index = 0; index < data.length; index += 4) {
              colors.add((data[index] << 24) | (data[index + 1] << 16) | (data[index + 2] << 8) | data[index + 3]);
            }
            return colors.size;
          }),
          { timeout: 3_000 },
        ).toBeGreaterThan(50);
      }
    }

    await expect(page.getByRole('button', { name: 'Attack' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Cure' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Repair' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Flag action' })).toBeDisabled();

    const accessibility = await new AxeBuilder({ page }).include('main').analyze();
    expect(accessibility.violations).toEqual([]);
  });

  test('fits a 320px viewport and keeps action targets large enough', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/__prototypes/faction-survival-hud');

    await expect(page.getByRole('heading', { name: 'Faction Survival Warfare' })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('button', { name: 'Attack' })).toHaveCSS('min-height', '48px');

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasHorizontalOverflow).toBe(false);
  });
});
