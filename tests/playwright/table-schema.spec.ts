import { expect, test } from '@playwright/test';

test.describe('Table Schema product and test page', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/versions*', async (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path.endsWith('/compare')) {
        await route.fallback();
        return;
      }
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
    });
    await page.goto('/table-schema');
  });

  test('opens from the Extension Hub', async ({ page }) => {
    await page.goto('/hub');
    await page.getByRole('link', { name: /(Test Scenarios|Kịch bản thử nghiệm)/i }).click();
    await expect(page).toHaveURL(/\/table-schema/);
    await expect(page.getByRole('heading', { name: /(Reliable reports from changing web tables\.|Xuất báo cáo chuẩn xác từ mọi bảng web động\.)/i })).toBeVisible();
  });

  test('shows product information and navigable local scenarios', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /(Reliable reports from changing web tables\.|Xuất báo cáo chuẩn xác từ mọi bảng web động\.)/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Everyday table/ })).toBeVisible();
    await page.getByRole('button', { name: /Grouped headers/ }).click();
    const grouped = page.getByRole('table', { name: 'Grouped order table' });
    await expect(grouped).toBeVisible();
    await expect(grouped.locator('thead tr')).toHaveCount(2);
    await expect(grouped.getByRole('columnheader', { name: 'Shipping' })).toHaveAttribute('colspan', '2');
  });

  test('renders accessible grid cells and remembers checklist state in this tab', async ({ page }) => {
    await page.getByRole('button', { name: /Accessible grid/ }).click();
    await expect(page.getByRole('grid', { name: 'Accessible inventory grid' })).toBeVisible();
    await expect(page.getByRole('gridcell')).toHaveCount(6);
    await page.getByRole('button', { name: /(Mark checked|Đánh dấu đã kiểm tra)/i }).click();
    await expect(page.getByRole('button', { name: /(Checked|Đã kiểm tra)/i })).toBeVisible();
  });

  test('supports arrow and Home/End keyboard navigation in the ARIA grid', async ({ page }) => {
    await page.getByRole('button', { name: /Accessible grid/ }).click();
    const cells = page.getByRole('gridcell');
    await cells.nth(0).focus();
    await expect(cells.nth(0)).toHaveAttribute('tabindex', '0');
    await page.keyboard.press('ArrowRight');
    await expect(cells.nth(1)).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(cells.nth(4)).toBeFocused();
    await page.keyboard.press('Home');
    await expect(cells.nth(3)).toBeFocused();
    await page.keyboard.press('Control+End');
    await expect(cells.nth(5)).toBeFocused();
    await expect(page.locator('[role="gridcell"][tabindex="0"]')).toHaveCount(1);
  });

  test('stays within a narrow mobile viewport', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile-320', 'Responsive overflow is checked at the configured mobile viewport.');
    const dimensions = await page.evaluate(() => ({
      width: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.width);
  });

  test('generates exactly 5,001 rows only when requested', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile-320', 'The large DOM fixture is exercised once on desktop.');
    await page.getByRole('button', { name: /Capture size limit/ }).click();
    await expect(page.getByRole('table', { name: '5,001-row capture limit fixture' })).toHaveCount(0);
    await page.getByRole('button', { name: /(Generate 5,001 rows|Tạo 5\.001 dòng dữ liệu)/i }).click();
    await expect(page.getByRole('table', { name: '5,001-row capture limit fixture' }).locator('tbody tr')).toHaveCount(5001, { timeout: 30000 });
  });

  test('displays inline compare error and retry when version check fails', async ({ page }) => {
    await page.route('**/api/versions/compare*', async (route) => {
      await route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ detail: 'Version service busy' }) });
    });

    await page.getByPlaceholder('e.g. 1.0.1').fill('1.0.0');
    await expect(page.getByRole('alert').filter({ hasText: /(Không thể kiểm tra phiên bản mới|Failed to compare extension versions)/i })).toBeVisible();
  });
});
