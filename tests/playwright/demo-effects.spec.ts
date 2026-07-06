import { expect, test } from '@playwright/test';

test('demo effects exposes the rebuilt showcase and switches scenes', async ({ page }) => {
  await page.goto('/demo-effects');

  await expect(page.getByRole('heading', { name: 'A page should feel like an invitation, not a catalog.' })).toBeVisible();
  await expect(page.getByText('Demo Effects / rebuilt').first()).toBeVisible();
  await expect(page.locator('text=4 scenes').first()).toBeVisible();
  await expect(page.getByTestId('effect-preview')).toBeVisible();

  const sceneOptions = page.locator('[data-testid^="mode-"]');
  await expect(sceneOptions).toHaveCount(4);

  await page.getByTestId('mode-spotlight-grid').click();
  await expect(page.getByRole('heading', { name: 'Spotlight Grid' }).first()).toBeVisible();
  await expect(page.getByText('The pointer turns the surface into a premium glass stage.').first()).toBeVisible();
  await expect(page.getByText('In-house trending demo').first()).toBeVisible();
});

test('love letter opens into the full message', async ({ page }) => {
  await page.goto('/demo-effects');

  await page.getByTestId('mode-love-letter').click();
  await page.getByTestId('effect-preview').getByRole('button', { name: 'Open the letter' }).click();
  await expect(page.getByText('No insider language').first()).toBeVisible();
  await expect(page.getByText('For you, not for insiders').first()).toBeVisible();
});

test('demo effects does not overflow the mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/demo-effects');
  await expect(page.getByTestId('effect-preview')).toBeVisible();

  const viewport = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));

  expect(viewport.scrollWidth).toBe(viewport.clientWidth);
});

