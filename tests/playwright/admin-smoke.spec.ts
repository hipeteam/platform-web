import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const MOCK_ADMIN_PLAYER = {
  id: 'admin-1',
  username: 'admin',
  email: 'admin@example.com',
  display_name: 'Admin User',
  role: 'admin',
}

test.describe('Admin console & AgentFlow', () => {
  test.beforeEach(async ({ page }) => {
    const agents = [
      {
        id: 'ag-1',
        name: 'Planner',
        description: 'Lập kế hoạch',
        role: 'planner',
        engine: 'gemini',
        provider_id: null,
        model: 'gemini-2.5-pro',
        system_instructions: null,
        capabilities: ['plan'],
        permissions: {},
        workspace_permissions: {},
        timeout_seconds: 300,
        retry_policy: {},
        enabled: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ]

    await page.route('**/api/auth/refresh', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          access_token: 'mock-admin-token',
          token_type: 'bearer',
          expires_in: 3600,
          player: MOCK_ADMIN_PLAYER,
        }),
      })
    })

    await page.route('**/api/accounts/save', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ revision: 0, snapshot: null }),
      })
    })

    await page.route('**/api/auth/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ player: MOCK_ADMIN_PLAYER }),
      })
    })

    await page.route('**/api/admin/agentflow/**', async (route) => {
      const url = route.request().url()
      const method = route.request().method()

      if (url.includes('/runtime/status')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 'rt-1',
            name: 'local-windows',
            status: 'connected',
            last_heartbeat: new Date().toISOString(),
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          }),
        })
        return
      }

      if (url.endsWith('/agents') && method === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(agents),
        })
        return
      }

      if (url.endsWith('/agents') && method === 'POST') {
        const body = route.request().postDataJSON() as Record<string, unknown>
        const created = {
          id: `ag-${agents.length + 1}`,
          ...body,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }
        agents.push(created as (typeof agents)[number])
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify(created),
        })
        return
      }

      if (url.includes('/settings')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            runtime_pairing_enabled: true,
            execution_timeout_default: 300,
            output_limit_mb_default: 10,
            max_steps_per_workflow: 20,
            max_retries_default: 3,
            artifact_retention_days: 30,
          }),
        })
        return
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      })
    })
  })

  test('renders AgentFlow dashboard without console errors or mobile overflow', async ({ page }, testInfo) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })

    await page.goto('/admin/agentflow')
    if (testInfo.project.name === 'mobile-320') {
      await expect(page.getByRole('button', { name: 'Mở menu quản trị' })).toBeVisible()
    } else {
      await expect(page.getByRole('navigation', { name: 'Điều hướng quản trị' })).toBeVisible()
    }
    await expect(page.getByRole('heading', { name: 'Tổng quan AgentFlow' })).toBeVisible()

    // Check 320px mobile viewport has no horizontal page scroll and drawer toggle works
    await page.setViewportSize({ width: 320, height: 640 })
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    expect(overflow).toBe(false)

    await expect(page.getByRole('button', { name: 'Mở menu quản trị' })).toBeVisible()

    const a11y = await new AxeBuilder({ page }).analyze()
    expect(a11y.violations.filter((v) => v.impact === 'critical')).toEqual([])
    expect(errors).toEqual([])
  })

  test('supports creating an agent from AgentsPage', async ({ page }) => {
    await page.goto('/admin/agentflow/agents')
    await expect(page.getByText('Planner', { exact: true })).toBeVisible()

    await page.getByRole('button', { name: 'Thêm Agent' }).click()
    await page.getByLabel(/Tên Agent/i).fill('Reviewer')
    await page.getByRole('button', { name: 'Tạo Agent' }).click()

    await expect(page.getByText('Reviewer', { exact: true })).toBeVisible()
  })

  test('supports Ctrl+K command palette navigation', async ({ page }) => {
    await page.goto('/admin/agentflow')
    await expect(page.getByRole('button', { name: 'Mở tìm nhanh quản trị' })).toBeVisible()
    await page.keyboard.press('Control+k')
    const searchInput = page.getByPlaceholder('Tìm trang quản trị hoặc nhập Run ID…')
    await expect(searchInput).toBeVisible()
    await searchInput.fill('Workflows')
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/admin\/agentflow\/workflows/)
  })

  test('renders AI Hub Overview and Gateway Keys pages cleanly without 320px overflow', async ({ page }) => {
    await page.route('**/api/ai-hub/**', async (route) => {
      const url = route.request().url()
      const method = route.request().method()
      if (url.includes('/providers')) {
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ id: 1, key: 'openai', display_name: 'OpenAI', enabled: true, capabilities_json: { models: ['gpt-4o-mini'] } }]) })
        return
      }
      if (url.includes('/quota')) {
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ source: 'RUST_GATEWAY', status: 'ACTIVE', quota: 990, reset_at: new Date().toISOString() }) })
        return
      }
      if (url.includes('/gateway-keys') && method === 'POST') {
        await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ id: 9, name: 'smoke-key', key: 'aikh_mock_123', scopes: ['gateway:invoke'] }) })
        return
      }
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) })
    })

    await page.goto('/admin/ai-hub')
    await expect(page.getByText('OpenAI', { exact: true }).first()).toBeVisible()

    await page.setViewportSize({ width: 320, height: 640 })
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    expect(overflow).toBe(false)

    await page.goto('/admin/ai-hub/gateway-keys')
    await page.getByLabel('Tên key').fill('smoke-key')
    await page.getByRole('button', { name: 'Tạo key' }).click()
    await expect(page.getByText('aikh_mock_123')).toBeVisible()
  })
})
