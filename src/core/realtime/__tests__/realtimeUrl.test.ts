import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/services/api';
import {
  buildRealtimeWebSocketUrl,
  issueAndConnectRealtimeWs,
  issueRealtimeTicketAndUrl,
  resolveHttpApiUrl,
  resolveRealtimeWebSocketUrl,
  SocketEngine,
  RealtimeSocketEngine,
  useRealtimeSocket,
} from '../index';

describe('src/core/realtime unified URL & ticketed connection layer', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('re-exports SocketEngine, useRealtimeSocket, and URL helpers cleanly', () => {
    expect(SocketEngine).toBe(RealtimeSocketEngine);
    expect(typeof useRealtimeSocket).toBe('function');
    expect(typeof buildRealtimeWebSocketUrl).toBe('function');
    expect(typeof resolveRealtimeWebSocketUrl).toBe('function');
  });

  it('resolves Vercel -> Render cross-origin VITE_WS_HOST over VITE_API_URL cleanly', () => {
    // Explicit VITE_WS_HOST override (hostname only)
    expect(
      buildRealtimeWebSocketUrl(
        '/api/slither/ws/arena',
        { ticket: 'slither_tkt_1', player_name: 'Rồng Lửa' },
        {
          pageOrigin: 'https://hipppo.vercel.app',
          apiBaseUrl: 'https://devnexus-api.onrender.com/api',
          isDevelopment: false,
          wsHost: 'devnexus-ws.onrender.com',
        },
      ),
    ).toBe(
      'wss://devnexus-ws.onrender.com/api/slither/ws/arena?ticket=slither_tkt_1&player_name=R%E1%BB%93ng+L%E1%BB%ADa',
    );

    // Explicit VITE_WS_HOST with https:// scheme upgrades to wss://
    expect(
      buildRealtimeWebSocketUrl(
        '/api/anima-arena/ws/pvp/lobby',
        { ticket: 'anima_tkt_1' },
        {
          pageOrigin: 'https://hipppo.vercel.app',
          apiBaseUrl: 'https://devnexus-api.onrender.com/api',
          isDevelopment: false,
          wsHost: 'https://ws-relay.onrender.com/',
        },
      ),
    ).toBe('wss://ws-relay.onrender.com/api/anima-arena/ws/pvp/lobby?ticket=anima_tkt_1');

    // Without VITE_WS_HOST, falls back to VITE_API_URL origin in production
    expect(
      buildRealtimeWebSocketUrl(
        '/api/slither/ws/arena',
        { ticket: 'slither_tkt_2' },
        {
          pageOrigin: 'https://hipppo.vercel.app',
          apiBaseUrl: 'https://devnexus-api.onrender.com/api',
          isDevelopment: false,
        },
      ),
    ).toBe('wss://devnexus-api.onrender.com/api/slither/ws/arena?ticket=slither_tkt_2');
  });

  it('merges ticket query params cleanly without duplicating existing ?ticket= params', () => {
    expect(
      buildRealtimeWebSocketUrl(
        '/api/battle-pets/ws/pvp/lobby?ticket=signed_abc',
        { ticket: 'signed_abc', room: 'lobby' },
        {
          pageOrigin: 'https://hipppo.vercel.app',
          apiBaseUrl: 'https://devnexus-api.onrender.com/api',
          wsHost: 'wss://ws.onrender.com',
          isDevelopment: false,
        },
      ),
    ).toBe('wss://ws.onrender.com/api/battle-pets/ws/pvp/lobby?ticket=signed_abc&room=lobby');
  });

  it('reads import.meta.env VITE_WS_HOST and VITE_API_URL automatically when options are omitted', () => {
    vi.stubGlobal('window', { location: { origin: 'https://hipppo.vercel.app' } });
    vi.stubEnv('DEV', false);
    vi.stubEnv('VITE_API_URL', 'https://devnexus-api.onrender.com/api');
    vi.stubEnv('VITE_WS_HOST', 'realtime.onrender.com');

    expect(
      buildRealtimeWebSocketUrl('/api/slither/ws/vip_room', { ticket: 'tkt_env' }),
    ).toBe('wss://realtime.onrender.com/api/slither/ws/vip_room?ticket=tkt_env');

    expect(resolveHttpApiUrl('/slither/online')).toBe(
      'https://devnexus-api.onrender.com/api/slither/online',
    );
  });

  it('resolves HTTP API URLs consistently across dev proxy and cross-origin prod', () => {
    expect(
      resolveHttpApiUrl('/slither/online', { room: 'arena' }, {
        pageOrigin: 'http://localhost:3000',
        apiBaseUrl: '/api',
        isDevelopment: true,
      }),
    ).toBe('http://localhost:3000/api/slither/online?room=arena');

    expect(
      resolveHttpApiUrl('/api/anima-arena/pvp/leaderboard', { limit: 20 }, {
        pageOrigin: 'https://hipppo.vercel.app',
        apiBaseUrl: 'https://devnexus-api.onrender.com/api',
        isDevelopment: false,
      }),
    ).toBe('https://devnexus-api.onrender.com/api/anima-arena/pvp/leaderboard?limit=20');

    expect(
      resolveHttpApiUrl('/anima-arena/pvp/leaderboard', undefined, {
        pageOrigin: 'https://hipppo.vercel.app',
        apiBaseUrl: 'https://devnexus-api.onrender.com',
        isDevelopment: false,
      }),
    ).toBe('https://devnexus-api.onrender.com/api/anima-arena/pvp/leaderboard');
  });

  it('issues a signed ticket via api.post and connects WebSocket with merged ticket & WS host', async () => {
    const postSpy = vi.spyOn(api, 'post').mockResolvedValueOnce({
      data: {
        ticket: 'hmac_signed_slither_ticket',
        ws_url: '/api/slither/ws/arena',
        expires_at: 1799999999000,
        player_id: 'guest_99',
        skin_id: 'neon',
      },
    });

    const createdUrls: string[] = [];
    const fakeSocket = { readyState: 0 } as unknown as WebSocket;

    const { url, ticketData } = await issueRealtimeTicketAndUrl({
      ticketPath: '/slither/ticket',
      ticketBody: { room_id: 'arena', skin_id: 'neon', player_id: 'guest_99' },
      queryParams: { player_name: 'Tamer' },
      urlOptions: {
        pageOrigin: 'https://hipppo.vercel.app',
        apiBaseUrl: 'https://devnexus-api.onrender.com/api',
        wsHost: 'ws-relay.onrender.com',
        isDevelopment: false,
      },
    });

    expect(postSpy).toHaveBeenCalledWith(
      '/slither/ticket',
      { room_id: 'arena', skin_id: 'neon', player_id: 'guest_99' },
      { signal: undefined },
    );
    expect(url).toBe(
      'wss://ws-relay.onrender.com/api/slither/ws/arena?player_name=Tamer&ticket=hmac_signed_slither_ticket',
    );
    expect(ticketData.skin_id).toBe('neon');

    const conn = await issueAndConnectRealtimeWs({
      issueTicket: async () => ({
        ticket: 'hmac_pvp_ticket',
        ws_url: '/api/anima-arena/ws/pvp/lobby?ticket=hmac_pvp_ticket',
      }),
      urlOptions: {
        pageOrigin: 'https://hipppo.vercel.app',
        apiBaseUrl: 'https://devnexus-api.onrender.com/api',
        wsHost: 'ws-relay.onrender.com',
        isDevelopment: false,
      },
      createWebSocket: (wsUrl) => {
        createdUrls.push(wsUrl);
        return fakeSocket;
      },
    });

    expect(conn.socket).toBe(fakeSocket);
    expect(createdUrls).toEqual([
      'wss://ws-relay.onrender.com/api/anima-arena/ws/pvp/lobby?ticket=hmac_pvp_ticket',
    ]);
  });
});
