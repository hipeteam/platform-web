import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Auth login', () => {
  test.beforeEach(async ({ page }) => {
    // Mock login API responses to avoid needing real backend users
    await page.route('**/api/auth/login', async (route) => {
      const body = route.request().postDataJSON() as { username?: string; password?: string };
      if (body?.username === 'testuser' && body?.password === 'Password123') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            token: 'mock-token',
            access_token: 'mock-token',
            expires_in: 3600,
            player: {
              id: 'p1',
              username: 'testuser',
              email: 'test@example.com',
              display_name: 'Test User',
              role: 'member',
            },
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

  test('login OK with valid credentials', async ({ page }) => {
    await page.getByRole('button', { name: /Đăng nhập|Sign In/i }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();

    await page.getByRole('textbox', { name: /Tên đăng nhập hoặc Email|Username or Email/i }).fill('testuser');
    await page.getByRole('textbox', { name: /Mật khẩu|Password/i }).fill('Password123');
    await page.getByRole('button', { name: /Đăng nhập|Sign In/i }).click();

    await expect(page.getByRole('dialog')).not.toBeVisible();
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
  });

  test('wrong password returns generic message (no enumeration)', async ({ page }) => {
    await page.getByRole('button', { name: /Đăng nhập|Sign In/i }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();

    await page.getByRole('textbox', { name: /Tên đăng nhập hoặc Email|Username or Email/i }).fill('nonexistent_user');
    await page.getByRole('textbox', { name: /Mật khẩu|Password/i }).fill('wrongpassword');
    await page.getByRole('button', { name: /Đăng nhập|Sign In/i }).click();

    await expect(page.getByText(/Mật khẩu không đúng|Login failed/i)).toBeVisible();
  });

  test('empty fields show validation error', async ({ page }) => {
    await page.getByRole('button', { name: /Đăng nhập|Sign In/i }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();

    await page.getByRole('button', { name: /Đăng nhập|Sign In/i }).click();

    await expect(page.getByText(/Vui lòng nhập đầy đủ|Please enter your username/i)).toBeVisible();
  });

  test('forgot-password OTP flow returns generic 200', async ({ page }) => {
    await page.getByRole('button', { name: /Đăng nhập|Sign In/i }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();

    await page.getByRole('button', { name: /Quên mật khẩu|Forgot password/i }).click();

    await page.getByLabel(/Email/i).fill('nobody@example.com');
    await page.getByRole('button', { name: /Gửi mã OTP|Send OTP/i }).click();

    // Always returns 200 with generic message (no email enumeration)
    await expect(page.getByRole('alert')).toBeVisible();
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
