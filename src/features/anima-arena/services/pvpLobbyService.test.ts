import { describe, it, expect, beforeEach } from 'vitest';
import {
  clearPvpLobbyStore,
  upsertPresence,
  listLivePeers,
  resolveInviteTarget,
  saveChallenge,
  listPendingChallengesFor,
  findOutgoingChallenge,
  updateChallengeStatus,
  PRESENCE_TTL_MS,
  type PvpChallenge,
} from './pvpLobbyService';

describe('pvpLobbyService', () => {
  beforeEach(() => {
    clearPvpLobbyStore();
  });

  it('lists only other players, not another tab from the same guest', () => {
    const now = 1_000_000;
    upsertPresence({ sessionId: 's_me', guestId: 'guest_same', displayName: 'Tôi', rating: 1200, petName: 'Cáo', lastSeen: now });
    upsertPresence({ sessionId: 's_tab', guestId: 'guest_same', displayName: 'Tab 2', rating: 1200, petName: 'Rồng', lastSeen: now });
    upsertPresence({ sessionId: 's_other', guestId: 'guest_other', displayName: 'Bạn', rating: 1100, petName: 'Mèo', lastSeen: now });
    upsertPresence({ sessionId: 's_gone', guestId: 'other', displayName: 'Cũ', rating: 900, petName: 'Sên', lastSeen: now - PRESENCE_TTL_MS - 1 });

    const live = listLivePeers(now, 's_me', 'guest_same');
    expect(live).toHaveLength(1);
    expect(live[0].sessionId).toBe('s_other');
    expect(live[0].source).toBe('live');
  });

  it('resolves invite codes only against live peers', () => {
    const live = [
      { sessionId: 'pvp_abc', guestId: 'guest_1', displayName: 'Hiệp', rating: 1100, petName: 'Cáo', lastSeen: 1, source: 'live' as const },
    ];
    expect(resolveInviteTarget('pvp_abc', live, 'pvp_me')?.displayName).toBe('Hiệp');
    expect(resolveInviteTarget('Hiệp', live, 'pvp_me')?.sessionId).toBe('pvp_abc');
    expect(resolveInviteTarget('pvp_abc', live, 'pvp_abc')).toBeNull();
    expect(resolveInviteTarget('pvp_abc', live, 'pvp_other_tab', 'guest_1')).toBeNull();
    expect(resolveInviteTarget('offline_user', live, 'pvp_me')).toBeNull();
  });

  it('delivers pending invites to the target session', () => {
    const now = 2_000_000;
    const challenge: PvpChallenge = {
      id: 'ch_1',
      fromGuestId: 'host',
      fromSessionId: 's_host',
      fromName: 'Host',
      fromRating: 1300,
      toGuestId: 'guest',
      toSessionId: 's_guest',
      pet: { petId: 'p1', name: 'Cáo', element: 'fire', maxHp: 400, currentHp: 400, atk: 80, def: 40, spd: 70 },
      team: [{ petId: 'p1', name: 'Cáo', element: 'fire', maxHp: 400, currentHp: 400, atk: 80, def: 40, spd: 70 }],
      createdAt: now,
      status: 'pending',
    };
    saveChallenge(challenge);
    expect(listPendingChallengesFor('s_guest', now)).toHaveLength(1);
    expect(listPendingChallengesFor('s_host', now)).toHaveLength(0);
    expect(findOutgoingChallenge('s_host', now)?.id).toBe('ch_1');
    expect(findOutgoingChallenge('s_host', now)?.team).toHaveLength(1);
    updateChallengeStatus('ch_1', 'declined');
    expect(findOutgoingChallenge('s_host', now)).toBeNull();
  });
});
