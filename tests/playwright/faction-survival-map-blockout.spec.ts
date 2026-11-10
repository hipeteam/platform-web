import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('Faction Survival map blockout', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('app-lang', 'en');
    });
  });

  test('shows a seeded development-only overview and applies a visual variant', async ({ page }) => {
    await page.goto('/__prototypes/faction-survival-map');

    await expect(page.getByRole('heading', { name: 'Faction Survival Warfare' })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('link', { name: 'Open HUD study' })).toHaveAttribute(
      'href',
      '/__prototypes/faction-survival-hud'
    );
    await expect(page.getByText(/static development overview/i)).toBeVisible();
    await expect(page.getByRole('img', { name: /static faction survival map blockout, seed 42/i })).toBeVisible();
    await expect(page.getByText(/not travel time/i)).toBeVisible();

    await page.getByRole('spinbutton', { name: 'Seed' }).fill('1234');
    await page.getByRole('button', { name: 'Apply seed' }).click();
    await expect(page.getByRole('img', { name: /seed 1234/i })).toBeVisible();

    await page.getByRole('combobox', { name: 'Variant' }).click();
    await page.getByRole('option', { name: 'Graveyard Fog' }).click();
    await expect(page.getByRole('img', { name: /graveyard fog/i })).toBeVisible();

    await page.getByRole('button', { name: 'Next seed' }).click();
    await expect(page.getByRole('img', { name: /seed 1235/i })).toBeVisible();

    const accessibility = await new AxeBuilder({ page }).include('main').analyze();
    expect(accessibility.violations).toEqual([]);
  });

  test('rejects invalid seed input and fits a 320px viewport without overflow', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/__prototypes/faction-survival-map');

    const seedField = page.getByRole('spinbutton', { name: 'Seed' });
    await seedField.fill('4294967296');
    await page.getByRole('button', { name: 'Apply seed' }).click();
    await expect(page.getByText(/enter a whole-number seed/i)).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasHorizontalOverflow).toBe(false);
    await expect(page.getByRole('button', { name: 'Next seed' })).toHaveCSS('min-height', '48px');
  });
});
