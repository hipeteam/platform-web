import { expect, test } from '@playwright/test';

test.describe('Game Hub', () => {
  test('shows available games and a clearly labeled Faction Survival prototype', async ({ page }) => {
    await page.goto('/games');

    await expect(
      page.getByRole('heading', { name: /game hub|trung tâm trò chơi/i })
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Anima Arena' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Faction Survival Warfare' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Happy Club' })).toHaveCount(0);
    await expect(page.getByText(/prototype|bản thử nghiệm/i).first()).toBeVisible();
    const factionCard = page.locator('article').filter({ has: page.getByRole('heading', { name: 'Faction Survival Warfare' }) });
    await expect(factionCard.getByRole('link', { name: /open prototype|mở bản thử nghiệm/i })).toHaveAttribute(
      'href',
      '/games/faction-survival'
    );
    await expect(page.locator('main canvas')).toHaveCount(0);
  });

  test('opens the realtime test client without claiming the prototype is production-ready', async ({ page }) => {
    await page.goto('/games/faction-survival');

    await expect(page.getByRole('heading', { name: 'Faction Survival Warfare' })).toBeVisible();
    await expect(page.getByRole('heading', { name: /play with friends|chơi cùng bạn/i })).toBeVisible();
    await expect(page.getByRole('textbox', { name: /room code|mã phòng/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /join room|vào phòng/i })).toBeDisabled();
    await expect(page.getByText(/realtime 2d battlefield|chiến trường 2d realtime/i).first()).toBeVisible();
    await expect(page.locator('main canvas')).toHaveCount(0);
  });

  test('explains that an authenticated session is required for a realtime ticket', async ({ page }) => {
    await page.goto('/games/faction-survival');
    await expect(page.getByText(/sign-in is required|cần đăng nhập tài khoản/i)).toBeVisible();
    await page.getByRole('textbox', { name: /room code|mã phòng/i }).fill('test-room');
    await page.getByRole('button', { name: /join room|vào phòng/i }).click();

    await expect(page.getByRole('dialog')).toBeVisible();
  });

  test('launches the existing Anima Arena route from the catalog', async ({ page }) => {
    await page.goto('/games');
    await page.getByRole('link', { name: /play now|chơi ngay/i }).click();

    await expect(page).toHaveURL(/\/anima-arena$/);
    await expect(page.locator('canvas').first()).toBeVisible();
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

  test('displays Birdie Bash card and direct link to birdiebash.pro.vn', async ({ page }) => {
    await page.goto('/games');
    await expect(page.getByRole('heading', { name: 'Birdie Bash' })).toBeVisible();

    const externalLink = page.getByRole('link', { name: /birdiebash\.pro\.vn/i }).first();
    await expect(externalLink).toHaveAttribute('href', 'https://birdiebash.pro.vn/');
    await expect(externalLink).toHaveAttribute('target', '_blank');
  });

  test('switches to Birdie Bash launch pad route pointing to birdiebash.pro.vn', async ({ page }) => {
    await page.goto('/games/birdie-bash');
    await expect(page.getByRole('heading', { name: 'Birdie Bash' })).toBeVisible();
    await expect(page.getByRole('link', { name: /mở chơi birdie bash|open birdie bash/i })).toHaveAttribute(
      'href',
      'https://birdiebash.pro.vn/'
    );
  });

  test('hides admin-only AgentFlow from public sidebar and redirects unauthenticated Happy Club access', async ({ page }) => {
    await page.route('**/api/auth/refresh', async (route) => {
      await route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ detail: 'Unauthorized' }) });
    });

    await page.goto('/games');
    const sidebar = page.getByTestId('global-platform-sidebar');
    await expect(sidebar.locator('a[href="/admin/agentflow"]')).toHaveCount(0);

    await page.goto('/happy-club');
    await expect(page).toHaveURL(/\/games$/);
  });
});
