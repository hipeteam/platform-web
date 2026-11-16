import { api, getAccessToken, getApiErrorMessage, setAccessToken } from '@/services/api';
import { setActiveAccountGuestId } from '../guest-auth';
import {
  animaSnapshotsEqual,
  beastInventoryService,
  isCurrentSaveSeason,
  saveHasProgress,
  setInventoryCloudListener,
  type AnimaSaveSnapshot,
} from './beastInventoryService';

const PLAYER_KEY = 'anima_cloud_player';
const REVISION_PREFIX = 'anima_save_revision::';

export interface CloudPlayer {
  id: string;
  username: string;
  email: string;
  display_name: string;
  role?: 'admin' | 'developer' | 'member' | 'owner';
  must_change_password?: boolean;
  starter_claimed?: boolean;
  created_at?: string;
  last_login_at?: string;
}

export interface SaveConflict {
  accountId: string;
  guest: AnimaSaveSnapshot;
  cloud: AnimaSaveSnapshot;
  cloudRevision: number;
}

type ConflictListener = (conflict: SaveConflict | null) => void;
type SaveListener = () => void;
type SessionListener = (player: CloudPlayer) => void;

export interface CloudConnectResult {
  ok: boolean;
  message: string;
  conflict: boolean;
  syncWarning?: string;
  player?: CloudPlayer;
}

let pushTimer: number | null = null;
let pushInFlight = false;
let pushQueued = false;
let conflictListener: ConflictListener | null = null;
let saveListener: SaveListener | null = null;
let sessionListener: SessionListener | null = null;
let activeConflict: SaveConflict | null = null;

function slotFor(accountId: string): string {
  return `user:${accountId}`;
}

function readRevision(slot: string): number {
  try {
    return Number(localStorage.getItem(`${REVISION_PREFIX}${slot}`) || 0);
  } catch {
    return 0;
  }
}

function writeRevision(slot: string, revision: number): void {
  try {
    localStorage.setItem(`${REVISION_PREFIX}${slot}`, String(revision));
  } catch {
    // The next push will send the last known revision.
  }
}

async function readCloud(): Promise<{ revision: number; snapshot: AnimaSaveSnapshot | null }> {
  if (!getAccessToken()) return { revision: 0, snapshot: null };
  let data: { revision: number; snapshot: AnimaSaveSnapshot | null };
  try {
    ({ data } = await api.get<{ revision: number; snapshot: AnimaSaveSnapshot | null }>('/accounts/save'));
  } catch (error) {
    const status = (error as { response?: { status?: number } }).response?.status;
    if (status === 404) {
      ({ data } = await api.get<{ revision: number; snapshot: AnimaSaveSnapshot | null }>('/anima/accounts/save'));
    } else {
      throw error;
    }
  }
  return { revision: data.revision || 0, snapshot: data.snapshot };
}

async function writeCloud(snapshot: AnimaSaveSnapshot, baseRevision: number): Promise<number> {
  if (!getAccessToken()) throw new Error('Chưa có phiên đồng bộ.');
  let data: { revision: number };
  try {
    ({ data } = await api.put<{ revision: number }>('/accounts/save', {
      base_revision: baseRevision,
      snapshot,
    }));
  } catch (error) {
    const status = (error as { response?: { status?: number } }).response?.status;
    if (status === 404) {
      ({ data } = await api.put<{ revision: number }>('/anima/accounts/save', {
        base_revision: baseRevision,
        snapshot,
      }));
    } else {
      throw error;
    }
  }
  return data.revision;
}

function applyAccountSave(accountId: string, snapshot: AnimaSaveSnapshot, revision: number): void {
  const slot = slotFor(accountId);
  const previous = beastInventoryService.getActiveSlot();
  if (previous !== slot) beastInventoryService.switchSlot(slot);
  beastInventoryService.importSnapshot(snapshot);
  if (beastInventoryService.getActiveSlot() !== slot) beastInventoryService.switchSlot(slot);
  writeRevision(slot, revision);
  setActiveAccountGuestId(accountId);
  const player = getCloudPlayer();
  if (player && typeof player.starter_claimed === 'boolean') {
    beastInventoryService.markStarterClaimed(player.starter_claimed);
  }
  saveListener?.();
}

function storeCloudSession(token: string, player: CloudPlayer): void {
  setAccessToken(token);
  localStorage.removeItem('anima_cloud_token');
  localStorage.setItem(PLAYER_KEY, JSON.stringify(player));
  if (typeof player.starter_claimed === 'boolean') {
    beastInventoryService.markStarterClaimed(player.starter_claimed);
  }
}

export function setCloudPlayer(player: CloudPlayer): void {
  localStorage.setItem(PLAYER_KEY, JSON.stringify(player));
  if (typeof player.starter_claimed === 'boolean') {
    beastInventoryService.markStarterClaimed(player.starter_claimed);
  }
}

function discardCloudSession(): void {
  setAccessToken(null);
  localStorage.removeItem('anima_cloud_token');
  localStorage.removeItem(PLAYER_KEY);
  setActiveAccountGuestId(null);
  if (beastInventoryService.getActiveSlot() !== 'guest') {
    beastInventoryService.switchSlot('guest');
  }
}

export async function updateCloudProfile(input: { displayName: string; email: string }): Promise<CloudPlayer> {
  if (!getAccessToken()) throw new Error('Phiên đồng bộ đã hết. Đăng nhập lại rồi sửa hồ sơ.');
  const { data } = await api.patch<CloudPlayer>('/auth/profile', {
    display_name: input.displayName,
    email: input.email,
  });
  setCloudPlayer(data);
  return data;
}

export function getCloudPlayer(): CloudPlayer | null {
  try {
    const raw = localStorage.getItem(PLAYER_KEY);
    return raw ? JSON.parse(raw) as CloudPlayer : null;
  } catch {
    return null;
  }
}

export function onSaveConflict(listener: ConflictListener): () => void {
  conflictListener = listener;
  listener(activeConflict);
  return () => {
    if (conflictListener === listener) conflictListener = null;
  };
}

export function onAccountSaveApplied(listener: SaveListener): () => void {
  saveListener = listener;
  return () => {
    if (saveListener === listener) saveListener = null;
  };
}

export function onAccountSessionReady(listener: SessionListener): () => void {
  sessionListener = listener;
  return () => {
    if (sessionListener === listener) sessionListener = null;
  };
}

export function hasPendingSaveConflict(): boolean {
  return activeConflict !== null;
}

async function uploadSlot(accountId: string, snapshot: AnimaSaveSnapshot, baseRevision: number): Promise<void> {
  const revision = await writeCloud(snapshot, baseRevision);
  applyAccountSave(accountId, snapshot, revision);
  beastInventoryService.clearSlot('guest');
}

function dispatchWorkspaceSynced(workspaceId: number | null | undefined): void {
  if (
    workspaceId !== undefined
    && typeof window !== 'undefined'
    && typeof window.dispatchEvent === 'function'
    && typeof CustomEvent === 'function'
  ) {
    window.dispatchEvent(
      new CustomEvent('auth:workspace-synced', {
        detail: { workspaceId },
      }),
    );
  }
}

export async function loginExistingCloud(usernameOrEmail: string, password: string): Promise<CloudPlayer> {
  try {
    const response = await api.post<{ token?: string; access_token?: string; player: CloudPlayer; workspace_id?: number | null }>('/auth/login', {
      username: usernameOrEmail,
      password,
    });
    const token = response.data.access_token || response.data.token || '';
    storeCloudSession(token, response.data.player);
    dispatchWorkspaceSynced(response.data.workspace_id);
    await reconcileSave(response.data.player.id);
    return response.data.player;
  } catch (error) {
    discardCloudSession();
    throw error;
  }
}

function isEnglishLang(): boolean {
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem('daylight-lang') || localStorage.getItem('app-lang');
      return saved === 'en';
    }
  } catch {
    // Ignore storage access failures.
  }
  return false;
}

export async function connectCloudAccount(input: {
  mode: 'login' | 'register';
  username: string;
  password: string;
  email: string;
  displayName: string;
  signal?: AbortSignal;
}): Promise<CloudConnectResult> {
  try {
    const path = input.mode === 'register' ? '/auth/register' : '/auth/login';
    const body = input.mode === 'register'
      ? {
        username: input.username,
        email: input.email,
        display_name: input.displayName,
        password: input.password,
      }
      : { username: input.username, password: input.password };
    const response = await api.post<{ token?: string; access_token?: string; player: CloudPlayer; workspace_id?: number | null }>(path, body, { signal: input.signal });
    const token = response.data.access_token || response.data.token || '';
    storeCloudSession(token, response.data.player);
    dispatchWorkspaceSynced(response.data.workspace_id);
    try {
      const conflict = await reconcileSave(response.data.player.id);
      const isEn = isEnglishLang();
      return {
        ok: true,
        conflict,
        player: response.data.player,
        message: conflict
          ? (isEn ? 'Choose a save slot to enter the game.' : 'Chọn bản tiến trình để vào game.')
          : (isEn ? 'Cloud save linked to your account.' : 'Đã nối tiến trình với tài khoản.'),
      };
    } catch (error) {
      const isEn = isEnglishLang();
      activeConflict = null;
      conflictListener?.(null);
      setActiveAccountGuestId(null);
      if (beastInventoryService.getActiveSlot() !== 'guest') {
        beastInventoryService.switchSlot('guest');
      }
      return {
        ok: true,
        conflict: false,
        player: response.data.player,
        message: isEn ? 'Signed in successfully.' : 'Đã đăng nhập thành công.',
        syncWarning: getApiErrorMessage(
          error,
          isEn
            ? 'Signed in successfully, but failed to sync game progress. You can still continue using your account.'
            : 'Đăng nhập thành công nhưng chưa đồng bộ được tiến trình game. Bạn vẫn có thể tiếp tục sử dụng tài khoản.',
        ),
      };
    }
  } catch (error) {
    const isEn = isEnglishLang();
    discardCloudSession();
    return {
      ok: false,
      conflict: false,
      message: getApiErrorMessage(
        error,
        isEn
          ? 'Unable to reach the server. Session was not created.'
          : 'Chưa nối được máy chủ. Chưa tạo phiên đăng nhập.',
      ),
    };
  }
}

async function reconcileSave(accountId: string): Promise<boolean> {
  const remote = await readCloud();
  const accountSlot = slotFor(accountId);
  if (beastInventoryService.getActiveSlot() !== 'guest') {
    beastInventoryService.switchSlot('guest');
  }
  beastInventoryService.checkAndApplyFullDeployReset();
  const guest = beastInventoryService.exportSnapshot();

  if (beastInventoryService.getActiveSlot() !== accountSlot) {
    beastInventoryService.switchSlot(accountSlot);
  }
  beastInventoryService.checkAndApplyFullDeployReset();
  const accountSnapshot = beastInventoryService.exportSnapshot();

  if (!remote.revision || !remote.snapshot || !isCurrentSaveSeason(remote.snapshot)) {
    await uploadSlot(accountId, accountSnapshot, remote.revision || 0);
    activeConflict = null;
    conflictListener?.(null);
    return false;
  }

  const guestProgress = saveHasProgress(guest);

  if (guestProgress && !animaSnapshotsEqual(guest, remote.snapshot)) {
    activeConflict = { accountId, guest, cloud: remote.snapshot, cloudRevision: remote.revision };
    beastInventoryService.switchSlot('guest');
    conflictListener?.(activeConflict);
    return true;
  }

  applyAccountSave(accountId, remote.snapshot, remote.revision);
  activeConflict = null;
  conflictListener?.(null);
  return false;
}

export async function resolveSaveConflict(choice: 'account' | 'device'): Promise<void> {
  if (!activeConflict) return;
  const conflict = activeConflict;
  if (choice === 'device') {
    await uploadSlot(conflict.accountId, conflict.guest, conflict.cloudRevision);
  } else {
    applyAccountSave(conflict.accountId, conflict.cloud, conflict.cloudRevision);
    beastInventoryService.clearSlot('guest');
  }
  activeConflict = null;
  conflictListener?.(null);
  const player = getCloudPlayer();
  if (player) sessionListener?.(player);
}

export function logoutCloudAccount(): void {
  setAccessToken(null);
  localStorage.removeItem('anima_cloud_token');
  localStorage.removeItem(PLAYER_KEY);
  setActiveAccountGuestId(null);
  if (beastInventoryService.getActiveSlot() !== 'guest') {
    beastInventoryService.switchSlot('guest');
  }
  activeConflict = null;
  conflictListener?.(null);
  saveListener?.();
}

export async function resumeCloudSave(): Promise<void> {
  const player = getCloudPlayer();
  if (!player || !getAccessToken() || activeConflict) return;
  const slot = slotFor(player.id);
  if (beastInventoryService.getActiveSlot() !== slot) {
    beastInventoryService.switchSlot(slot);
  }
  beastInventoryService.checkAndApplyFullDeployReset();
  saveListener?.();
  try {
    const remote = await readCloud();
    if (!remote.snapshot || !isCurrentSaveSeason(remote.snapshot)) {
      await uploadSlot(player.id, beastInventoryService.exportSnapshot(), remote.revision);
      return;
    }
    if (remote.snapshot && remote.revision > readRevision(slot)) {
      applyAccountSave(player.id, remote.snapshot, remote.revision);
      return;
    }
    const local = beastInventoryService.exportSnapshot();
    if (remote.snapshot && !animaSnapshotsEqual(local, remote.snapshot)) {
      await pushActiveSave();
    }
  } catch {
    if (beastInventoryService.getActiveSlot() !== slotFor(player.id)) {
      beastInventoryService.switchSlot(slotFor(player.id));
    }
    saveListener?.();
  }
}

async function pushActiveSave(): Promise<void> {
  const player = getCloudPlayer();
  if (!player || activeConflict) return;
  const slot = slotFor(player.id);
  if (beastInventoryService.getActiveSlot() !== slot) return;
  if (pushInFlight) {
    pushQueued = true;
    return;
  }
  pushInFlight = true;
  try {
    const snapshot = beastInventoryService.exportSnapshot();
    const revision = await writeCloud(snapshot, readRevision(slot));
    writeRevision(slot, revision);
  } catch (error) {
    const status = (error as { response?: { status?: number; data?: { detail?: { revision?: number; snapshot?: AnimaSaveSnapshot } } } }).response;
    if (status?.status === 409 && status.data?.detail?.snapshot && typeof status.data.detail.revision === 'number') {
      applyAccountSave(player.id, status.data.detail.snapshot, status.data.detail.revision);
      return;
    }
    if (status?.status === 422) {
      try {
        const remote = await readCloud();
        if (remote.snapshot && isCurrentSaveSeason(remote.snapshot)) {
          applyAccountSave(player.id, remote.snapshot, remote.revision);
        }
      } catch {
        // The rejected save stays off the account.
      }
    }
  } finally {
    pushInFlight = false;
    if (pushQueued) {
      pushQueued = false;
      scheduleCloudPush();
    }
  }
}

function scheduleCloudPush(): void {
  if (typeof window === 'undefined') return;
  if (pushTimer) window.clearTimeout(pushTimer);
  pushTimer = window.setTimeout(() => {
    pushTimer = null;
    void pushActiveSave();
  }, 800);
}

setInventoryCloudListener(scheduleCloudPush);
