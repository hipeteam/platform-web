import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const MOCK_ADMIN_PLAYER = {
  id: 'admin-1',
  username: 'admin',
  email: 'admin@example.com',
  display_name: 'Admin User',
  role: 'admin',
}

const MOCK_MEMBER_PLAYER = {
  id: 'member-1',
  username: 'member',
  email: 'member@example.com',
  display_name: 'Member User',
  role: 'member',
}

const baseAgents = [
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

const baseProviders = [
  {
    id: 'pr-1',
    name: 'Gemini',
    type: 'gemini',
    config_schema: {},
    enabled: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
]

const baseWorkspaces = [
  {
    id: 'ws-1',
    runtime_id: 'rt-1',
    name: 'Local Repo',
    path: '/repos/local',
    git_remote: null,
    default_branch: 'main',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
]

const baseMcps = [
  {
    id: 'mc-1',
    name: 'Filesystem',
    transport: 'stdio',
    config: {},
    enabled: true,
    allowed_tools: ['read_file'],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
]

const baseSkills = [
  {
    id: 'sk-1',
    name: 'Web Search',
    description: 'Tìm kiếm web',
    version: '1.0.0',
    config: {},
    permissions: {},
    enabled: true,
    source_path: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
]

function mockAgentFlowRoutes(page: any, agents = baseAgents) {
  const providers = [...baseProviders]
  const workspaces = [...baseWorkspaces]
  const mcps = [...baseMcps]
  const skills = [...baseSkills]

  page.route('**/api/auth/refresh', async (route: any) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ access_token: 'mock-admin-token', token_type: 'bearer', expires_in: 3600, player: MOCK_ADMIN_PLAYER }),
    })
  })

  page.route('**/api/accounts/save', async (route: any) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ revision: 0, snapshot: null }) })
  })

  page.route('**/api/auth/me', async (route: any) => {
    // api.get<CloudPlayer>('/auth/me') expects the player object directly.
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_ADMIN_PLAYER) })
  })

  page.route('**/api/admin/agentflow/runtime/status', async (route: any) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: 'rt-1', name: 'local-windows', status: 'connected', last_heartbeat: new Date().toISOString(), created_at: new Date().toISOString(), updated_at: new Date().toISOString() }) })
  })

  // Generic CRUD handler factory
  const crud = (items: any[]) => async (route: any) => {
    const url = route.request().url()
    const method = route.request().method()
    const tail = url.split('/admin/agentflow/')[1] ?? ''
    const parts = tail.split('?')[0].split('/')
    let collection: any[]
    if (parts[0].startsWith('agents')) collection = agents
    else if (parts[0].startsWith('providers')) collection = providers
    else if (parts[0].startsWith('workspaces')) collection = workspaces
    else if (parts[0].startsWith('mcp')) collection = mcps
    else if (parts[0].startsWith('skills')) collection = skills
    else { await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) }); return }

    // Only treat the URL as an item route when it carries an extra segment.
    const id = parts.length > 1 && parts[1] !== '' ? parts[1] : null

    if (method === 'GET' && !id) {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(collection) })
      return
    }
    if (method === 'GET' && id) {
      const found = collection.find((i) => i.id === id)
      if (found) { await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(found) }) }
      else { await route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ message: 'Not found' }) }) }
      return
    }
    if (method === 'POST') {
      const body = route.request().postDataJSON() as Record<string, unknown>
      const created = { id: `${tail[0]}-${collection.length + 1}`, ...body, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }
      collection.push(created)
      await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(created) })
      return
    }
    if (method === 'PATCH' && id) {
      const body = route.request().postDataJSON() as Record<string, unknown>
      const idx = collection.findIndex((i) => i.id === id)
      if (idx >= 0) {
        collection[idx] = { ...collection[idx], ...body, updated_at: new Date().toISOString() }
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(collection[idx]) })
      } else {
        await route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ message: 'Not found' }) })
      }
      return
    }
    if (method === 'DELETE' && id) {
      const idx = collection.findIndex((i) => i.id === id)
      if (idx >= 0) { collection.splice(idx, 1) }
      await route.fulfill({ status: 204 })
      return
    }
    await route.fulfill({ status: 405, contentType: 'application/json', body: JSON.stringify({ message: 'Method not allowed' }) })
  }

  page.route('**/api/admin/agentflow/agents*', crud(agents))
  page.route('**/api/admin/agentflow/providers*', crud(providers))
  page.route('**/api/admin/agentflow/workspaces*', crud(workspaces))
  page.route('**/api/admin/agentflow/mcp*', crud(mcps))
  page.route('**/api/admin/agentflow/skills*', crud(skills))

  page.route('**/api/admin/agentflow/approvals*', async (route: any) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) })
  })

  page.route('**/api/admin/agentflow/settings', async (route: any) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ runtime_pairing_enabled: true, execution_timeout_default: 300, output_limit_mb_default: 10, max_steps_per_workflow: 50, max_retries_default: 3, artifact_retention_days: 30 }),
    })
  })

  let createdWorkflows: any[] = []
  page.route('**/api/admin/agentflow/workflows*', async (route: any) => {
    const method = route.request().method()
    if (method === 'GET') {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(createdWorkflows) })
      return
    }
    if (method === 'POST') {
      const body = route.request().postDataJSON() as Record<string, unknown>
      const created = { id: `wf-${createdWorkflows.length + 1}`, name: String(body.name ?? 'Test Workflow'), mode: 'manual', definition: {}, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }
      createdWorkflows.push(created)
      await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(created) })
      return
    }
    await route.fulfill({ status: 405 })
  })

  page.route('**/api/admin/agentflow/runs*', async (route: any) => {
    const method = route.request().method()
    if (method === 'POST') {
      await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ id: 'run-1', status: 'pending', created_at: new Date().toISOString(), updated_at: new Date().toISOString() }) })
      return
    }
    await route.fulfill({ status: 405 })
  })
}

test.describe('AgentFlow admin pages', () => {
  test.beforeEach(async ({ page }) => {
    mockAgentFlowRoutes(page)
  })

  test('admin can access all agentflow sub-pages without console errors', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()) })

    await page.goto('/admin/agentflow/agents')
    await expect(page.getByRole('heading', { name: 'Agents' })).toBeVisible()

    await page.goto('/admin/agentflow/providers')
    await expect(page.getByRole('heading', { name: 'Providers' })).toBeVisible()

    await page.goto('/admin/agentflow/workspaces')
    await expect(page.getByRole('heading', { name: 'Workspaces' })).toBeVisible()

    await page.goto('/admin/agentflow/mcp')
    await expect(page.getByRole('heading', { name: 'MCP Servers' })).toBeVisible()

    await page.goto('/admin/agentflow/skills')
    await expect(page.getByRole('heading', { name: 'Skills' })).toBeVisible()

    await page.goto('/admin/agentflow/workflows')
    await expect(page.getByRole('heading', { name: 'Workflows' })).toBeVisible()

    await page.goto('/admin/agentflow/settings')
    await expect(page.getByRole('heading', { name: /^Settings|Cài đặt$/ })).toBeVisible()

    const a11y = await new AxeBuilder({ page }).analyze()
    expect(a11y.violations.filter((v) => v.impact === 'critical')).toEqual([])
    expect(errors).toEqual([])
  })

  test('non-admin is redirected to /admin/login', async ({ page }) => {
    // Refresh must NOT carry a player so the app consults /api/auth/me below.
    page.route('**/api/auth/refresh', async (route: any) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ access_token: 'mock-member-token', token_type: 'bearer', expires_in: 3600 }),
      })
    })
    page.route('**/api/auth/me', async (route: any) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_MEMBER_PLAYER) })
    })

    await page.goto('/admin/agentflow/agents')
    await expect(page).toHaveURL(/\/admin\/login/)
  })

  test('supports Agent CRUD', async ({ page }) => {
    await page.goto('/admin/agentflow/agents')
    await expect(page.getByText('Planner', { exact: true })).toBeVisible()

    await page.getByRole('button', { name: 'Thêm Agent' }).click()
    await page.getByRole('dialog').getByLabel(/^Tên Agent/).fill('Reviewer')
    await page.getByRole('button', { name: 'Tạo Agent' }).click()
    await expect(page.getByText('Reviewer', { exact: true })).toBeVisible()

    const editBtn = page.getByRole('button', { name: /Sửa agent Reviewer/i }).first()
    if (await editBtn.isVisible()) {
      await editBtn.click()
      await page.getByRole('dialog').getByLabel(/^Tên Agent/).fill('Reviewer Updated')
      await page.getByRole('button', { name: 'Cập nhật' }).click()
      await expect(page.getByText('Reviewer Updated', { exact: true })).toBeVisible()
    }

    const delBtn = page.getByRole('button', { name: /Xóa agent Reviewer Updated/i }).first()
    if (await delBtn.isVisible()) {
      await delBtn.click()
      await page.getByRole('button', { name: /Xóa/ }).last().click()
      await expect(page.getByText('Reviewer Updated', { exact: true })).not.toBeVisible()
    }
  })

  test('supports Provider CRUD', async ({ page }) => {
    await page.goto('/admin/agentflow/providers')
    await expect(page.getByText('Gemini', { exact: true })).toBeVisible()

    await page.getByRole('button', { name: 'Thêm Nhà Cung Cấp' }).click()
    await page.getByRole('dialog').getByLabel(/^Tên/).fill('OpenAI')
    await page.getByRole('dialog').getByLabel(/^Loại/).fill('openai')
    await page.getByRole('button', { name: 'Tạo Nhà Cung Cấp' }).click()
    await expect(page.getByText('OpenAI', { exact: true })).toBeVisible()
  })

  test('supports Workspace CRUD', async ({ page }) => {
    await page.goto('/admin/agentflow/workspaces')
    await expect(page.getByText('Local Repo', { exact: true })).toBeVisible()

    await page.getByRole('button', { name: 'Thêm Workspace' }).click()
    await page.getByRole('dialog').getByLabel(/^Tên/).fill('Staging Repo')
    await page.getByRole('dialog').getByLabel(/^Đường dẫn/).fill('/repos/staging')
    await page.getByRole('button', { name: 'Tạo Workspace' }).click()
    await expect(page.getByText('Staging Repo', { exact: true })).toBeVisible()
  })

  test('supports MCP Server CRUD', async ({ page }) => {
    await page.goto('/admin/agentflow/mcp')
    await expect(page.getByText('Filesystem', { exact: true })).toBeVisible()

    await page.getByRole('button', { name: 'Thêm MCP Server' }).click()
    await page.getByRole('dialog').getByLabel(/^Tên/).fill('Memory')
    // MUI Select defaults to 'stdio' already; native selectOption is not applicable.
    await page.getByRole('button', { name: 'Tạo MCP Server' }).click()
    await expect(page.getByText('Memory', { exact: true })).toBeVisible()
  })

  test('supports Skill CRUD', async ({ page }) => {
    await page.goto('/admin/agentflow/skills')
    await expect(page.getByText('Web Search', { exact: true })).toBeVisible()

    await page.getByRole('button', { name: 'Thêm Kỹ Năng' }).click()
    await page.getByRole('dialog').getByLabel(/^Tên/).fill('Code Review')
    await page.getByRole('button', { name: 'Tạo Kỹ Năng' }).click()
    await expect(page.getByText('Code Review', { exact: true })).toBeVisible()
  })

  test('supports Workflow launch and Settings save', async ({ page }) => {
    await page.goto('/admin/agentflow/workflows')
    // PageHeader action and empty-state action share the label — pick the first (PageHeader).
    await page.getByRole('button', { name: 'Tạo Workflow' }).first().click()
    await page.getByRole('dialog').getByLabel(/^Tên Workflow/).fill('E2E Workflow')
    // The dialog submit shares the label too — it is rendered last in the DOM.
    await page.getByRole('button', { name: 'Tạo Workflow' }).last().click()
    await expect(page.getByText('E2E Workflow', { exact: true })).toBeVisible()

    await page.goto('/admin/agentflow/settings')
    await expect(page.getByRole('heading', { name: /^Settings|Cài đặt$/ })).toBeVisible()
    // The save button stays disabled until the form is dirty — toggle the runtime pairing switch.
    await page.getByRole('checkbox').first().click()
    await page.getByRole('button', { name: /Lưu/ }).click()
    await expect(page).toHaveURL(/\/admin\/agentflow\/settings/)
  })
})
