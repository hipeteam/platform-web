import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const runtime = {
  id: 'runtime-1',
  name: 'Local runtime',
  status: 'connected',
  last_heartbeat: new Date().toISOString(),
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
}

const worktree = {
  id: 'worktree-1',
  runtime_id: runtime.id,
  repo_path: 'C:\\repos\\platform-api',
  worktree_path: 'C:\\repos\\platform-api\\.wt\\task-one',
  branch: 'task/one',
  slug: 'task-one',
  status: 'active',
  dirty: true,
  verify_status: 'not_run',
  verify_result: null,
  verify_updated_at: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
}

async function mockAgentFlow(page: Page) {
  await page.route('**/api/auth/refresh', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        access_token: 'mock-admin-token',
        token_type: 'bearer',
        expires_in: 3600,
        player: {
          id: 'admin-1',
          username: 'admin',
          email: 'admin@example.com',
          display_name: 'Admin User',
          role: 'admin',
        },
      }),
    })
  })
  await page.route('**/api/auth/me', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: 'admin-1',
        username: 'admin',
        email: 'admin@example.com',
        display_name: 'Admin User',
        role: 'admin',
      }),
    })
  })
  await page.route('**/api/admin/agentflow/approvals*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
  })
  await page.route('**/api/admin/agentflow/runtimes', async (route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([runtime]) })
      return
    }
    await route.fallback()
  })
  await page.route('**/api/admin/agentflow/runtimes/runtime-1/tools', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ tools: ['fs_read', 'verify', 'open_ide'] }),
    })
  })
  await page.route('**/api/admin/agentflow/runtime/pair', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ...runtime, pairing_token: 'one-time-pairing-token' }),
    })
  })
  await page.route('**/api/admin/agentflow/worktrees', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([worktree]) })
  })
  await page.route('**/api/admin/agentflow/worktrees/worktree-1/actions', async (route) => {
    await route.fulfill({
      status: 202,
      contentType: 'application/json',
      body: JSON.stringify({
        id: 'action-1',
        runtime_id: runtime.id,
        worktree_id: worktree.id,
        kind: 'verify',
        status: 'pending',
        args: {},
        result: null,
        error: null,
        created_at: new Date().toISOString(),
        started_at: null,
        completed_at: null,
      }),
    })
  })
  await page.route('**/api/admin/agentflow/worktrees/worktree-1/actions/action-1', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: 'action-1',
        runtime_id: runtime.id,
        worktree_id: worktree.id,
        kind: 'verify',
        status: 'succeeded',
        args: {},
        result: { ok: true, step: 'test', tail: 'passed' },
        error: null,
        created_at: new Date().toISOString(),
        started_at: new Date().toISOString(),
        completed_at: new Date().toISOString(),
      }),
    })
  })
}

async function expectNoCriticalA11yIssues(page: Page) {
  const results = await new AxeBuilder({ page }).analyze()
  expect(results.violations.filter((violation) => ['critical', 'serious'].includes(violation.impact ?? '')))
    .toEqual([])
}

test.describe('AgentFlow runtimes and worktrees', () => {
  test.beforeEach(async ({ page }) => {
    await mockAgentFlow(page)
  })

  test('runtime view fits 320px and exposes available tools accessibly', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 })
    await page.goto('/admin/agentflow/runtimes')
    await expect(page.getByRole('heading', { name: 'Runtimes' })).toBeVisible()
    await expect(page.getByText('Online', { exact: true })).toBeVisible()
    await expect(page.getByText('fs_read', { exact: true })).toBeVisible()

    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    await expectNoCriticalA11yIssues(page)
  })

  test('pairing token is shown once and can be dismissed', async ({ page }) => {
    await page.goto('/admin/agentflow/runtimes')
    await page.getByRole('button', { name: 'Pair runtime' }).click()
    await expect(page.getByText('one-time-pairing-token')).toBeVisible()
    await page
      .getByRole('alert')
      .filter({ hasText: 'Pairing token — chỉ hiển thị' })
      .getByRole('button', { name: 'Close' })
      .click()
    await expect(page.getByText('one-time-pairing-token')).toHaveCount(0)
  })

  test('worktree actions render at 320px and verify can be queued', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 })
    await page.goto('/admin/agentflow/worktrees')
    await expect(page.getByRole('heading', { name: 'Worktrees' })).toBeVisible()
    await expect(page.getByText('task/one')).toBeVisible()
    await page.getByRole('button', { name: 'Verify', exact: true }).click()
    await expect(page.getByText('Action: succeeded')).toBeVisible()

    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    await expectNoCriticalA11yIssues(page)
  })
})
