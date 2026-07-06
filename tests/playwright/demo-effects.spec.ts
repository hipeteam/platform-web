import { expect, test } from '@playwright/test';

test('demo effects exposes trending sources and switches previews', async ({ page }) => {
  await page.goto('/demo-effects');

  await expect(page.getByRole('heading', { name: 'Demo Effects' })).toBeVisible();
  await expect(page.getByText('12 effects')).toBeVisible();
  await expect(page.getByTestId('effect-preview')).toBeVisible();

  const effectOptions = page.locator('[data-testid^="effect-option-"]');
  await expect(effectOptions).toHaveCount(12);

  await page.getByTestId('effect-option-meteors').click();
  await expect(page.getByRole('heading', { name: 'Meteor Shower' })).toBeVisible();
  await expect(page.getByText('A star field with lightweight, staggered meteor trails.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Inspired by Aceternity UI' })).toHaveAttribute(
    'href',
    'https://ui.aceternity.com/components/meteors',
  );
});

test('love.exe reveals the full developer confession', async ({ page }) => {
  await page.goto('/demo-effects');

  await page.getByRole('button', { name: 'Run love.exe' }).click();
  await expect(page.getByText('[✓] Perfect match found: YOU')).toBeVisible();
  await expect(page.getByText('Today. Tomorrow. Every deploy.')).toBeVisible();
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
