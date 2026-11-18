import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const MOCK_PLAYER = {
  id: 'p1',
  username: 'testuser',
  email: 'test@example.com',
  display_name: 'Test User',
  role: 'member',
};

test.describe('Auth login', () => {
  let sessionActive = false;

  test.beforeEach(async ({ page }) => {
    sessionActive = false;

    await page.route('**/api/health', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ status: 'ok', service: 'platform-api' }),
      });
    });

    await page.route('**/api/auth/refresh', async (route) => {
      if (sessionActive) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            token: 'refreshed-token',
            access_token: 'refreshed-token',
            token_type: 'bearer',
            expires_in: 3600,
            player: MOCK_PLAYER,
          }),
        });
        return;
      }

      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Not authenticated' }),
      });
    });

    // Mock login API responses to avoid needing real backend users
    await page.route('**/api/auth/login', async (route) => {
      const body = route.request().postDataJSON() as { username?: string; password?: string };
      if (body?.username === 'testuser' && body?.password === 'Password123') {
        sessionActive = true;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            token: 'mock-token',
            access_token: 'mock-token',
            expires_in: 3600,
            player: MOCK_PLAYER,
          }),
        });
      } else {
        await route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({ detail: 'Mật khẩu không đúng.' }),
        });
      }
    });

    await page.route('**/api/auth/forgot-password', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          message: 'Nếu email tồn tại trong hệ thống, mã OTP 6 số đã được gửi đến email của bạn.',
        }),
      });
    });

    await page.route('**/api/auth/reset-password', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          message: 'Đặt lại mật khẩu thành công!',
        }),
      });
    });

    await page.route('**/api/accounts/save', async (route) => {
      if (route.request().method() === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ revision: 0, snapshot: null }),
        });
        return;
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ revision: 1 }),
      });
    });

    await page.goto('/account');
  });

  test('login OK with valid credentials and persists across F5 reload via /api/auth/refresh', async ({ page }) => {
    await page.getByRole('button', { name: /Đăng nhập|Sign In/i }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();

    await page.getByRole('textbox', { name: /Tên đăng nhập hoặc Email|Username or Email/i }).fill('testuser');
    await page.getByRole('textbox', { name: /Mật khẩu|Password/i }).fill('Password123');
    await page.getByRole('button', { name: /Đăng nhập|Sign In/i }).click();

    await expect(page.getByRole('dialog')).not.toBeVisible();
    await expect(page.getByText('@testuser')).toBeVisible();

    const refreshPromise = page.waitForResponse(
      (res) => res.url().includes('/api/auth/refresh') && res.request().method() === 'POST',
    );
    await page.reload();
    const refreshResponse = await refreshPromise;

    expect(refreshResponse.status()).toBe(200);
    await expect(page.getByText('@testuser')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Test User' })).toBeVisible();
  });

  test('successful login remains active when save sync is unavailable', async ({ page }) => {
    await page.unroute('**/api/accounts/save');
    await page.route('**/api/accounts/save', async (route) => {
      await route.fulfill({
        status: 502,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Backend unavailable' }),
      });
    });

    await page.getByRole('button', { name: /Đăng nhập|Sign In/i }).first().click();
    await page.getByRole('textbox', { name: /Tên đăng nhập hoặc Email|Username or Email/i }).fill('testuser');
    await page.getByRole('textbox', { name: /Mật khẩu|Password/i }).fill('Password123');
    await page.getByRole('button', { name: /Đăng nhập|Sign In/i }).click();

    await expect(page.getByRole('status')).toContainText('Backend unavailable');
    await expect(page.getByRole('dialog')).toBeVisible();

    await page.getByRole('button', { name: /Đóng|Close/i }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();
    await expect(page.getByText('@testuser')).toBeVisible();
  });

  test('successful login remains active when cloud save returns 401', async ({ page }) => {
    await page.unroute('**/api/accounts/save');
    await page.route('**/api/accounts/save', async (route) => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Cloud save token rejected' }),
      });
    });

    await page.getByRole('button', { name: /Đăng nhập|Sign In/i }).first().click();
    await page.getByRole('textbox', { name: /Tên đăng nhập hoặc Email|Username or Email/i }).fill('testuser');
    await page.getByRole('textbox', { name: /Mật khẩu|Password/i }).fill('Password123');
    await page.getByRole('button', { name: /Đăng nhập|Sign In/i }).click();

    await expect(page.getByRole('status')).toContainText('Cloud save token rejected');
    await page.getByRole('button', { name: /Đóng|Close/i }).click();
    await expect(page.getByText('@testuser')).toBeVisible();
  });

  test('wrong password returns generic message (no enumeration)', async ({ page }) => {
    await page.getByRole('button', { name: /Đăng nhập|Sign In/i }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();

    await page.getByRole('textbox', { name: /Tên đăng nhập hoặc Email|Username or Email/i }).fill('nonexistent_user');
    await page.getByRole('textbox', { name: /Mật khẩu|Password/i }).fill('wrongpassword');
    await page.getByRole('button', { name: /Đăng nhập|Sign In/i }).click();

    await expect(page.getByText(/Mật khẩu không đúng|Invalid username\/email or password|Login failed/i)).toBeVisible();
  });

  test('empty fields show validation error', async ({ page }) => {
    await page.getByRole('button', { name: /Đăng nhập|Sign In/i }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();

    await page.getByRole('button', { name: /Đăng nhập|Sign In/i }).click();

    await expect(page.getByText(/Vui lòng nhập đầy đủ|Please enter your username/i)).toBeVisible();
  });

  test('forgot-password OTP flow requests and verifies OTP reset', async ({ page }) => {
    await page.getByRole('button', { name: /Đăng nhập|Sign In/i }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();

    await page.getByRole('button', { name: /Quên mật khẩu|Forgot password/i }).click();

    await page.getByLabel(/Email/i).fill('nobody@example.com');
    await page.getByRole('button', { name: /Gửi mã OTP|Send OTP/i }).click();

    // Always returns 200 with generic message (no email enumeration)
    await expect(page.getByRole('alert')).toBeVisible();

    await page.getByLabel(/Mã OTP 6 chữ số|6-digit OTP/i).fill('123456');
    await page.getByLabel(/^(Mật khẩu mới|New password)\s*\*?$/i).fill('NewPass123');
    await page.getByLabel(/Xác nhận mật khẩu mới|Confirm new password/i).fill('NewPass123');
    await page.getByRole('button', { name: /Đặt lại mật khẩu|Reset password/i }).click();

    await expect(page.getByRole('alert')).toContainText(/Đặt lại mật khẩu thành công|Password reset successful/i);
  });

  test('shows non-blocking cold-start notice when /api/health takes over 2.5s', async ({ page }) => {
    let releaseHealth!: () => void;
    const healthGate = new Promise<void>((resolve) => {
      releaseHealth = resolve;
    });

    await page.unroute('**/api/health');
    await page.route('**/api/health', async (route) => {
      await healthGate;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ status: 'ok' }),
      });
    });

    await page.getByRole('button', { name: /Đăng nhập|Sign In/i }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();

    const wakeupNotice = page.getByRole('status');
    await expect(wakeupNotice).toContainText(/Máy chủ đang khởi động lại|server is waking up/i);

    // Input remains usable while the server wakes up
    await page.getByRole('textbox', { name: /Tên đăng nhập hoặc Email|Username or Email/i }).fill('testuser');
    await expect(page.getByRole('textbox', { name: /Tên đăng nhập hoặc Email|Username or Email/i })).toHaveValue('testuser');

    releaseHealth();
    await expect(wakeupNotice).not.toBeVisible();
  });

  test('authenticated user can change password transparently after /api/auth/refresh', async ({ page }) => {
    let changeAttempts = 0;
    await page.route('**/api/auth/profile/change-password', async (route) => {
      changeAttempts += 1;
      if (changeAttempts === 1) {
        await route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({ detail: 'Token expired' }),
        });
        return;
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true }),
      });
    });

    await page.getByRole('button', { name: /Đăng nhập|Sign In/i }).first().click();
    await page.getByRole('textbox', { name: /Tên đăng nhập hoặc Email|Username or Email/i }).fill('testuser');
    await page.getByRole('textbox', { name: /Mật khẩu|Password/i }).fill('Password123');
    await page.getByRole('button', { name: /Đăng nhập|Sign In/i }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();

    await page.getByLabel(/Mật khẩu hiện tại/i).fill('Password123');
    await page.getByLabel(/^Mật khẩu mới\s*\*?$/i).fill('NewPass123');
    await page.getByLabel(/Xác nhận mật khẩu mới/i).fill('NewPass123');
    await page.getByRole('button', { name: /Cập nhật mật khẩu/i }).click();

    await expect(page.getByRole('alert')).toContainText(/Đổi mật khẩu thành công/i);
    expect(changeAttempts).toBe(2);

    const bodyScrollWidth = await page.evaluate(() => document.body.scrollWidth);
    expect(bodyScrollWidth).toBeLessThanOrEqual(Math.max(322, page.viewportSize()?.width ?? 1280));
  });

  test('mobile viewport 320px has no horizontal scroll', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.getByRole('button', { name: /Đăng nhập|Sign In/i }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();

    const bodyScrollWidth = await page.evaluate(() => document.body.scrollWidth);
    expect(bodyScrollWidth).toBeLessThanOrEqual(322);
  });

  test('accessibility: dialog has accessible name', async ({ page }) => {
    await page.getByRole('button', { name: /Đăng nhập|Sign In/i }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();

    const accessibilityScanResults = await new AxeBuilder({ page }).analyze();
    const dialogNameViolations = accessibilityScanResults.violations.filter(
      (v) => v.id === 'aria-dialog-name',
    );
    expect(dialogNameViolations).toEqual([]);
  });

  test('reduced motion disables shake animation', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.getByRole('button', { name: /Đăng nhập|Sign In/i }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();

    const loginForm = page.locator('form').first();
    const animation = await loginForm.evaluate((el) => {
      const computed = window.getComputedStyle(el);
      return computed.animationName;
    });
    expect(animation).toBe('none');
  });
});
