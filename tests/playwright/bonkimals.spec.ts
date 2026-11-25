import { expect, test, type Page } from '@playwright/test';

// Online Bonkimals E2E against the Rust `bm-realtime` server contract (ws/v2).
// The WS is mocked to speak the real wire format:
//   client -> { message_type, payload }   (join_room / ready / request_start / rematch / input)
//   server -> { message_type, payload }   (welcome / room_state / snapshot)

const ROOM_CODE = 'HCROOM';
const ROOM_ID = 'room-bonkimals';
const HOST_ID = 'player-host';
const GUEST_ID = 'player-guest';

const HOST_PLAYER = {
  id: HOST_ID,
  username: 'host',
  email: 'host@example.test',
  display_name: 'Host Player',
  role: 'admin',
};

function roomInfo(state = 'waiting') {
  return {
    room_code: ROOM_CODE,
    state,
    config: { max_players: 10 },
    players: [
      { id: HOST_ID, name: 'Host Player', plushie_type: 'bo', is_host: true, is_ready: true, is_guest: false },
      { id: GUEST_ID, name: 'Guest Player', plushie_type: 'bo', is_host: false, is_ready: true, is_guest: false },
    ],
    host_id: HOST_ID,
  };
}

function roomStatePayload() {
  return {
    room_code: ROOM_CODE,
    state: 'waiting',
    players: [
      { id: HOST_ID, name: 'Host Player', plushie_type: 'bo', is_host: true, is_ready: true, is_guest: false },
      { id: GUEST_ID, name: 'Guest Player', plushie_type: 'bo', is_host: false, is_ready: true, is_guest: false },
    ],
    host_id: HOST_ID,
  };
}

function snapPlayers() {
  return [
    { id: HOST_ID, name: 'Host Player', plushie_type: 'bo', position: [1, 0.5, 1], rotation: [0, 0, 0, 1], linear_velocity: [0, 0, 0], angular_velocity: [0, 0, 0], state: 'idle', stamina: 100, max_stamina: 100, score: 10, round_wins: 1, is_host: true, is_eliminated: false },
    { id: GUEST_ID, name: 'Guest Player', plushie_type: 'bo', position: [2, 0.5, 2], rotation: [0, 0, 0, 1], linear_velocity: [0, 0, 0], angular_velocity: [0, 0, 0], state: 'idle', stamina: 100, max_stamina: 100, score: 4, round_wins: 0, is_host: false, is_eliminated: false },
  ];
}

function roomSnapshot(phase: string, extra: Record<string, unknown> = {}) {
  return {
    room_code: ROOM_CODE,
    mode: 'color_rush',
    map_id: 'gummy_spring_box',
    phase,
    tick: 1,
    round_number: 1,
    max_rounds: 3,
    win_target: 2,
    round_time_remaining: 30,
    players: snapPlayers(),
    hazards: [],
    ground_items: [],
    ghosts: [],
    podium: [],
    winner_id: null,
    ...extra,
  };
}

function matchEndSnapshot() {
  return roomSnapshot('match_end', {
    podium: [
      { player_id: HOST_ID, name: 'Host Player', plushie_type: 'bo', placement: 1, round_wins: 2, score: 20, is_host: true, is_eliminated: false },
      { player_id: GUEST_ID, name: 'Guest Player', plushie_type: 'bo', placement: 2, round_wins: 1, score: 10, is_host: false, is_eliminated: false },
    ],
    winner_id: HOST_ID,
  });
}

/**
 * Register all HTTP mocks. `resumeCloudSave` runs once auth resolves and calls
 * `GET /accounts/save`; if that 401s the axios interceptor flips auth to
 * anonymous and RequireBonkimalsPlayer bounces back to the lobby, so it is
 * stubbed to a benign empty save.
 */
async function setupMocks(page: Page): Promise<void> {
  await page.addInitScript(({ p }) => {
    localStorage.setItem('anima_cloud_token', 'bonkimals-e2e-token');
    localStorage.setItem('anima_cloud_player', JSON.stringify(p));
    localStorage.setItem('bonkimals:tutorial_completed_v1', '1');
  }, { p: HOST_PLAYER });

  await page.route('**/api/auth/refresh', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ access_token: 'bonkimals-e2e-token', token_type: 'bearer', expires_in: 3600, player: HOST_PLAYER }),
    });
  });
  await page.route('**/api/auth/me', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(HOST_PLAYER) });
  });
  await page.route('**/api/accounts/save', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ revision: 0, snapshot: null }) });
  });
  await page.route('**/api/anima/accounts/save', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ revision: 0, snapshot: null }) });
  });

  // Single regex route so query strings (create sends ?player_name=...) still match.
  await page.route(/\/api\/bonkimals\/rooms/, async (route) => {
    const method = route.request().method();
    const path = new URL(route.request().url()).pathname;

    if (method === 'POST' && path.endsWith('/ticket')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ticket: 'bonkimals-ticket',
          ws_url: '/api/bonkimals/ws/v2',
          player_id: HOST_ID,
          room_id: ROOM_ID,
          room_code: ROOM_CODE,
          expires_at: Date.now() + 60_000,
          protocol_version: 2,
        }),
      });
      return;
    }

    if (method === 'POST' && path.endsWith('/rooms')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ room_code: ROOM_CODE, player_id: HOST_ID, token: 'bm-room-token' }),
      });
      return;
    }

    // join / get room / leave / ready / rematch — all resolve to the room payload.
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(roomInfo()) });
  });
}

async function mockRealtimeSocket(page: Page, onStart: 'scramble' | 'match_end'): Promise<void> {
  await page.routeWebSocket(/\/api\/bonkimals\/ws/, (ws) => {
    ws.onMessage((raw) => {
      let msg: { message_type?: string };
      try {
        msg = JSON.parse(String(raw)) as { message_type?: string };
      } catch {
        return;
      }
      if (msg.message_type === 'join_room') {
        ws.send(JSON.stringify({ message_type: 'welcome', payload: { player_id: HOST_ID, room_code: ROOM_CODE } }));
        ws.send(JSON.stringify({ message_type: 'room_state', payload: roomStatePayload() }));
      } else if (msg.message_type === 'request_start') {
        const payload = onStart === 'match_end' ? matchEndSnapshot() : roomSnapshot('scramble');
        ws.send(JSON.stringify({ message_type: 'snapshot', payload }));
      } else if (msg.message_type === 'rematch') {
        ws.send(JSON.stringify({ message_type: 'snapshot', payload: roomSnapshot('scramble') }));
      }
    });
  });
}

async function openRoom(page: Page): Promise<void> {
  // Navigate straight to the room; RequireBonkimalsPlayer waits for auth to
  // resolve, then the room loads via GET /rooms/:code (normalized from Rust).
  await page.goto(`/bonkimals/rooms/${ROOM_CODE}`);
  await expect(page.getByText(ROOM_CODE).first()).toBeVisible({ timeout: 15_000 });
  // On narrow (mobile) viewports the lobby is tabbed and the host Start button
  // lives under the "Trận đấu / Match" tab; switch to it when the tab bar shows.
  const matchTab = page.getByRole('tab', { name: /trận đấu|match/i });
  if (await matchTab.isVisible().catch(() => false)) {
    await matchTab.click();
  }
  // Let the socket finish its join handshake before starting.
  await page.waitForTimeout(500);
  // Dismiss the quick tutorial if it is open so it does not block lobby interactions.
  const skipBtn = page.getByRole('button', { name: /bỏ qua|skip/i });
  if (await skipBtn.isVisible().catch(() => false)) {
    await skipBtn.click();
  }
}

// Each test here renders a full Three.js diorama. Running them in parallel
// saturates the CPU (headless SwiftShader WebGL) and starves Playwright's
// actionability checks, so serialize this file: at most one WebGL page at a
// time, regardless of the global `workers` setting.
test.describe.configure({ mode: 'serial', timeout: 60_000 });

test.describe('Bonkimals online (Rust ws/v2)', () => {
  test('room → start → SCRAMBLE snapshot renders the match HUD', async ({ page }) => {
    await setupMocks(page);
    await mockRealtimeSocket(page, 'scramble');

    await openRoom(page);
    await page.getByRole('button', { name: /start match|bắt đầu trận/i }).click();

    // HUD banner: round 1 + crown target + countdown timer from RoomSnapshot.
    await expect(page.getByText(/R1(\/3| · 👑)|Hiệp 1(\/3| · 👑)/)).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(/^\d+s$/).first()).toBeVisible();
  });

  test('match end shows podium and Quick Rematch returns to the match', async ({ page }) => {
    await setupMocks(page);
    await mockRealtimeSocket(page, 'match_end');

    await openRoom(page);
    await page.getByRole('button', { name: /start match|bắt đầu trận/i }).click();

    // Screen 4 Championship Podium banner + compact placements bar
    await expect(page.getByTestId('bonkimals-champion-banner')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('bonkimals-results-podium').getByText(/Host Player/).first()).toBeVisible();

    // Quick Rematch -> WS rematch -> fresh scramble snapshot.
    await page.getByTestId('bonkimals-podium-rematch-btn').click();
    await expect(page.getByText(/R1(\/3| · 👑)|Hiệp 1(\/3| · 👑)/)).toBeVisible({ timeout: 10_000 });
  });
});