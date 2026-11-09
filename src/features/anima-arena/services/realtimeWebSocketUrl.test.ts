import { describe, expect, it } from 'vitest';
import { resolveRealtimeWebSocketUrl } from './realtimeWebSocketUrl';

describe('resolveRealtimeWebSocketUrl', () => {
  it('uses the Vite same-origin proxy during development', () => {
    expect(
      resolveRealtimeWebSocketUrl(
        '/api/battle-pets/ws/pvp/lobby',
        'http://localhost:3000',
        'https://api.example.com/api',
        true,
      ),
    ).toBe('ws://localhost:3000/api/battle-pets/ws/pvp/lobby');
  });

  it('routes relative production endpoints to the configured API host', () => {
    expect(
      resolveRealtimeWebSocketUrl(
        '/api/battle-pets/ws/pvp/lobby',
        'https://hipppo.vercel.app',
        'https://api.example.com/api',
        false,
      ),
    ).toBe('wss://api.example.com/api/battle-pets/ws/pvp/lobby');
  });

  it('upgrades absolute HTTPS WebSocket endpoints to WSS', () => {
    expect(
      resolveRealtimeWebSocketUrl(
        'https://api.example.com/api/battle-pets/ws/pvp/lobby',
        'https://hipppo.vercel.app',
        undefined,
        false,
      ),
    ).toBe('wss://api.example.com/api/battle-pets/ws/pvp/lobby');
  });

  it('rejects insecure WebSockets on HTTPS pages', () => {
    expect(() =>
      resolveRealtimeWebSocketUrl(
        'http://api.example.com/api/battle-pets/ws/pvp/lobby',
        'https://hipppo.vercel.app',
        undefined,
        false,
      ),
    ).toThrow('HTTPS pages require a secure WebSocket connection');
  });
});
