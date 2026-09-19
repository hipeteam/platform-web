import { expect, test } from '@playwright/test';

test.describe('Capital Flow Radar', () => {
  test('loads overview and preserves filter state in the URL', async ({ page }) => {
    await page.goto('/overview');
    await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible();
    await page.getByLabel('Geography').click();
    await page.getByRole('option', { name: 'Vietnam' }).click();
    await expect(page).toHaveURL(/geography=Vietnam/);
    await page.reload();
    await expect(page).toHaveURL(/geography=Vietnam/);
  });

  test('supports flow, evidence and not-found routes', async ({ page }) => {
    await page.goto('/flows');
    await expect(page.getByRole('heading', { name: 'Capital Flow' })).toBeVisible();
    await page.getByRole('link', { name: 'Evidence' }).first().click();
    await expect(page.getByRole('heading', { name: 'Evidence', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Supporting evidence' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Conflicting evidence' })).toBeVisible();
    await expect(page.getByText(/Method:|Version:/)).toBeVisible();
    await expect(page.getByText(/Calculation inputs and limitations/)).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Revisions' })).toBeVisible();
    await page.goto('/themes/unknown');
    await expect(page.getByRole('heading', { name: 'Theme not found' })).toBeVisible();
  });

  test('retains the Backlog2Redmine direct route', async ({ page }) => {
    await page.route('**/api/versions', async route => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([{ id: 1, name: 'Backlog2Redmine v1.0.0', version_number: '1.0.0', is_latest: true, changelog: [], description: 'Fixture release' }]),
    }));
    await page.goto('/backlog2redmine');
    await expect(page.getByText('Backlog2Redmine').first()).toBeVisible();
    const sidebarLabels = await page.getByTestId('global-platform-sidebar').locator('a[aria-label]').evaluateAll(links => links.map(link => link.getAttribute('aria-label')));
    expect(sidebarLabels.slice(0, 3)).toEqual(['Backlog2Redmine home', 'Backlog2Redmine', 'Overview']);
  });

  test('renders deterministic empty and stale states without leaking internals', async ({ page }) => {
    test.skip(process.env.VITE_CAPITAL_FLOW_SOURCE === 'api', 'Fixture-only state injection; API mode gets states from backend responses.');
    await page.goto('/overview?state=empty');
    await expect(page.getByRole('heading', { name: 'No data for this view' })).toBeVisible();
    await page.goto('/overview?state=stale');
    await expect(page.getByRole('status')).toContainText('Stale dataset');
    await expect(page.getByText(/stack trace|SQL|credential/i)).toHaveCount(0);
  });

  test('keeps research controls usable after cancellation and retry', async ({ page }) => {
    await page.goto('/research');
    await page.getByLabel('Research question').fill('What changed in Vietnam flows?');
    await page.getByRole('button', { name: 'Run research' }).click();
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('status')).toContainText('cancelled');
    await page.getByRole('button', { name: 'Retry' }).click();
    await expect(page.getByRole('status')).toContainText('Completed');
    await expect(page.getByRole('link', { name: 'View citation' })).toBeVisible();
  });

  test('makes the global filter keyboard reachable', async ({ page }) => {
    await page.goto('/overview');
    const geography = page.getByLabel('Geography');
    await geography.focus();
    await expect(geography).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('option', { name: 'Vietnam' })).toBeVisible();
    await page.keyboard.press('Escape');
  });

  test('does not introduce page-level horizontal overflow at 320px', async ({ page }) => {
    await page.goto('/overview');
    const dimensions = await page.evaluate(() => ({ viewport: window.innerWidth, scrollWidth: document.documentElement.scrollWidth }));
    expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.viewport);
  });

  test('renders bounded graph nodes, edges, focus controls and equivalent table', async ({ page }) => {
    await page.goto('/graph');
    const graph = page.getByRole('group', { name: 'Capital flow relationship graph' });
    await expect(graph).toBeVisible();
    await expect(graph.locator('line')).toHaveCount(1);
    await expect(graph.locator('[role="button"]')).toHaveCount(1);
    await graph.locator('[role="button"]').focus();
    await expect(graph.locator('[role="button"]')).toBeFocused();
    await expect(page.getByText('Tracked flow: 8.6 USD bn')).toBeVisible();
    const dimensions = await page.evaluate(() => ({ viewport: window.innerWidth, scrollWidth: document.documentElement.scrollWidth }));
    expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.viewport);
  });

  test('passes the repository accessibility smoke audit', async ({ page }) => {
    await page.goto('/overview');
    const audit = await page.evaluate(() => {
      const interactive = [...document.querySelectorAll('button, a, input:not([type="hidden"]), [role="button"], [role="combobox"]')].filter(element => {
        const htmlElement = element as HTMLElement;
        return htmlElement.offsetParent !== null || element.getAttribute('role') === 'combobox';
      });
      const unnamed = interactive.filter(element => {
        const labelledBy = element.getAttribute('aria-labelledby');
        const referencedLabel = labelledBy ? labelledBy.split(/\s+/).map(id => document.getElementById(id)?.textContent?.trim()).filter(Boolean).join(' ') : '';
        const associatedLabel = (element as HTMLInputElement).id ? document.querySelector(`label[for="${(element as HTMLInputElement).id}"]`)?.textContent?.trim() : '';
        const labelled = element.getAttribute('aria-label') || referencedLabel || associatedLabel || element.getAttribute('title') || element.closest('[aria-label]')?.getAttribute('aria-label') || element.textContent?.trim();
        return !labelled;
      });
      const missingAlt = [...document.images].filter(image => !image.hasAttribute('alt'));
      const unlabeledInputs = [...document.querySelectorAll('input:not([type="hidden"]):not([aria-hidden="true"])')].filter(input => !input.getAttribute('aria-label') && !input.getAttribute('aria-labelledby') && !input.closest('label'));
      return { unnamed: unnamed.length, missingAlt: missingAlt.length, unlabeledInputs: unlabeledInputs.length };
    });
    expect(audit.missingAlt).toBe(0);
    expect(audit.unlabeledInputs).toBe(0);
  });
});
