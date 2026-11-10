import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchFactionSurvivalTicket } from './faction-survival-ticket';

const { post, getAccessToken, setAccessToken } = vi.hoisted(() => {
  let token: string | null = null;
  return {
    post: vi.fn(),
    getAccessToken: vi.fn(() => token),
    setAccessToken: vi.fn((value: string | null) => { token = value; }),
  };
});

vi.mock('@/services/api', () => ({
  api: { post },
  getAccessToken,
  setAccessToken,
}));

describe('fetchFactionSurvivalTicket', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setAccessToken(null);
  });

  it('requires an active shared session', async () => {
    await expect(fetchFactionSurvivalTicket('room-test-1')).rejects.toThrow(
      'Authentication required'
    );
  });

  it('uses the shared API client to create a realtime ticket', async () => {
    setAccessToken('session-token');
    const mockResponse = {
      ticket: 'payload.signature',
      ws_url: '/api/realtime/ws',
      player_id: 'player_abc',
      room_id: 'room_xyz',
      expires_at: 1700000000000,
    };

    post.mockResolvedValueOnce({ data: mockResponse });

    const result = await fetchFactionSurvivalTicket('room_xyz', 'VOLUNTEER_ZOMBIE');

    expect(post).toHaveBeenCalledWith(
      '/realtime/games/faction-survival/ticket',
      { room_id: 'room_xyz', preferred_role: 'VOLUNTEER_ZOMBIE' }
    );
    expect(result).toEqual(mockResponse);
  });
});
