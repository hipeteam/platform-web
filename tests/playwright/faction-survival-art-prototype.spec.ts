import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('Faction Survival art prototype', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('app-lang', 'en');
    });
  });

  test('renders a development-only visual preview with working controls and credits', async ({ page }) => {
    await page.goto('/__prototypes/faction-survival-art');

    await expect(page.getByRole('heading', { name: 'Faction Survival Warfare' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Open map blockout' })).toHaveAttribute(
      'href',
      '/__prototypes/faction-survival-map'
    );
    await expect(page.getByRole('link', { name: 'Open HUD study' })).toHaveAttribute(
      'href',
      '/__prototypes/faction-survival-hud'
    );
    await expect(page.getByText(/16-bit visual showcase/i)).toBeVisible();
    await expect(page.getByRole('img', { name: /art study with human baseline.*mock HUD/i })).toBeVisible();
    await expect(page.getByText(/Castle gates & banners/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Run/i })).toBeEnabled();

    const runButton = page.getByRole('button', { name: /Run/i });
    await runButton.focus();
    await expect(runButton).toBeFocused();
    await page.keyboard.press('Space');
    await expect(runButton).toHaveAttribute('aria-pressed', 'true');

    // Test class switcher
    const rangerButton = page.getByRole('button', { name: /Ranger/i });
    await expect(rangerButton).toBeVisible();
    await rangerButton.click();

    for (const effect of ['Sword slash', 'Poison cloud', 'Healing ring', 'Explosion']) {
      const effectButton = page.getByRole('button', { name: effect });
      await effectButton.click();
      await expect(effectButton).toHaveAttribute('aria-pressed', 'true');
    }

    await expect(page.getByRole('link', { name: /Parallax Backgrounds — Dead Forest/i })).toHaveAttribute(
      'href',
      'https://opengameart.org/content/parallax-backgrounds'
    );
    await expect(page.getByText(/CC-BY 4.0/).first()).toBeVisible();

    const accessibility = await new AxeBuilder({ page }).include('main').analyze();
    expect(accessibility.violations).toEqual([]);
  });

  test('fits a 320px viewport without horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/__prototypes/faction-survival-art');

    await expect(page.getByRole('heading', { name: 'Faction Survival Warfare' })).toBeVisible();
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasHorizontalOverflow).toBe(false);
  });
});
