import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

type ThemeMode = 'light' | 'dark';

interface AuthAuditRoute {
  name: string;
  path: string;
}

const AUTH_ADMIN_ROUTES: AuthAuditRoute[] = [
  { name: 'User Account', path: '/account' },
  { name: 'Love Lab', path: '/love-lab' },
  { name: 'AI Hub Overview', path: '/admin/ai-hub' },
  { name: 'AI Hub Quota Resets', path: '/admin/ai-hub/quota-resets' },
  { name: 'AI Hub Users', path: '/admin/ai-hub/users' },
  { name: 'AgentFlow Overview', path: '/admin/agentflow' },
];

const THEMES: ThemeMode[] = ['light', 'dark'];

const MOCK_ADMIN_PLAYER = {
  id: 'admin-1',
  username: 'admin',
  email: 'admin@example.com',
  display_name: 'Admin User',
  role: 'admin',
  created_at: '2026-01-01T00:00:00Z',
};

async function mockAuthAndAdminApis(page: Page): Promise<void> {
  // Catch-all for any secondary /api/* call so unmocked endpoints never cause pageerror.
  // Match only URLs whose pathname starts with /api/ so Vite dev module paths like /src/.../api/*.ts are never intercepted.
  await page.route(/^https?:\/\/[^/]+\/api\//, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([]),
    });
  });

  await page.route('**/api/health*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ status: 'ok' }),
    });
  });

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
    });
  });

  await page.route('**/api/auth/me', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ player: MOCK_ADMIN_PLAYER }),
    });
  });

  await page.route('**/api/ai-hub/auth/me', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ player: MOCK_ADMIN_PLAYER }),
    });
  });

  await page.route('**/api/accounts/save', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ revision: 0, snapshot: null }),
    });
  });

  await page.route('**/api/anima/accounts/save', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ revision: 0, snapshot: null }),
    });
  });

  await page.route('**/api/love-lab/**', async (route) => {
    const url = route.request().url();
    if (url.includes('/status') || url.includes('/session')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ unlocked: false, locked: true }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([]),
    });
  });

  await page.route('**/api/admin/assets/**', async (route) => {
    const url = route.request().url();
    if (url.includes('/stats')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          total_bytes: 1024,
          file_count: 1,
          limit_bytes: 10737418240,
          usage_percent: 0.01,
          warning: false,
        }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([]),
    });
  });

  await page.route('**/api/ai-hub/**', async (route) => {
    const url = route.request().url();
    if (url.includes('/providers')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 1,
            key: 'openai',
            display_name: 'OpenAI',
            enabled: true,
            capabilities_json: { models: ['gpt-4o-mini'] },
          },
        ]),
      });
      return;
    }
    if (url.includes('/quota-resets')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      });
      return;
    }
    if (url.includes('/quota')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          source: 'RUST_GATEWAY',
          status: 'ACTIVE',
          quota: 990,
          reset_at: new Date().toISOString(),
        }),
      });
      return;
    }
    if (url.includes('/users')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'admin-1',
            username: 'admin',
            email: 'admin@example.com',
            display_name: 'Admin User',
            role: 'admin',
            created_at: '2026-01-01T00:00:00Z',
          },
        ]),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([]),
    });
  });

  await page.route('**/api/admin/agentflow/**', async (route) => {
    const url = route.request().url();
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
      });
      return;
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
      });
      return;
    }
    if (url.endsWith('/agents')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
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
        ]),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([]),
    });
  });
}

async function applyThemeInitScript(page: Page, theme: ThemeMode): Promise<void> {
  await page.addInitScript((mode: ThemeMode) => {
    try {
      window.localStorage.setItem('theme-mode', mode);
      window.localStorage.setItem('theme', mode);
    } catch {
      // ignore storage errors
    }
  }, theme);
}

for (const theme of THEMES) {
  test.describe(`UI/UX Auth & Admin Audit [${theme}]`, () => {
    test.setTimeout(60_000);

    for (const route of AUTH_ADMIN_ROUTES) {
      test(`${route.name} (${route.path}) — no overflow, no pageerror, axe audit`, async ({
        page,
      }, testInfo) => {
        const pageErrors: string[] = [];
        page.on('pageerror', (err) => pageErrors.push(err.message));

        await applyThemeInitScript(page, theme);
        await mockAuthAndAdminApis(page);

        await page.goto(route.path, { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('main, #root > *', { state: 'visible', timeout: 15_000 });
        await page
          .getByRole('progressbar', { name: 'Loading page' })
          .waitFor({ state: 'hidden', timeout: 20_000 })
          .catch(() => undefined);
        await page.waitForTimeout(600);

        expect(
          page.url(),
          `Unexpected redirect to /admin/login for ${route.path} (${theme})`,
        ).not.toContain('/admin/login');

        const metrics = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));

        const a11y = await new AxeBuilder({ page }).analyze();
        const critical = a11y.violations.filter((v) => v.impact === 'critical');
        const serious = a11y.violations.filter((v) => v.impact === 'serious');

        expect(pageErrors, `Uncaught pageerrors on ${route.path} (${theme})`).toEqual([]);
        expect(
          metrics.scrollWidth,
          `Horizontal overflow on ${route.path} (${theme}, ${testInfo.project.name}): scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth}`,
        ).toBeLessThanOrEqual(metrics.innerWidth + 1);
        expect(
          critical.map(
            (v) =>
              `${v.id}: ${v.help} (${v.nodes.length} nodes) -> ${v.nodes
                .slice(0, 4)
                .map((n) => `${n.html.slice(0, 140)} [${n.failureSummary?.replace(/\s+/g, ' ').slice(0, 140) ?? ''}]`)
                .join(' | ')}`,
          ),
          `Critical axe violations on ${route.path} (${theme}, ${testInfo.project.name})`,
        ).toEqual([]);
        expect(
          serious.map(
            (v) =>
              `${v.id}: ${v.help} (${v.nodes.length} nodes) -> ${v.nodes
                .slice(0, 4)
                .map((n) => `${n.html.slice(0, 140)} [${n.failureSummary?.replace(/\s+/g, ' ').slice(0, 140) ?? ''}]`)
                .join(' | ')}`,
          ),
          `Serious axe violations on ${route.path} (${theme}, ${testInfo.project.name})`,
        ).toEqual([]);
      });
    }
  });
}
