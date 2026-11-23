import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

type ThemeMode = 'light' | 'dark';

interface AuditRoute {
  name: string;
  path: string;
  /**
   * Known baseline axe `serious` rule IDs deferred to Phase P1–P6
   * (documented in docs/superpowers/plans/2026-11-23-ui-ux-p0-audit.md).
   * Any serious rule outside this list fails the test to prevent regressions.
   */
  knownSeriousRules?: readonly string[];
  waitForReady?: (page: Page) => Promise<void>;
}

const PUBLIC_ROUTES: AuditRoute[] = [
  {
    name: 'Daylight',
    path: '/',
    waitForReady: async (page) => {
      const closeBtn = page
        .getByRole('dialog')
        .getByRole('button', { name: /(Đóng|Close|Hủy|Đã nhận)/i })
        .first();
      if (await closeBtn.isVisible({ timeout: 1500 }).catch(() => false)) {
        await closeBtn.click();
        await page
          .getByRole('dialog')
          .waitFor({ state: 'hidden', timeout: 3000 })
          .catch(() => undefined);
      }
    },
  },
  { name: 'Game Hub', path: '/games' },
  { name: 'Extension Hub', path: '/hub' },
  { name: 'Table Schema', path: '/table-schema' },
  { name: 'Backlog2Redmine', path: '/backlog2redmine' },
  { name: 'Bonkimals Lobby', path: '/bonkimals' },
  { name: 'Anima Arena', path: '/anima-arena' },
  { name: 'Admin Login', path: '/admin/login' },
];

const THEMES: ThemeMode[] = ['light', 'dark'];

async function mockBaselineRoutes(page: Page) {
  await Promise.all([
    page.route('**/api/auth/refresh', async (route) => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Guest' }),
      });
    }),
    page.route('**/api/health*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ status: 'ok' }),
      });
    }),
    page.route(/\/api\/versions(\/|\?|$)/, async (route) => {
      const url = route.request().url();
      if (url.includes('/compare')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            current_version: '1.0.0',
            latest_version: '1.2.0',
            is_up_to_date: false,
          }),
        });
        return;
      }
      if (url.includes('/latest')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 2,
            version_number: '1.2.0',
            description: 'Latest release with fast bulk export',
            release_date: '2026-11-10T00:00:00Z',
            download_url: 'https://example.com/b2r-1.2.0.zip',
            changelog: [{ type: 'Added', text: 'Batch CSV export' }],
          }),
        });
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
    }),
    page.route('**/api/bonkimals/rooms*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      });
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

async function applyThemeInitScript(page: Page, theme: ThemeMode) {
  await page.addInitScript((mode: ThemeMode) => {
    try {
      window.localStorage.setItem('theme-mode', mode);
      window.localStorage.setItem('theme', mode);
      window.localStorage.setItem('bonkimals:tutorial_completed_v1', '1');
    } catch {
      // ignore storage errors
    }
  }, theme);
}

for (const theme of THEMES) {
  test.describe(`UI/UX Baseline Audit [${theme}]`, () => {
    test.setTimeout(60_000);

    for (const route of PUBLIC_ROUTES) {
      test(`${route.name} (${route.path}) — no overflow, no pageerror, axe audit`, async ({
        page,
      }, testInfo) => {
        const pageErrors: string[] = [];
        page.on('pageerror', (err) => pageErrors.push(err.message));

        await applyThemeInitScript(page, theme);
        await mockBaselineRoutes(page);

        await page.goto(route.path, { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('main, #root > *', { state: 'visible', timeout: 15_000 });
        await page
          .getByRole('progressbar', { name: 'Loading page' })
          .waitFor({ state: 'hidden', timeout: 20_000 })
          .catch(() => undefined);
        // Allow lazy route chunk & initial layout/fonts to settle
        await page.waitForTimeout(600);

        if (route.waitForReady) {
          await route.waitForReady(page);
        }

        const metrics = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));

        const a11y = await new AxeBuilder({ page }).analyze();
        const critical = a11y.violations.filter((v) => v.impact === 'critical');
        const serious = a11y.violations.filter((v) => v.impact === 'serious');
        const allowedSerious = new Set(route.knownSeriousRules ?? []);
        const unexpectedSerious = serious.filter((v) => !allowedSerious.has(v.id));

        expect(pageErrors, `Uncaught pageerrors on ${route.path} (${theme})`).toEqual([]);
        expect(
          metrics.scrollWidth,
          `Horizontal overflow on ${route.path} (${theme}, ${testInfo.project.name}): scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth}`
        ).toBeLessThanOrEqual(metrics.innerWidth + 1);
        expect(
          critical.map((v) => `${v.id}: ${v.help} (${v.nodes.length} nodes)`),
          `Critical axe violations on ${route.path} (${theme}, ${testInfo.project.name})`
        ).toEqual([]);
        expect(
          unexpectedSerious.map(
            (v) =>
              `${v.id}: ${v.help} (${v.nodes.length} nodes) -> ${v.nodes
                .slice(0, 6)
                .map((n) => `${n.html.slice(0, 140)} [${n.failureSummary?.replace(/\s+/g, ' ').slice(0, 140) ?? ''}]`)
                .join(' | ')}`
          ),
          `Unexpected serious axe violations on ${route.path} (${theme}, ${testInfo.project.name})`
        ).toEqual([]);
      });
    }
  });
}
