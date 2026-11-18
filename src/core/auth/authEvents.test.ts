import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  emitAuthLoggedOut,
  emitAuthProfileUpdated,
  emitAuthSaveConflict,
  emitAuthSessionReady,
  onAuthLoggedOut,
  onAuthProfileUpdated,
  onAuthSaveConflict,
  onAuthSessionReady,
  resetAuthEventsForTests,
  type AuthSaveConflict,
  type CloudPlayer,
} from './authEvents';

const samplePlayer: CloudPlayer = {
  id: 'user-1',
  username: 'nova',
  email: 'nova@example.com',
  display_name: 'Nova',
  role: 'member',
};

describe('authEvents', () => {
  beforeEach(() => {
    resetAuthEventsForTests();
  });

  it('notifies onAuthSessionReady listeners and collects non-fatal sync warnings', async () => {
    const throwingListener = vi.fn(() => {
      throw new Error('sync exploded');
    });
    const warningListener = vi.fn(async () => ({
      syncWarning: 'Cloud sync unavailable',
      conflict: false,
    }));

    const unsub1 = onAuthSessionReady(throwingListener);
    const unsub2 = onAuthSessionReady(warningListener);

    const outcome = await emitAuthSessionReady(samplePlayer, 'jwt-123', { source: 'login' });

    expect(throwingListener).toHaveBeenCalledWith(samplePlayer, 'jwt-123', { source: 'login' });
    expect(warningListener).toHaveBeenCalledWith(samplePlayer, 'jwt-123', { source: 'login' });
    expect(outcome).toEqual({ syncWarning: 'Cloud sync unavailable' });

    unsub1();
    unsub2();

    const emptyOutcome = await emitAuthSessionReady(samplePlayer, 'jwt-123');
    expect(emptyOutcome).toEqual({});
  });

  it('notifies onAuthLoggedOut listeners and clears cached save conflicts', () => {
    const conflict: AuthSaveConflict<{ level: number }> = {
      accountId: 'user-1',
      guest: { level: 3 },
      cloud: { level: 5 },
      cloudRevision: 2,
    };
    const conflictListener = vi.fn();
    const logoutListener = vi.fn();

    const unsubConflict = onAuthSaveConflict(conflictListener);
    expect(conflictListener).toHaveBeenLastCalledWith(null);

    emitAuthSaveConflict(conflict);
    expect(conflictListener).toHaveBeenLastCalledWith(conflict);

    const unsubLogout = onAuthLoggedOut(logoutListener);
    emitAuthLoggedOut();

    expect(logoutListener).toHaveBeenCalledTimes(1);

    const lateConflictListener = vi.fn();
    const unsubLate = onAuthSaveConflict(lateConflictListener);
    expect(lateConflictListener).toHaveBeenCalledWith(null);

    unsubConflict();
    unsubLogout();
    unsubLate();
  });

  it('delivers profile updates without breaking other listeners', () => {
    const broken = vi.fn(() => {
      throw new Error('broken listener');
    });
    const healthy = vi.fn();

    const unsub1 = onAuthProfileUpdated(broken);
    const unsub2 = onAuthProfileUpdated(healthy);

    emitAuthProfileUpdated({ ...samplePlayer, display_name: 'Nova Two' });

    expect(healthy).toHaveBeenCalledWith({ ...samplePlayer, display_name: 'Nova Two' });
    unsub1();
    unsub2();
  });
});
