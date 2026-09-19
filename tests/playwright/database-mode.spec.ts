import { expect, test } from '@playwright/test';

test.describe('Capital Flow Radar database mode', () => {
  test.skip(process.env.VITE_CAPITAL_FLOW_SOURCE !== 'api', 'Database-mode suite requires VITE_CAPITAL_FLOW_SOURCE=api');

  test('renders seeded API data and database-safe empty graph state', async ({ page }) => {
    await page.goto('/overview');
    await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible();
    await page.goto('/flows');
    await expect(page.getByRole('heading', { name: 'Capital Flow' })).toBeVisible();
    await page.goto('/countries/vietnam');
    await expect(page.getByRole('heading', { name: 'Vietnam', exact: true })).toBeVisible();
    await page.goto('/graph');
    await expect(page.getByRole('heading', { name: 'Flow Graph' })).toBeVisible();
    await expect(page.getByText(/relationship/).last()).toBeVisible();
  });

  test('does not fall back to fixture research when provider is unconfigured', async ({ page }) => {
    await page.goto('/research');
    await page.getByLabel('Research question').fill('What changed?');
    await page.getByRole('button', { name: 'Run research' }).click();
    await expect(page.getByRole('status')).toContainText('configuration is required');
    await expect(page.getByText('Fixture evidence claim.')).toHaveCount(0);
  });

  test('renders an explicit empty database state', async ({ page }) => {
    test.skip(process.env.CAPITAL_FLOW_E2E_SEED_MODE !== 'empty', 'Run with CAPITAL_FLOW_E2E_SEED_MODE=empty');
    await page.goto('/overview');
    await expect(page.getByText('No data for this view')).toBeVisible();
    await expect(page.getByText('Fixture evidence claim.')).toHaveCount(0);
  });

  test('renders a partial database state without fixture rows', async ({ page }) => {
    test.skip(process.env.CAPITAL_FLOW_E2E_SEED_MODE !== 'partial', 'Run with CAPITAL_FLOW_E2E_SEED_MODE=partial');
    await page.goto('/flows');
    await expect(page.getByText(/Partial dataset/)).toBeVisible();
    await expect(page.getByText('Fixture evidence claim.')).toHaveCount(0);
  });
});
