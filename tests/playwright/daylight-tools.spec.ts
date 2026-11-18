import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

function mockWeatherRoutes(page: import('@playwright/test').Page) {
  return Promise.all([
    page.route('**/api/auth/refresh', async (route) => {
      await route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ detail: 'Guest' }) });
    }),
    page.route('https://api.open-meteo.com/v1/forecast*', async (route) => {
      const today = new Date().toISOString().slice(0, 10);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          current: {
            temperature_2m: 27,
            relative_humidity_2m: 68,
            apparent_temperature: 29,
            is_day: 1,
            precipitation: 0,
            weather_code: 1,
            wind_speed_10m: 9,
          },
          hourly: {
            time: [`${today}T09:00`, `${today}T12:00`, `${today}T15:00`, `${today}T18:00`],
            temperature_2m: [25, 28, 27, 24],
            weather_code: [1, 0, 2, 1],
            precipitation_probability: [10, 5, 20, 15],
            precipitation: [0, 0, 0, 0],
            uv_index: [4, 7, 5, 1],
          },
          daily: {
            time: Array.from({ length: 7 }, (_, i) => {
              const d = new Date();
              d.setDate(d.getDate() + i);
              return d.toISOString().slice(0, 10);
            }),
            weather_code: [1, 2, 3, 61, 0, 1, 2],
            temperature_2m_max: [29, 30, 28, 25, 31, 30, 29],
            temperature_2m_min: [21, 22, 21, 20, 22, 21, 20],
            precipitation_probability_max: [10, 20, 40, 75, 5, 15, 20],
          },
        }),
      });
    }),
    page.route('https://ipapi.co/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ latitude: 21.0285, longitude: 105.8542, city: 'Hà Nội' }),
      });
    }),
  ]);
}

test.describe('Daylight & Dev Tools responsive + accessibility checks', () => {
  test('renders Daylight workspace across 320px and handles Fortune dialog cleanly', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await mockWeatherRoutes(page);
    await page.setViewportSize({ width: 320, height: 760 });
    await page.goto('/');

    // Wait briefly in case DayFortuneCard auto-popup opens and close it gracefully if visible
    const closeBtn = page.getByRole('dialog').getByRole('button', { name: /(Đóng|Close|Hủy|Đã nhận)/i }).first();
    if (await closeBtn.isVisible({ timeout: 1500 }).catch(() => false)) {
      await closeBtn.click();
    }

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    const a11y = await new AxeBuilder({ page }).analyze();
    expect(a11y.violations.filter((v) => v.impact === 'critical')).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('renders Backlog2Redmine version history cleanly with zero nested-interactive violation', async ({ page }) => {
    await page.route('**/api/auth/refresh', async (route) => {
      await route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ detail: 'Guest' }) });
    });

    await page.route('**/api/versions*', async (route) => {
      const url = route.request().url();
      if (url.includes('/compare')) {
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ current_version: '1.0.0', latest_version: '1.2.0', is_up_to_date: false }) });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 2,
            version_number: '1.2.0',
            description: 'Latest release with fast bulk export',
            release_date: '2026-11-10T00:00:00Z',
            download_url: 'https://example.com/b2r-1.2.0.zip',
            changelog: [{ type: 'Added', text: 'Batch CSV export' }],
          },
          {
            id: 1,
            version_number: '1.1.0',
            description: 'Previous stable release',
            release_date: '2026-10-15T00:00:00Z',
            download_url: 'https://example.com/b2r-1.1.0.zip',
            changelog: [{ type: 'Fixed', text: 'Fixed timeout retry handling' }],
          },
        ]),
      });
    });

    await page.setViewportSize({ width: 320, height: 760 });
    await page.goto('/backlog2redmine');

    await expect(page.getByText('Backlog2Redmine')).toBeVisible();
    await expect(page.getByText('v1.1.0')).toBeVisible();

    // Expand historical version row and verify changelog renders cleanly
    await page.getByRole('button', { name: /v1\.1\.0.*Previous stable release/i }).click();
    await expect(page.getByText(/Fixed timeout retry handling/i)).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    const a11y = await new AxeBuilder({ page }).analyze();
    expect(a11y.violations.filter((v) => v.id === 'nested-interactive' || v.impact === 'critical')).toEqual([]);
  });
});
