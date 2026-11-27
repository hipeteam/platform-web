import { expect, test, type BrowserContext, type ConsoleMessage, type Page } from '@playwright/test';

// Live, no-mock 2-tab E2E against a real `platform-api` (ws/v2).
//
// Unlike `bonkimals.spec.ts` (which mocks HTTP + WebSocket), this spec exercises
// the real backend end-to-end: two isolated browser contexts (two "tabs") log in,
// create/join a room, ready up, start a match, and both observe the live HUD.
//
// It is skipped unless explicitly enabled, because it needs a running backend and
// real credentials:
//
//   BONKIMALS_LIVE=1 \
//   BONKIMALS_TEST_USERNAME=host BONKIMALS_TEST_PASSWORD=secret \
//   [BONKIMALS_TEST_USERNAME_2=guest BONKIMALS_TEST_PASSWORD_2=secret] \
//   PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npx playwright test bonkimals-live
//
// `VITE_API_URL` on the dev server must point at the running backend (e.g.
// `http://127.0.0.1:8000/api`) so HTTP calls and the `ws/v2` socket reach it.

const LIVE = process.env.BONKIMALS_LIVE === '1';
const API_ORIGIN = (process.env.BONKIMALS_API_ORIGIN ?? '').replace(/\/$/, '');
const USER = process.env.BONKIMALS_TEST_USERNAME ?? '';
const PASS = process.env.BONKIMALS_TEST_PASSWORD ?? '';
const USER2 = process.env.BONKIMALS_TEST_USERNAME_2 ?? '';
const PASS2 = process.env.BONKIMALS_TEST_PASSWORD_2 ?? PASS;

/** Benign teardown/network noise that must not fail the console-error gate. */
const BENIGN_ERROR =
  /net::ERR_(ABORTED|CONNECTION_CLOSED)|WebSocket (connection|is closed|to .* closed)|ws error|WebSocket handshake|Failed to load resource/i;

interface ConsoleTrace {
  errors: string[];
  pageErrors: string[];
}

function trackConsole(page: Page): ConsoleTrace {
  const trace: ConsoleTrace = { errors: [], pageErrors: [] };
  page.on('console', (message: ConsoleMessage) => {
    if (message.type() === 'error') trace.errors.push(message.text());
  });
  page.on('pageerror', (error) => trace.pageErrors.push(error.message));
  return trace;
}

/** Fail on real console errors / uncaught exceptions / WebGL failures. */
function expectCleanConsole(trace: ConsoleTrace, label: string): void {
  const real = trace.errors.filter((text) => !BENIGN_ERROR.test(text));
  const webgl = trace.errors.filter((text) => /webgl/i.test(text));
  expect(webgl, `${label}: no WebGL errors`).toEqual([]);
  expect(trace.pageErrors, `${label}: no uncaught page errors`).toEqual([]);
  expect(real, `${label}: no console errors`).toEqual([]);
}

async function persistToken(
  context: BrowserContext,
  res: Awaited<ReturnType<BrowserContext['request']['post']>>,
): Promise<void> {
  const data = (await res.json()) as { access_token?: string; token?: string };
  const token = data.access_token ?? data.token;
  expect(token, 'auth response includes access_token').toBeTruthy();
  await context.addInitScript((t: string) => {
    localStorage.setItem('anima_cloud_token', t);
    localStorage.setItem('ai_hub_admin_token', t);
    localStorage.setItem('bonkimals:tutorial_completed_v1', '1');
  }, token as string);
}

async function ensureUser(context: BrowserContext, username: string, password: string): Promise<void> {
  // Seed-on-demand: register first (idempotent best-effort — an "already
  // exists"-style 4xx is fine), then require the login to succeed.
  await context.request.post(`${API_ORIGIN}/api/auth/register`, {
    data: {
      username,
      email: `${username}@live-e2e.test`,
      display_name: username,
      password,
    },
    failOnStatusCode: false,
  });
  const res = await context.request.post(`${API_ORIGIN}/api/auth/login`, { data: { username, password } });
  expect(res.ok(), `login failed for ${username}: HTTP ${res.status()}`).toBeTruthy();
  await persistToken(context, res);
}

async function login(context: BrowserContext, username: string, password: string): Promise<void> {
  const res = await context.request.post(`${API_ORIGIN}/api/auth/login`, { data: { username, password } });
  expect(res.ok(), `login failed for ${username}: HTTP ${res.status()}`).toBeTruthy();
  await persistToken(context, res);
}

async function createRoom(page: Page): Promise<string> {
  const refreshDone = page
    .waitForResponse(
      (r) => r.url().includes('/api/auth/refresh') && r.request().method() === 'POST',
      { timeout: 25_000 },
    )
    .catch(() => null);
  await page.goto('/bonkimals');
  const refreshRes = await refreshDone;
  const refreshBody = refreshRes ? await refreshRes.text().catch(() => '') : '';
  expect(refreshRes?.status(), `/api/auth/refresh should succeed (body=${refreshBody})`).toBe(200);
  // Allow AuthProvider's React state update to flush before clicking Create Room.
  await page.waitForTimeout(800);
  await page.getByTestId('bonkimals-home-create-room').click();
  await page.waitForURL(/\/bonkimals\/rooms\/[^/]+/, { timeout: 20_000 });
  const code = new URL(page.url()).pathname.split('/').filter(Boolean).pop();
  expect(code, 'room code parsed from URL').toBeTruthy();
  expect(code, 'live test must create a server room, not LOCAL-*').not.toMatch(/^LOCAL-/);
  return code as string;
}

test.describe('Bonkimals live 2-tab (no mock, real ws/v2)', () => {
  test('create → join → ready → start → live HUD on both tabs', async ({ browser }) => {
    test.skip(
      !LIVE || !USER || !PASS,
      'requires BONKIMALS_LIVE=1, credentials, and a running platform-api',
    );

    const hostCtx = await browser.newContext();
    const guestCtx = await browser.newContext();
    try {
      await ensureUser(hostCtx, USER, PASS);
      if (USER2) {
        await ensureUser(guestCtx, USER2, PASS2);
      }
      const host = await hostCtx.newPage();
      const code = await createRoom(host);

      const guest = await guestCtx.newPage();
      await guest.goto(`/bonkimals/rooms/${code}`);

      // Both tabs joined the same live room.
      await expect(host.getByText(code).first()).toBeVisible({ timeout: 20_000 });
      await expect(guest.getByText(code).first()).toBeVisible({ timeout: 20_000 });

      // Guest readies up over the real WS once the socket finishes connecting.
      const readyBtn = guest.getByTestId('bonkimals-ready-btn');
      await expect(readyBtn).toBeVisible({ timeout: 20_000 });
      await expect(async () => {
        if (/sẵn sàng|ready up/i.test((await readyBtn.textContent()) ?? '') && !/hủy|cancel/i.test((await readyBtn.textContent()) ?? '')) {
          await readyBtn.click();
        }
        await expect(readyBtn).toContainText(/hủy sẵn sàng|cancel ready/i, { timeout: 1_500 });
      }).toPass({ timeout: 20_000 });

      // Host requests start; the server broadcasts a snapshot to both.
      const startBtn = host.getByTestId('bonkimals-start-match-btn');
      await expect(startBtn).toBeEnabled({ timeout: 25_000 });
      await startBtn.click();

      await expect(host.getByText(/R1\/3|Hiệp 1\/3|Hiệp 1 · 👑|Round 1 · 👑/i)).toBeVisible({ timeout: 25_000 });
      await expect(guest.getByText(/R1\/3|Hiệp 1\/3|Hiệp 1 · 👑|Round 1 · 👑/i)).toBeVisible({ timeout: 25_000 });
    } finally {
      await hostCtx.close().catch(() => {});
      await guestCtx.close().catch(() => {});
    }
  });

  // Full-chain live verification: actions, 3D ⇄ 2.5D render toggle without
  // console/WebGL errors, podium at match end, and Quick Rematch. The default
  // room config is 3 rounds × 120 s, so the podium can take several minutes.
  test('live match: actions, 3D⇄2.5D, podium, rematch', async ({ browser }) => {
    test.skip(
      !LIVE || !USER || !PASS,
      'requires BONKIMALS_LIVE=1, credentials, and a running platform-api',
    );
    test.setTimeout(15 * 60_000);

    const hostCtx = await browser.newContext();
    const guestCtx = await browser.newContext();
    try {
      await ensureUser(hostCtx, USER, PASS);
      expect(USER2, 'full-chain test needs a second registered player').toBeTruthy();
      await ensureUser(guestCtx, USER2, PASS2);

      const host = await hostCtx.newPage();
      const guest = await guestCtx.newPage();
      const hostTrace = trackConsole(host);
      const guestTrace = trackConsole(guest);

      const code = await createRoom(host);
      await guest.goto(`/bonkimals/rooms/${code}`);
      await expect(host.getByText(code).first()).toBeVisible({ timeout: 20_000 });
      await expect(guest.getByText(code).first()).toBeVisible({ timeout: 20_000 });

      await guest.getByTestId('bonkimals-ready-btn').click();
      await host.getByTestId('bonkimals-start-match-btn').click();
      await expect(host.getByText(/R1\/3|Hiệp 1\/3/)).toBeVisible({ timeout: 20_000 });
      await expect(guest.getByText(/R1\/3|Hiệp 1\/3/)).toBeVisible({ timeout: 20_000 });

      // Render toggle: 3D GLB ⇄ 3D Hình học (the 2.5D/3D-geo path). The active
      // mode button is the one with the `contained` variant. Both states must
      // render without console/WebGL errors on the guest tab.
      const geoToggle = guest.getByRole('button', { name: /3D Hình học/i });
      await expect(geoToggle).toBeVisible({ timeout: 10_000 });
      await geoToggle.click();
      await expect(geoToggle).toHaveClass(/MuiButton-contained/);
      const glbToggle = guest.getByRole('button', { name: /3D GLB/i });
      await glbToggle.click();
      await expect(glbToggle).toHaveClass(/MuiButton-contained/);
      await expect(geoToggle).not.toHaveClass(/MuiButton-contained/);

      // Exercise the action surface on both tabs (slap / grab / skill / ghost
      // haunt) over the real socket.
      for (const page of [host, guest]) {
        await page.getByRole('button', { name: /^Tát$/ }).click();
        await page.getByRole('button', { name: /^Chiếu$/ }).click();
        await page.keyboard.press('h');
        await page.keyboard.press('j');
        await page.keyboard.press('k');
      }
      await expect(host.getByText(/R1\/3|Hiệp 1\/3/)).toBeVisible({ timeout: 20_000 });
      expectCleanConsole(hostTrace, 'host after actions');
      expectCleanConsole(guestTrace, 'guest after actions');

      // Podium at match end (default config: 3 rounds × 120 s; rounds can end
      // early when a plushie is knocked out).
      await expect(host.getByText(/Kết quả cuối|Final results/)).toBeVisible({
        timeout: 8 * 60_000,
      });
      await expect(guest.getByText(/Kết quả cuối|Final results/)).toBeVisible({
        timeout: 20_000,
      });

      // Quick Rematch -> fresh scramble snapshot on both tabs.
      await host.getByRole('button', { name: /quick rematch|đấu lại/i }).click();
      await expect(host.getByText(/R1\/3|Hiệp 1\/3/)).toBeVisible({ timeout: 20_000 });
      await expect(guest.getByText(/R1\/3|Hiệp 1\/3/)).toBeVisible({ timeout: 20_000 });
    } finally {
      await hostCtx.close().catch(() => {});
      await guestCtx.close().catch(() => {});
    }
  });

  test('knockout edge fall counts round win & syncs hazards + rig_poses', async ({ browser }) => {
    test.skip(
      !LIVE || !USER || !PASS,
      'requires BONKIMALS_LIVE=1, credentials, and a running platform-api',
    );
    test.setTimeout(120_000);

    const hostCtx = await browser.newContext();
    const guestCtx = await browser.newContext();
    try {
      await ensureUser(hostCtx, USER, PASS);
      expect(USER2, 'knockout test needs a second registered player').toBeTruthy();
      await ensureUser(guestCtx, USER2, PASS2);

      const host = await hostCtx.newPage();
      const guest = await guestCtx.newPage();
      const hostTrace = trackConsole(host);
      const guestTrace = trackConsole(guest);

      const seenHazardTypes = new Set<string>();
      let sawRigPoses = false;
      let roundWinObserved = false;
      let inScramble = false;

      host.on('websocket', (ws) => {
        ws.on('framereceived', (frame) => {
          if (typeof frame.payload !== 'string') return;
          try {
            const msg = JSON.parse(frame.payload);
            const snap = msg?.payload ?? msg;
            if (snap?.phase === 'scramble') {
              inScramble = true;
            }
            if (Array.isArray(snap?.hazards)) {
              for (const h of snap.hazards) {
                if (typeof h?.hazard_type === 'string') seenHazardTypes.add(h.hazard_type);
              }
            }
            if (Array.isArray(snap?.players)) {
              for (const p of snap.players) {
                if (Array.isArray(p?.rig_poses) && p.rig_poses.length === 12) {
                  sawRigPoses = true;
                }
                if (typeof p?.round_wins === 'number' && p.round_wins >= 1) {
                  roundWinObserved = true;
                }
              }
            }
          } catch {
            // ignore non-JSON frames
          }
        });
      });

      const code = await createRoom(host);
      await guest.goto(`/bonkimals/rooms/${code}`);
      await expect(host.getByText(code).first()).toBeVisible({ timeout: 20_000 });
      await expect(guest.getByText(code).first()).toBeVisible({ timeout: 20_000 });
      // Wait until both tabs have live WS room state (both players visible) before guest readies up.
      await expect(host.getByText(USER2).first()).toBeVisible({ timeout: 25_000 });
      await expect(guest.getByText(USER).first()).toBeVisible({ timeout: 25_000 });

      const readyBtn = guest.getByTestId('bonkimals-ready-btn');
      await readyBtn.click();
      const startBtn = host.getByTestId('bonkimals-start-match-btn');
      await expect(startBtn).toBeEnabled({ timeout: 25_000 });
      await startBtn.click();
      await expect(host.getByText(/R1\/3|Hiệp 1\/3|Hiệp 1 · 👑|Round 1 · 👑/i)).toBeVisible({ timeout: 35_000 });
      await expect(guest.getByText(/R1\/3|Hiệp 1\/3|Hiệp 1 · 👑|Round 1 · 👑/i)).toBeVisible({ timeout: 35_000 });

      // Wait for countdown -> scramble before driving guest off the arena edge.
      await expect.poll(() => inScramble, { timeout: 15_000, intervals: [250] }).toBe(true);

      // Trigger action so rig_poses is emitted for active players, and drive guest off the arena edge.
      await host.keyboard.press('j');
      await guest.bringToFront();
      await guest.keyboard.down('ArrowRight');
      await expect
        .poll(() => roundWinObserved, { timeout: 20_000, intervals: [400] })
        .toBe(true);
      await guest.keyboard.up('ArrowRight');

      await expect(host.getByText(/R2\/3|Hiệp 2\/3|Kết quả cuối|Final results/)).toBeVisible({
        timeout: 20_000,
      });

      expect(sawRigPoses, 'server snapshot emitted 12-bone rig_poses').toBe(true);
      expect(seenHazardTypes.size, 'server snapshot emitted map hazards').toBeGreaterThan(0);
      expectCleanConsole(hostTrace, 'host knockout');
      expectCleanConsole(guestTrace, 'guest knockout');
    } finally {
      await hostCtx.close().catch(() => {});
      await guestCtx.close().catch(() => {});
    }
  });
});
