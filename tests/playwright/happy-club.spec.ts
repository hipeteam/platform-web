import { expect, test } from '@playwright/test';

test('shows Happy Club lobby and mocked two-player realtime flow shell', async ({ page }) => {
  const player = {
    id: 'player-host',
    username: 'host',
    email: 'host@example.test',
    display_name: 'Host Player',
    role: 'admin',
  };

  await page.addInitScript(({ p }) => {
    localStorage.setItem('anima_cloud_token', 'happy-club-e2e-token');
    localStorage.setItem('anima_cloud_player', JSON.stringify(p));
  }, { p: player });

  await page.route('**/api/auth/refresh', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ access_token: 'happy-club-e2e-token', token_type: 'bearer', expires_in: 3600, player }),
    });
  });
  await page.route('**/api/auth/me', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(player) });
  });

  const roomCode = 'HCROOM';
  const roomId = 'room-happy-club';
  let roomReady = false;
  let matchStarted = false;
  let wsSocket: { send: (data: string) => void } | null = null;

  const sendMatchSnapshot = () => {
    wsSocket?.send(JSON.stringify({
      type: 'match_snapshot',
      protocol: 'happy-club.v1',
      room_code: roomCode,
      engine: {
        match_id: 'match-1',
        room_code: roomCode,
        host_subject_id: 'player-host',
        state: 'SCRAMBLE',
        round_number: 1,
        now_s: 1,
        state_ends_at: 4,
        current_round: { round_number: 1, safe_color: 'red', tile_grid: [['red','blue'],['green','yellow']], resolved: false },
        players: [
          { player_id: 'player-host', display_name: 'Host Player', x: 1, y: 1, score: 10, safe_rounds: 1, connected: true },
          { player_id: 'player-guest', display_name: 'Guest Player', x: 2, y: 2, score: 0, safe_rounds: 0, connected: true },
        ],
        result: null,
      },
      match: { room_code: roomCode, room_id: roomId, status: 'in_match', match_id: 'match-1', state: 'SCRAMBLE', round_number: 1, interrupted: false },
    }));
  };

  await page.route('**/api/happy-club/rooms', async (route) => {
    if (route.request().method() === 'POST') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          room_code: roomCode,
          room_id: roomId,
          host_player_id: 'player-host',
          status: 'lobby',
          player_count: 1,
          max_players: 10,
        }),
      });
      return;
    }
    await route.continue();
  });

  await page.route(`**/api/happy-club/rooms/${roomCode}`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        room_code: roomCode,
        room_id: roomId,
        host_player_id: 'player-host',
        status: matchStarted ? 'in_match' : 'lobby',
        player_count: 2,
        max_players: 10,
        you_are_member: true,
        players: [
          { player_id: 'player-host', display_name: 'Host Player', is_host: true, ready: roomReady, connected: true },
          { player_id: 'player-guest', display_name: 'Guest Player', is_host: false, ready: roomReady, connected: true },
        ],
      }),
    });
  });

  await page.route(`**/api/happy-club/rooms/${roomCode}/ready`, async (route) => {
    roomReady = true;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        room_code: roomCode,
        room_id: roomId,
        host_player_id: 'player-host',
        status: 'lobby',
        player_count: 2,
        max_players: 10,
        you_are_member: true,
        players: [
          { player_id: 'player-host', display_name: 'Host Player', is_host: true, ready: true, connected: true },
          { player_id: 'player-guest', display_name: 'Guest Player', is_host: false, ready: true, connected: true },
        ],
      }),
    });
  });

  await page.route(`**/api/happy-club/rooms/${roomCode}/start`, async (route) => {
    matchStarted = true;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        room_code: roomCode,
        room_id: roomId,
        match_id: 'match-1',
        status: 'in_match',
        state: 'COUNTDOWN',
        round_number: 1,
        player_count: 2,
      }),
    });
    setTimeout(sendMatchSnapshot, 50);
  });

  await page.route('**/api/happy-club/rooms/ticket', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ticket: 'happy-club-ticket',
        ws_url: '/api/happy-club/ws',
        player_id: 'player-host',
        room_id: roomId,
        room_code: roomCode,
        expires_at: Date.now() + 60000,
        protocol_version: 'happy-club.v1',
      }),
    });
  });

  await page.routeWebSocket('**/api/happy-club/ws', (socket) => {
    wsSocket = socket;
    socket.onMessage((raw) => {
      const msg = JSON.parse(String(raw)) as Record<string, unknown>;
      if (msg.type === 'join') {
        socket.send(JSON.stringify({
          type: 'connected',
          protocol: 'happy-club.v1',
          room_code: roomCode,
          room_id: roomId,
          player_id: 'player-host',
          room: {
            room_code: roomCode,
            room_id: roomId,
            host_player_id: 'player-host',
            status: matchStarted ? 'in_match' : 'lobby',
            match_id: matchStarted ? 'match-1' : null,
            players: [
              { player_id: 'player-host', display_name: 'Host Player', is_host: true, ready: true, connected: true },
              { player_id: 'player-guest', display_name: 'Guest Player', is_host: false, ready: true, connected: true },
            ],
          },
        }));
        if (matchStarted) sendMatchSnapshot();
      }
      if (msg.type === 'sync' && matchStarted) {
        sendMatchSnapshot();
      }
    });
  });

  await page.goto('/happy-club');
  await expect(page.getByRole('heading', { name: 'Happy Club' })).toBeVisible();
  await page.getByRole('button', { name: /create room|tạo phòng/i }).click();
  await expect(page).toHaveURL(new RegExp(`/happy-club/rooms/${roomCode}`));
  await expect(page.getByText(/Room code|Mã phòng/i).first()).toBeVisible();
  await expect(page.getByRole('main').getByText('Host Player')).toBeVisible();
  await expect(page.getByRole('main').getByText('Guest Player')).toBeVisible();

  await page.getByRole('button', { name: /ready|sẵn sàng/i }).click();
  await expect(page.getByText(/ready|sẵn sàng/i).first()).toBeVisible();

  await page.getByRole('button', { name: /start match|bắt đầu trận/i }).click();
  await expect(page.getByText(/SCRAMBLE|Di chuyển/i).first()).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText(/Safe color|Màu an toàn/i).first()).toBeVisible();
  await expect(page.getByText(/Scoreboard|Bảng điểm/i)).toBeVisible();
});
