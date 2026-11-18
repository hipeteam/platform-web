import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const MOCK_ADMIN_PLAYER = {
  id: 'admin-1',
  username: 'admin',
  email: 'admin@example.com',
  display_name: 'Admin User',
  role: 'admin',
};

test.describe('Love Lab isolated studio & public recipient flow', () => {
  test('unlocks, creates, deletes, and locks Love Lab without logging out platform user', async ({ page }) => {
    let authLogoutCalls = 0;
    let loveLabLockCalls = 0;
    let loveLabUnlockCalls = 0;

    const experiences = [
      {
        id: 'exp-1',
        type: 'confession',
        title: 'Valentine Confession',
        slug: 'valentine-slug',
        recipient_name: 'Minh Anh',
        status: 'published',
        view_count: 3,
        has_passcode: false,
        accepted_at: null,
        created_at: '2026-11-01T00:00:00Z',
        updated_at: '2026-11-01T00:00:00Z',
      },
    ];

    await page.route('**/api/auth/refresh', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          access_token: 'platform-admin-jwt',
          token_type: 'bearer',
          expires_in: 3600,
          player: MOCK_ADMIN_PLAYER,
        }),
      });
    });

    await page.route('**/api/auth/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_ADMIN_PLAYER),
      });
    });

    await page.route('**/api/auth/logout', async (route) => {
      authLogoutCalls += 1;
      await route.fulfill({ status: 204 });
    });

    await page.route('**/api/love-lab/unlock', async (route) => {
      loveLabUnlockCalls += 1;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          authenticated: true,
          message: 'Unlocked!',
          access_token: 'love-lab-isolated-jwt',
          expires_in: 3600,
        }),
      });
    });

    await page.route('**/api/love-lab/lock', async (route) => {
      loveLabLockCalls += 1;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ authenticated: false }),
      });
    });

    await page.route('**/api/love-lab/session', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ authenticated: true }),
      });
    });

    await page.route(/\/api\/love-lab\/experiences(?:\/|$|\?)/, async (route) => {
      const url = route.request().url();
      const method = route.request().method();
      const id = url.split('/experiences/')[1]?.split('?')[0];

      if (method === 'GET' && !id) {
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(experiences) });
        return;
      }
      if (method === 'POST' && !id) {
        const body = route.request().postDataJSON() as Record<string, unknown>;
        const created = {
          id: `exp-${experiences.length + 1}`,
          type: String(body.type ?? 'confession'),
          title: String(body.title ?? 'Confession'),
          slug: 'sweet-new-slug',
          recipient_name: String(body.recipient_name ?? 'Em Bé'),
          status: 'published',
          view_count: 0,
          has_passcode: Boolean(body.recipient_passcode),
          accepted_at: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        experiences.push(created);
        await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(created) });
        return;
      }
      if (method === 'DELETE' && id) {
        const idx = experiences.findIndex((item) => item.id === id);
        if (idx >= 0) experiences.splice(idx, 1);
        await route.fulfill({ status: 204 });
        return;
      }
      await route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ detail: 'Not found' }) });
    });

    await page.goto('/love-lab');
    await expect(page.getByText('Minh Anh')).toBeVisible();

    // Create experience
    await page.getByRole('button', { name: /(Tạo Thư Mới|New Confession)/i }).click();
    await page.getByLabel(/(Tên Người Nhận|Recipient Name)/i).fill('Thu Trang');
    await page.getByRole('button', { name: /(Tạo & Tạo Liên Kết|Create & Generate Link)/i }).click();
    await expect(page.getByText(/Thu Trang/)).toBeVisible();

    // Delete experience via confirm dialog
    await page.getByRole('button', { name: /(Xóa|Delete).*Thu Trang/i }).click();
    await page.getByRole('dialog').getByRole('button', { name: /^(Xóa|Delete)$/i }).click();
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(page.getByRole('heading', { name: /Thu Trang/ })).toBeHidden();

    // Lock studio -> must NOT call /api/auth/logout or log out platform session
    await page.getByRole('button', { name: /(Khóa lại|Lock Studio)/i }).click();
    await expect(page.getByRole('button', { name: /(Xác Thực Quyền Admin|Authenticate as Admin)/i })).toBeVisible();
    expect(loveLabLockCalls).toBe(1);
    expect(authLogoutCalls).toBe(0);

    // Re-unlock via LockScreen
    await page.getByPlaceholder(/(Mật khẩu Admin|Admin Password)/i).fill('admin-secret');
    await page.getByRole('button', { name: /(Xác Thực Quyền Admin|Authenticate as Admin)/i }).click();
    await expect.poll(() => loveLabUnlockCalls).toBe(1);
    await expect(page.getByText('Minh Anh')).toBeVisible();

    // Verify 320px layout has zero horizontal overflow
    await page.setViewportSize({ width: 320, height: 720 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });

  test('verifies recipient passcode and records acceptance on public view', async ({ page }) => {
    let acceptCalls = 0;

    await page.route('**/api/auth/refresh', async (route) => {
      await route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ detail: 'No cookie' }) });
    });

    await page.route('**/api/love-lab/public/secret-rose', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'exp-99',
          type: 'confession',
          title: 'Secret Note',
          slug: 'secret-rose',
          recipient_name: 'Hồng Nhung',
          theme_config: { palette: 'rose_gold' },
          content_config: {},
          has_passcode: true,
          accepted_at: null,
        }),
      });
    });

    await page.route('**/api/love-lab/public/secret-rose/verify', async (route) => {
      const body = route.request().postDataJSON() as { passcode?: string };
      if (body.passcode !== '2402') {
        await route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ detail: 'Mã bảo vệ chưa đúng.' }) });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'exp-99',
          type: 'confession',
          title: 'Secret Note',
          slug: 'secret-rose',
          recipient_name: 'Hồng Nhung',
          theme_config: { palette: 'rose_gold' },
          content_config: {
            question: 'Will you go on a date with me?',
            message: 'Every star shines brighter with you.',
            yes_text: 'YES! Forever ❤️',
            no_button_behavior: 'dodge',
          },
          has_passcode: true,
          accepted_at: null,
        }),
      });
    });

    await page.route('**/api/love-lab/public/secret-rose/accept', async (route) => {
      acceptCalls += 1;
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true }) });
    });

    await page.goto('/love-lab/view/secret-rose');
    await expect(page.getByLabel(/(Mã bảo vệ|Passcode)/i)).toBeVisible();

    // Wrong passcode shows inline error
    await page.getByLabel(/(Mã bảo vệ|Passcode)/i).fill('0000');
    await page.getByRole('button', { name: /(Mở Khóa Ngay|Unlock Experience)/i }).click();
    await expect(page.getByText('Mã bảo vệ chưa đúng.')).toBeVisible();

    // Correct passcode unlocks interactive confession
    await page.getByLabel(/(Mã bảo vệ|Passcode)/i).fill('2402');
    await page.getByRole('button', { name: /(Mở Khóa Ngay|Unlock Experience)/i }).click();
    await expect(page.getByText('Will you go on a date with me?')).toBeVisible();

    await page.getByRole('button', { name: 'YES! Forever ❤️' }).click();
    await expect.poll(() => acceptCalls).toBe(1);
    await expect(page.getByText(/Forever & Always/i)).toBeVisible();

    const a11y = await new AxeBuilder({ page }).analyze();
    expect(a11y.violations.filter((v) => v.impact === 'critical')).toEqual([]);
  });
});
