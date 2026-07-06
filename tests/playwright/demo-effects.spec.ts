import { expect, test } from '@playwright/test';

test('demo effects exposes trending sources and switches previews', async ({ page }) => {
  await page.goto('/demo-effects');

  await expect(page.getByRole('heading', { name: 'Demo Effects' })).toBeVisible();
  await expect(page.locator('text=4 scenes').first()).toBeVisible();
  await expect(page.getByTestId('effect-preview')).toBeVisible();

  const effectOptions = page.locator('[data-testid^="effect-option-"]');
  await expect(effectOptions).toHaveCount(4);

  await page.getByTestId('effect-option-spotlight-grid').click();
  await expect(page.getByRole('heading', { name: 'Spotlight Grid' }).first()).toBeVisible();
  await expect(page.getByText('A glass grid that blooms under the pointer like a modern product hero.').first()).toBeVisible();
  await expect(page.getByText('In-house trending demo').first()).toBeVisible();
});

test('love letter reveals the full message', async ({ page }) => {
  await page.goto('/demo-effects');

  await page.getByTestId('effect-option-love-letter').click();
  await page.getByTestId('effect-preview').getByRole('button', { name: 'Open letter' }).click();
  await expect(page.getByText('Why this page exists').first()).toBeVisible();
  await expect(page.getByText('The final line').first()).toBeVisible();
  await expect(page.getByText('For you, not for insiders.').first()).toBeVisible();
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
