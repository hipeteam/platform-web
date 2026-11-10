import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ANIMA_CLOUD_TOKEN_KEY,
  fetchFactionSurvivalTicket,
} from './faction-survival-ticket';
import { api } from '@/services/api';

vi.mock('@/services/api', () => ({
  api: {
    post: vi.fn(),
  },
}));

describe('fetchFactionSurvivalTicket', () => {
  let store: Map<string, string>;

  beforeEach(() => {
    store = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => { store.set(key, value); },
        removeItem: (key: string) => { store.delete(key); },
        clear: () => { store.clear(); },
      },
    });
    vi.clearAllMocks();
  });

  it('throws error when no Anima token is stored in localStorage', async () => {
    await expect(fetchFactionSurvivalTicket('room-test-1')).rejects.toThrow(
      'Authentication required'
    );
  });

  it('calls POST /realtime/games/faction-survival/ticket with Bearer header and returns response', async () => {
    store.set(ANIMA_CLOUD_TOKEN_KEY, 'mock_jwt_token_123');

    const mockResponse = {
      ticket: 'payload.signature',
      ws_url: '/api/realtime/ws',
      player_id: 'player_abc',
      room_id: 'room_xyz',
      expires_at: 1700000000000,
    };

    vi.mocked(api.post).mockResolvedValueOnce({ data: mockResponse });

    const result = await fetchFactionSurvivalTicket('room_xyz', 'VOLUNTEER_ZOMBIE');

    expect(api.post).toHaveBeenCalledWith(
      '/realtime/games/faction-survival/ticket',
      { room_id: 'room_xyz', preferred_role: 'VOLUNTEER_ZOMBIE' },
      { headers: { Authorization: 'Bearer mock_jwt_token_123' } }
    );
    expect(result).toEqual(mockResponse);
  });
});
