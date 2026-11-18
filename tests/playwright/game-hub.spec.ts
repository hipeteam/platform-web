import { expect, test } from '@playwright/test';

test.describe('Game Hub', () => {
  test('shows Anima Arena, Bonkimals, and Birdie Bash in the catalog', async ({ page }) => {
    await page.goto('/games');

    await expect(
      page.getByRole('heading', { name: /game hub|trung tâm trò chơi/i })
    ).toBeVisible();

    await expect(page.getByRole('heading', { name: 'Anima Arena' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Bonkimals' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Birdie Bash' })).toBeVisible();
    await expect(page.getByRole('heading', { name: /faction survival/i })).toHaveCount(0);

    const animaCard = page.locator('article').filter({ has: page.getByRole('heading', { name: 'Anima Arena' }) });
    await expect(animaCard.getByRole('link', { name: /play now|chơi ngay/i })).toHaveAttribute(
      'href',
      '/anima-arena'
    );

    const bonkimalsCard = page.locator('article').filter({ has: page.getByRole('heading', { name: 'Bonkimals' }) });
    await expect(bonkimalsCard.getByRole('link', { name: /play now|chơi ngay/i })).toHaveAttribute(
      'href',
      '/bonkimals'
    );

    const birdieCard = page.locator('article').filter({ has: page.getByRole('heading', { name: 'Birdie Bash' }) });
    const birdieLink = birdieCard.getByRole('link', { name: /birdiebash\.pro\.vn|open in new tab/i });
    await expect(birdieLink).toHaveAttribute('href', 'https://birdiebash.pro.vn/');
    await expect(birdieLink).toHaveAttribute('target', '_blank');

    await expect(page.locator('main canvas')).toHaveCount(0);
  });

  test('launches Anima Arena from the catalog', async ({ page }) => {
    await page.goto('/games');
    const animaCard = page.locator('article').filter({ has: page.getByRole('heading', { name: 'Anima Arena' }) });
    await animaCard.getByRole('link', { name: /play now|chơi ngay/i }).click();

    await expect(page).toHaveURL(/\/anima-arena$/);
    await expect(page.locator('canvas').first()).toBeVisible();
  });

  test('launches Bonkimals lobby from the catalog', async ({ page }) => {
    await page.goto('/games');
    const bonkimalsCard = page.locator('article').filter({ has: page.getByRole('heading', { name: 'Bonkimals' }) });
    await bonkimalsCard.getByRole('link', { name: /play now|chơi ngay/i }).click();

    await expect(page).toHaveURL(/\/bonkimals$/);
    await expect(page.getByRole('heading', { name: 'Bonkimals' })).toBeVisible();
  });

  test('fits a 320px viewport without page-level horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/games');

    await expect(
      page.getByRole('heading', { name: /game hub|trung tâm trò chơi/i })
    ).toBeVisible();
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasHorizontalOverflow).toBe(false);
  });

  test('switches to Birdie Bash launch pad route pointing to birdiebash.pro.vn', async ({ page }) => {
    await page.goto('/games/birdie-bash');
    await expect(page.getByRole('heading', { name: 'Birdie Bash' })).toBeVisible();
    await expect(page.getByRole('link', { name: /mở chơi birdie bash|open birdie bash/i })).toHaveAttribute(
      'href',
      'https://birdiebash.pro.vn/'
    );
  });

  test('hides admin-only AgentFlow from public sidebar and allows public Bonkimals lobby when anonymous', async ({ page }) => {
    await page.route('**/api/auth/refresh', async (route) => {
      await route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ detail: 'Unauthorized' }) });
    });

    await page.goto('/games');
    const sidebar = page.getByTestId('global-platform-sidebar');
    await expect(sidebar.locator('a[href="/admin/agentflow"]')).toHaveCount(0);

    await page.goto('/bonkimals');
    await expect(page).toHaveURL(/\/bonkimals$/);
    await expect(page.getByRole('heading', { name: 'Bonkimals' })).toBeVisible({ timeout: 25_000 });
  });
});
