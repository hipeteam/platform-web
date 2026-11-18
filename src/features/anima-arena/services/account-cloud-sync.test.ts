import { beforeEach, describe, expect, it, vi } from 'vitest';

const { post, get, put, patch, getAccessToken, setAccessToken } = vi.hoisted(() => {
  let token: string | null = null;
  return {
    post: vi.fn(),
    get: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    getAccessToken: vi.fn(() => token),
    setAccessToken: vi.fn((value: string | null) => { token = value; }),
  };
});

vi.mock('@/services/api', () => ({
  api: { post, get, put, patch },
  getAccessToken,
  setAccessToken,
  getApiErrorMessage: (error: { response?: { data?: { detail?: unknown } } }, fallback: string) => {
    const detail = error.response?.data?.detail;
    return typeof detail === 'string' && detail.trim() ? detail : fallback;
  },
}));

import { emitAuthLoggedOut, emitAuthProfileUpdated, emitAuthSessionReady } from '@/core/auth/authEvents';
import { getOrCreateGuestId } from '../guest-auth';
import { beastInventoryService, createStarterBeast, setInventoryCloudListener } from './beastInventoryService';
import {
  connectCloudAccount,
  getCloudPlayer,
  getCloudSyncWarning,
  hasPendingSaveConflict,
  logoutCloudAccount,
  resolveSaveConflict,
  updateCloudProfile,
} from './animaCloudSync';

const player = {
  id: 'srv-1',
  username: 'nova',
  email: 'nova@example.com',
  display_name: 'Nova',
};

describe('account cloud sync', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => { store.set(key, value); },
        removeItem: (key: string) => { store.delete(key); },
        clear: () => { store.clear(); },
      },
    });
    post.mockReset();
    get.mockReset();
    put.mockReset();
    patch.mockReset();
    setInventoryCloudListener(null);
    logoutCloudAccount();
    beastInventoryService.resetForTests();
  });

  it('does not schedule cloud sync for repeated writes of the same save value', () => {
    const listener = vi.fn();
    setInventoryCloudListener(listener);
    const resources = beastInventoryService.getResources();

    beastInventoryService.saveResources(resources);
    beastInventoryService.saveResources(resources);

    expect(listener).toHaveBeenCalledTimes(1);
    setInventoryCloudListener(null);
  });

  it('does not register a server account when the password is rejected', async () => {
    post.mockRejectedValueOnce({ response: { status: 401, data: { detail: 'Mật khẩu không đúng.' } } });

    const result = await connectCloudAccount({
      mode: 'login',
      username: 'nova',
      email: 'nova@example.com',
      displayName: 'Nova',
      password: 'secret12',
    });

    expect(result.ok).toBe(false);
    expect(result.message).toBe('Mật khẩu không đúng.');
    expect(post).toHaveBeenCalledTimes(1);
    expect(post.mock.calls[0][0]).toBe('/auth/login');
    expect(post.mock.calls[0][1]).toEqual({ username: 'nova', password: 'secret12' });
    expect(localStorage.getItem('anima_cloud_token')).toBeNull();
    expect(beastInventoryService.getActiveSlot()).toBe('guest');
  });

  it('does not fall back to a retired login route', async () => {
    post.mockRejectedValueOnce({ response: { status: 404, data: { detail: 'Not Found' } } });

    const result = await connectCloudAccount({
      mode: 'login',
      username: 'nova',
      email: 'nova@example.com',
      displayName: 'Nova',
      password: 'secret12',
    });

    expect(result.ok).toBe(false);
    expect(post).toHaveBeenCalledTimes(1);
    expect(post.mock.calls[0][0]).toBe('/auth/login');
  });

  it('keeps the authenticated session when save reconciliation fails', async () => {
    post.mockResolvedValueOnce({ data: { token: 'tok', player } });
    get.mockRejectedValueOnce({ response: { status: 502 } });

    const result = await connectCloudAccount({
      mode: 'login',
      username: player.username,
      email: player.email,
      displayName: player.display_name,
      password: 'secret12',
    });

    expect(result.ok).toBe(true);
    expect(result.player).toEqual(player);
    expect(result.syncWarning).toContain('chưa đồng bộ được tiến trình game');
    expect(getAccessToken()).toBe('tok');
    expect(JSON.parse(localStorage.getItem('anima_cloud_player') || '{}')).toEqual(player);
    expect(beastInventoryService.getActiveSlot()).toBe('guest');
  });

  it('keeps the guest save, name, and pvp id until the conflict is chosen', async () => {
    beastInventoryService.checkAndApplyFullDeployReset();
    const veteran = createStarterBeast('gale_falcon', 'Ưng');
    veteran.level = 12;
    beastInventoryService.saveBeasts([veteran]);
    const guest = beastInventoryService.exportSnapshot();
    const cloud = structuredClone(guest);
    cloud.resources.gold += 500;
    localStorage.setItem('anima_guest_bound_account', player.id);
    localStorage.setItem(`anima_save_choice::${player.id}`, 'account');
    post.mockResolvedValueOnce({ data: { token: 'tok', player } });
    get.mockResolvedValueOnce({ data: { revision: 4, snapshot: cloud, updated_at: '2026-11-06T00:00:00Z' } });

    const result = await connectCloudAccount({
      mode: 'login',
      username: player.username,
      email: player.email,
      displayName: player.display_name,
      password: 'secret12',
    });

    expect(result.conflict).toBe(true);
    expect(hasPendingSaveConflict()).toBe(true);
    expect(beastInventoryService.getActiveSlot()).toBe('guest');
    expect(beastInventoryService.getBeasts()[0]?.nickname).toBe('Ưng');
    expect(localStorage.getItem('anima_active_account_id')).toBeNull();
    expect(getOrCreateGuestId()).not.toBe(player.id);

    await resolveSaveConflict('account');

    expect(hasPendingSaveConflict()).toBe(false);
    expect(beastInventoryService.getActiveSlot()).toBe('user:srv-1');
    expect(getOrCreateGuestId()).toBe(player.id);
    expect(beastInventoryService.getResources().gold).toBe(cloud.resources.gold);
  });

  it('replaces a previous-season cloud save with the newbie snapshot', async () => {
    const guest = beastInventoryService.exportSnapshot();
    const oldCloud = structuredClone(guest);
    delete (oldCloud as { season?: string }).season;
    oldCloud.resources.gold = 90000;
    post.mockResolvedValueOnce({ data: { token: 'tok', player } });
    get.mockResolvedValueOnce({ data: { revision: 8, snapshot: oldCloud, updated_at: '2026-11-01T00:00:00Z' } });
    put.mockResolvedValueOnce({ data: { revision: 9 } });

    const result = await connectCloudAccount({
      mode: 'login',
      username: player.username,
      email: player.email,
      displayName: player.display_name,
      password: 'secret12',
    });

    expect(result.conflict).toBe(false);
    expect(put).toHaveBeenCalledTimes(1);
    expect(put.mock.calls[0][1].snapshot.season).toBe(guest.season);
    expect(put.mock.calls[0][1].base_revision).toBe(8);
    expect(beastInventoryService.getResources().gold).toBe(guest.resources.gold);
  });

  it('asks again for guest progress played after logout', async () => {
    const veteran = createStarterBeast('gale_falcon', 'Ưng');
    veteran.level = 9;
    beastInventoryService.saveBeasts([veteran]);
    const cloud = beastInventoryService.exportSnapshot();
    post.mockResolvedValue({ data: { token: 'tok', player } });
    get.mockResolvedValue({ data: { revision: 2, snapshot: cloud, updated_at: '2026-11-06T00:00:00Z' } });

    const first = await connectCloudAccount({
      mode: 'login',
      username: player.username,
      email: player.email,
      displayName: player.display_name,
      password: 'secret12',
    });
    expect(first.conflict).toBe(false);
    logoutCloudAccount();

    const played = createStarterBeast('ember_lizard', 'Lửa mới');
    played.level = 20;
    beastInventoryService.saveBeasts([played]);
    const again = await connectCloudAccount({
      mode: 'login',
      username: player.username,
      email: player.email,
      displayName: player.display_name,
      password: 'secret12',
    });

    expect(again.conflict).toBe(true);
    expect(beastInventoryService.getActiveSlot()).toBe('guest');
    expect(beastInventoryService.getBeasts()[0]?.nickname).toBe('Lửa mới');
    expect(localStorage.getItem('anima_active_account_id')).toBeNull();
  });

  it('writes a profile change onto the signed-in cloud session', async () => {
    setAccessToken('tok');
    patch.mockResolvedValueOnce({
      data: { ...player, display_name: 'Nova Hai', email: 'nova2@example.com' },
    });

    const updated = await updateCloudProfile({ displayName: 'Nova Hai', email: 'nova2@example.com' });

    expect(updated.display_name).toBe('Nova Hai');
    expect(patch.mock.calls[0]).toEqual([
      '/auth/profile',
      { display_name: 'Nova Hai', email: 'nova2@example.com' },
    ]);
    expect(JSON.parse(localStorage.getItem('anima_cloud_player') || '{}').email).toBe('nova2@example.com');
  });

  it('keeps platform session active with non-fatal warning when 401 occurs on /accounts/save after auth ready', async () => {
    setAccessToken('platform-tok');
    get.mockRejectedValueOnce({ response: { status: 401, data: { detail: 'Cloud save token rejected' } } });

    const outcome = await emitAuthSessionReady(player, 'platform-tok', { source: 'login' });

    expect(getAccessToken()).toBe('platform-tok');
    expect(getCloudPlayer()).toEqual(player);
    expect(outcome.syncWarning).toBe('Cloud save token rejected');
    expect(getCloudSyncWarning()).toBe('Cloud save token rejected');
    expect(beastInventoryService.getActiveSlot()).toBe('guest');
  });

  it('does not clear platform session when refresh cloud-save resume fails with 401', async () => {
    setAccessToken('refresh-tok');
    get.mockRejectedValueOnce({ response: { status: 401, data: { detail: 'Save expired' } } });

    const outcome = await emitAuthSessionReady(player, 'refresh-tok', { source: 'refresh' });

    expect(getAccessToken()).toBe('refresh-tok');
    expect(outcome.syncWarning).toBe('Save expired');
    expect(getCloudSyncWarning()).toBe('Save expired');
  });

  it('updates cached player on profile update event and clears cloud state on emitAuthLoggedOut', async () => {
    setAccessToken('platform-tok');
    get.mockResolvedValueOnce({ data: { revision: 1, snapshot: beastInventoryService.exportSnapshot() } });

    await emitAuthSessionReady(player, 'platform-tok', { source: 'login' });
    expect(beastInventoryService.getActiveSlot()).toBe('user:srv-1');

    emitAuthProfileUpdated({ ...player, display_name: 'Nova Updated' });
    expect(getCloudPlayer()?.display_name).toBe('Nova Updated');

    emitAuthLoggedOut();
    expect(getCloudPlayer()).toBeNull();
    expect(getCloudSyncWarning()).toBeNull();
    expect(beastInventoryService.getActiveSlot()).toBe('guest');
  });
});
