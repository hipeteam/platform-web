import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const roomId = 'room-realtime-e2e';
const nextRoomId = 'room-realtime-e2e-next';
const playerId = 'player-blue';

test('joins a realtime lobby, starts a match and renders server-authoritative state', async ({ page }) => {
  const clientMessages: Array<Record<string, unknown>> = [];
  let guestReady = false;
  let ticketRequests = 0;
  let socketConnections = 0;
  let closeFirstSocket: (() => void) | null = null;
  const muiWarnings: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'warning' && message.text().startsWith('MUI:')) {
      muiWarnings.push(message.text());
    }
  });

  await page.route('**/api/realtime/games/faction-survival/ticket', async (route) => {
    ticketRequests += 1;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ticket: 'e2e-ticket',
        ws_url: 'ws://127.0.0.1:3000/api/realtime/games/faction-survival/ws',
        player_id: playerId,
        room_id: roomId,
        expires_at: Date.now() + 60_000,
      }),
    });
  });
  await page.routeWebSocket('**/api/realtime/games/faction-survival/ws', (socket) => {
    socketConnections += 1;
    const connectionNumber = socketConnections;
    if (connectionNumber === 1) {
      closeFirstSocket = () => socket.close({ code: 1001, reason: 'Simulated network interruption' });
    }
    socket.onMessage((data) => {
      const message = JSON.parse(String(data)) as Record<string, unknown>;
      clientMessages.push(message);

      if (message.type === 'FS_JOIN') {
        const joinedRoomId = String(message.roomId ?? roomId);
        socket.send(JSON.stringify({
          protocol: 'v1',
          type: 'FS_ROOM_JOINED',
          roomId: joinedRoomId,
          playerId,
          hostPlayerId: playerId,
          isHost: true,
        }));
        socket.send(JSON.stringify({
          protocol: 'v1',
          type: 'FS_LOBBY_STATE',
          roomId: joinedRoomId,
          hostPlayerId: playerId,
          players: [
            { playerId, isReady: false },
            { playerId: 'player-red', isReady: guestReady },
          ],
          canStart: false,
        }));
        if (joinedRoomId === roomId && connectionNumber > 1) {
          socket.send(JSON.stringify({
            protocol: 'v1',
            type: 'FS_STATE_SNAPSHOT',
            roomId,
            serverTick: 10,
            sequenceNumber: 3,
            timestamp: new Date().toISOString(),
            matchTimeRemainingSec: 1190,
            isOvertime: false,
            status: 'ACTIVE',
            scores: { blue: 0, red: 0, zombieConversions: 0 },
            players: [
              {
                playerId,
                faction: 'BLUE',
                characterClass: 'WARRIOR',
                x: 333,
                y: 400,
                vx: 0,
                vy: 0,
                facing: 'right',
                hp: 1000,
                maxHp: 1000,
                infectionMeter: 0,
                isDowned: false,
                carriedFlag: null,
                isAlive: true,
                inGraveyardHabitat: false,
              },
            ],
            structures: [],
            flags: {
              blue: { faction: 'BLUE', state: 'AT_BASE', carrierPlayerId: null, x: 118, y: 510, baseX: 118, baseY: 510 },
              red: { faction: 'RED', state: 'AT_BASE', carrierPlayerId: null, x: 1482, y: 510, baseX: 1482, baseY: 510 },
            },
          }));
        }
      } else if (message.type === 'FS_SET_READY') {
        guestReady = true;
        socket.send(JSON.stringify({
          protocol: 'v1',
          type: 'FS_LOBBY_STATE',
          roomId,
          hostPlayerId: playerId,
          players: [
            { playerId, isReady: true },
            { playerId: 'player-red', isReady: guestReady },
          ],
          canStart: true,
        }));
      } else if (message.type === 'FS_START_MATCH') {
        socket.send(JSON.stringify({
          protocol: 'v1',
          type: 'FS_MATCH_EVENT',
          roomId,
          sequenceNumber: 1,
          timestamp: new Date().toISOString(),
          eventType: 'MATCH_START',
          payload: {},
        }));
        socket.send(JSON.stringify({
          protocol: 'v1',
          type: 'FS_STATE_SNAPSHOT',
          roomId,
          serverTick: 0,
          sequenceNumber: 2,
          timestamp: new Date().toISOString(),
          matchTimeRemainingSec: 1200,
          isOvertime: false,
          status: 'ACTIVE',
          scores: { blue: 0, red: 0, zombieConversions: 0 },
          players: [
            {
              playerId,
              faction: 'BLUE',
              characterClass: 'WARRIOR',
              x: 118,
              y: 510,
              vx: 0,
              vy: 0,
              facing: 'right',
              hp: 1000,
              maxHp: 1000,
              infectionMeter: 0,
              isDowned: false,
              carriedFlag: null,
              isAlive: true,
              inGraveyardHabitat: false,
            },
            {
              playerId: 'player-red',
              faction: 'RED',
              characterClass: 'RANGER',
              x: 1482,
              y: 510,
              vx: 0,
              vy: 0,
              facing: 'left',
              hp: 1000,
              maxHp: 1000,
              infectionMeter: 0,
              isDowned: false,
              carriedFlag: null,
              isAlive: true,
              inGraveyardHabitat: false,
            },
          ],
          structures: [
            { structureId: 'blue_castle_gate', structureType: 'GATE', ownerFaction: 'BLUE', currentHp: 2000, maxHp: 2000, isBreached: false },
            { structureId: 'red_castle_gate', structureType: 'GATE', ownerFaction: 'RED', currentHp: 2000, maxHp: 2000, isBreached: false },
          ],
          flags: {
            blue: { faction: 'BLUE', state: 'AT_BASE', carrierPlayerId: null, x: 118, y: 510, baseX: 118, baseY: 510 },
            red: { faction: 'RED', state: 'AT_BASE', carrierPlayerId: null, x: 1482, y: 510, baseX: 1482, baseY: 510 },
          },
        }));
      } else if (message.type === 'FS_ACTION_INTENT') {
        socket.send(JSON.stringify({
          protocol: 'v1',
          type: 'FS_ACTION_ACK',
          roomId,
          actionId: message.actionId,
          success: true,
        }));
      }
    });
  });

  const playerBlue = {
    id: 'player-blue',
    username: 'player-blue',
    display_name: 'Player Blue',
    email: 'player-blue@example.test',
    role: 'member',
    created_at: '2026-01-01T00:00:00.000Z',
    last_login_at: '2026-01-01T00:00:00.000Z',
    must_change_password: false,
  };
  await page.route('**/api/auth/refresh', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        access_token: 'e2e-test-token',
        token_type: 'bearer',
        expires_in: 3600,
        player: playerBlue,
      }),
    });
  });
  await page.route('**/api/auth/me', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(playerBlue),
    });
  });

  await page.goto('/games/faction-survival');
  await expect(page.getByLabel(/signed in|đã đăng nhập/i)).toBeVisible();
  await page.getByRole('button', { name: /practice with bots|luyện tập với bot/i }).click();
  await expect(page.locator('.fs-bot-setup')).toBeVisible();
  await expect(page.getByText(/does not create an online room|không tạo phòng online/i)).toBeVisible();
  await expect(page.getByRole('textbox', { name: /room code|mã phòng/i })).toHaveCount(0);
  await page.getByRole('button', { name: /play with friends|chơi cùng bạn/i }).click();
  expect(await page.locator('.fs-hero').evaluate((element) => getComputedStyle(element).backgroundImage))
    .toContain('sky-island-background.png');
  await expect(
    page.getByRole('list', { name: /three match factions|ba phe trong trận đấu/i })
      .locator('.fs-faction-strip__name-full')
  ).toHaveText(['Liên Minh Bình Minh', 'Đạo Quân Xác Sống', 'Giáo Đoàn Huyết Nguyệt']);
  await page.getByRole('textbox', { name: /room code|mã phòng/i }).fill(roomId);
  await page.getByRole('button', { name: /join room|vào phòng|connect to room|kết nối phòng/i }).click();
  await expect(page.getByRole('heading', { name: /lobby|sảnh chờ/i })).toBeVisible();
  await expect(page.getByText('player-red')).toBeVisible();
  await expect(page.getByRole('button', { name: new RegExp(`copy room code ${roomId}|sao chép mã phòng ${roomId}`, 'i') }).first()).toBeVisible();

  await page.getByRole('button', { name: /ready|sẵn sàng/i }).click();
  await expect(page.getByRole('button', { name: /start match|bắt đầu trận/i })).toBeEnabled();
  await page.getByRole('button', { name: /start match|bắt đầu trận/i }).click();

  await expect(page.getByRole('heading', { name: /match in progress|trận đấu/i })).toBeVisible();
  const game = page.getByTestId('faction-survival-game');
  await expect(game).toBeVisible({ timeout: 15_000 });
  await expect(game).toHaveAccessibleName(
    /Faction Survival Warfare 2D battlefield|Chiến trường 2D Faction Survival Warfare/i
  );
  await expect(game).toHaveAttribute('data-scene-status', 'ready', { timeout: 20_000 });
  await expect(page.locator('.fs-game-frame canvas')).toHaveCount(1);
  await expect(page.getByText('1000/1000 HP').first()).toBeVisible();
  await expect(page.getByRole('button', { name: /move up|di chuyển lên/i })).toBeVisible();
  if (test.info().project.name === 'mobile-320') {
    await expect(page.locator('nav')).not.toBeVisible();
    await expect(page.getByRole('link', { name: /game hub|trung tâm trò chơi|home|trang chủ/i })).toBeVisible();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const accessibility = await new AxeBuilder({ page }).include('main').analyze();
  expect(accessibility.violations).toEqual([]);

  await page.keyboard.down('KeyD');
  await expect.poll(() => clientMessages.some((message) => message.type === 'FS_INPUT_INTENT' && message.dx === 1)).toBe(true);
  await page.keyboard.up('KeyD');

  await page.getByRole('combobox', { name: /target|mục tiêu/i }).click();
  await page.getByRole('option', { name: /player-red/i }).click();
  await page.getByRole('button', { name: /attack opposing target|tấn công mục tiêu/i }).click();
  await expect(page.getByRole('alert')).toContainText(/server accepted|máy chủ đã nhận/i);
  await expect(page.getByText(/x 118 · y 510/i)).toBeAttached();
  await expect.poll(() => clientMessages.some(
    (message) => message.type === 'FS_ACTION_INTENT' && message.targetEntityId === 'player-red'
  )).toBe(true);
  await page.getByRole('button', { name: /heavy strike|trọng kích/i }).click();
  await expect.poll(() => clientMessages.some(
    (message) => message.type === 'FS_ACTION_INTENT' &&
      message.actionType === 'USE_SKILL' &&
      message.skillId === 'HEAVY_STRIKE' &&
      message.targetEntityId === 'player-red'
  )).toBe(true);

  if (test.info().project.name === 'mobile-320') {
    const moveLeft = page.getByRole('button', { name: /move left|di chuyển trái/i });
    await moveLeft.dispatchEvent('pointerdown');
    await expect.poll(() => clientMessages.some(
      (message) => message.type === 'FS_INPUT_INTENT' && message.dx === -1
    )).toBe(true);
    await moveLeft.dispatchEvent('pointerup');
  }

  closeFirstSocket?.();
  await expect(page.getByText(/connection lost|mất kết nối/i)).toBeVisible();
  await expect.poll(() => ticketRequests).toBeGreaterThan(1);
  await expect(page.getByText(/x 333 · y 400/i)).toBeAttached();
  await expect(page.getByText(/kết nối: đã kết nối|connection: connected/i)).toBeVisible();

  await page.locator('.fs-connection-status').getByRole('button', { name: /leave match|rời trận/i }).click();
  const roomCodeInput = page.getByRole('textbox', { name: /room code|mã phòng/i });
  await expect(roomCodeInput).toBeEnabled();
  await roomCodeInput.fill(nextRoomId);
  await page.getByRole('button', { name: /join room|vào phòng|connect to room|kết nối phòng/i }).click();
  await expect(page.getByRole('heading', { name: /lobby|sảnh chờ/i })).toBeVisible();
  await expect(page.getByRole('heading', { name: /match in progress|trận đấu/i })).toHaveCount(0);
  await expect(page.getByText(/x 333 · y 400/i)).toHaveCount(0);
  expect(muiWarnings).toEqual([]);
});
