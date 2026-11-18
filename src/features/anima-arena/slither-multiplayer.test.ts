import { afterEach, describe, it, expect, vi } from 'vitest';
import { api } from '@/services/api';
import {
  buildSlitherWebSocketUrl,
  fetchSlitherOnlineStatus,
  issueSlitherTicketAndWsUrl,
  requestSlitherTicket,
  sanitizeSlitherRoomId,
} from './services/slitherRealtimeService';

describe('Slither Arena Realtime Multiplayer Engine', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('correctly calculates dead reckoning forward position for remote snakes', () => {
    const startX = 500;
    const startY = 500;
    const speed = 3.6; // BASE_SPEED
    const dt = 1 / 60; // 60 FPS frame (approx 0.01667s)
    const angle = 0; // Moving directly East (right)
    const step = speed * (dt * 60);

    const targetX = startX + Math.cos(angle) * step;
    const targetY = startY + Math.sin(angle) * step;

    expect(targetX).toBeCloseTo(503.6, 1);
    expect(targetY).toBeCloseTo(500, 1);
  });

  it('filters out eaten food pellet IDs cleanly on network sync', () => {
    const existingFoods = [
      { id: 101, x: 200, y: 300, radius: 4, color: '#f87171', value: 1 },
      { id: 102, x: 220, y: 310, radius: 4, color: '#fbbf24', value: 2 },
      { id: 103, x: 240, y: 320, radius: 4, color: '#34d399', value: 1 },
    ];

    const remoteEatenFoodIds = [102];
    const eatenSet = new Set(remoteEatenFoodIds);
    const updatedFoods = existingFoods.filter((f) => !eatenSet.has(f.id));

    expect(updatedFoods).toHaveLength(2);
    expect(updatedFoods.map((f) => f.id)).toEqual([101, 103]);
  });

  it('determines off-screen compass direction and distance in meters to teammate', () => {
    const camX = 1000;
    const camY = 1000;
    const friendX = 1700; // 700 units East
    const friendY = 1000;

    const dx = friendX - camX;
    const dy = friendY - camY;
    const angle = Math.atan2(dy, dx);
    const distWorld = Math.hypot(dx, dy);
    const distMeters = Math.max(1, Math.round(distWorld / 35));

    expect(angle).toBeCloseTo(0, 2); // Directly right
    expect(distMeters).toBe(20); // 700 / 35 = 20 meters
  });

  it('sanitizes room IDs and queries /slither/online via shared api service', async () => {
    expect(sanitizeSlitherRoomId('  Battle Room! 1 ')).toBe('battle_room__1');
    expect(sanitizeSlitherRoomId('')).toBe('lobby');

    const getSpy = vi.spyOn(api, 'get').mockResolvedValueOnce({
      data: { status: 'online', default_arena_count: 3, total_online: 5 },
    });
    const status = await fetchSlitherOnlineStatus();
    expect(getSpy).toHaveBeenCalledWith('/slither/online');
    expect(status?.total_online).toBe(5);

    vi.spyOn(api, 'get').mockRejectedValueOnce(new Error('Network Error'));
    expect(await fetchSlitherOnlineStatus()).toBeNull();
  });

  it('requests /slither/ticket binding skin_id (with guest player_id when unauthenticated) and resolves WS URL via VITE_WS_HOST', async () => {
    const postSpy = vi
      .spyOn(api, 'post')
      .mockResolvedValueOnce({
        data: {
          ticket: 'slither_guest_ticket_1',
          ws_url: '/api/slither/ws/battle_room_1',
          expires_at: 1800000000000,
          player_id: 'p_test_123',
          skin_id: 'vietnam',
        },
      })
      .mockResolvedValueOnce({
        data: {
          ticket: 'slither_auth_ticket_2',
          ws_url: '/api/slither/ws/arena',
          expires_at: 1800000000000,
          player_id: 'user_42',
          skin_id: 'neon',
        },
      });

    // Guest flow passes player_id + skin_id
    const guestResult = await issueSlitherTicketAndWsUrl({
      roomId: 'battle_room_1',
      skinId: 'vietnam',
      playerId: 'p_test_123',
      playerName: 'Chiến Xà Vô Địch 🐍',
      isAuthenticated: false,
      urlOptions: {
        pageOrigin: 'https://hipppo.vercel.app',
        apiBaseUrl: 'https://devnexus-api.onrender.com/api',
        wsHost: 'devnexus-ws.onrender.com',
        isDevelopment: false,
      },
    });

    expect(postSpy).toHaveBeenNthCalledWith(
      1,
      '/slither/ticket',
      {
        room_id: 'battle_room_1',
        skin_id: 'vietnam',
        player_id: 'p_test_123',
      },
      { signal: undefined },
    );
    expect(guestResult.ticketData.skin_id).toBe('vietnam');
    expect(guestResult.url).toBe(
      `wss://devnexus-ws.onrender.com/api/slither/ws/battle_room_1?player_name=${encodeURIComponent('Chiến Xà Vô Địch 🐍').replace(/%20/g, '+')}&ticket=slither_guest_ticket_1`,
    );

    // Authenticated flow binds Bearer session on backend, passing room_id + skin_id without guest player_id
    const authTicket = await requestSlitherTicket({
      roomId: 'arena',
      skinId: 'neon',
      playerId: 'p_ignored',
      isAuthenticated: true,
    });

    expect(postSpy).toHaveBeenNthCalledWith(
      2,
      '/slither/ticket',
      {
        room_id: 'arena',
        skin_id: 'neon',
      },
      { signal: undefined },
    );
    expect(authTicket.player_id).toBe('user_42');

    // Without VITE_WS_HOST, resolves cleanly against VITE_API_URL
    const apiOriginWs = buildSlitherWebSocketUrl({
      ticketResponse: authTicket,
      roomId: 'arena',
      playerName: 'Viper',
      urlOptions: {
        pageOrigin: 'https://hipppo.vercel.app',
        apiBaseUrl: 'https://devnexus-api.onrender.com/api',
        isDevelopment: false,
      },
    });
    expect(apiOriginWs).toBe(
      'wss://devnexus-api.onrender.com/api/slither/ws/arena?ticket=slither_auth_ticket_2&player_name=Viper',
    );
  });
});
