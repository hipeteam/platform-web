import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  api,
  clearClaims,
  getAccessToken,
  getApiErrorMessage,
  getAuthLoginErrorMessage,
  refreshAuthSession,
  scopesForRoles,
  setAccessToken,
  setClaims,
  type AuthSessionResponse,
} from '@/services/api';
import {
  emitAuthLoggedOut,
  emitAuthProfileUpdated,
  emitAuthSessionReady,
  type AuthSessionSyncOutcome,
  type CloudPlayer,
} from '@/core/auth/authEvents';
import { validateProfile, validateRegistration } from '@/lib/account-policy';

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  email: string;
  avatarUrl?: string;
  role: 'developer' | 'member' | 'admin' | 'owner';
  createdAt: string;
  lastLoginAt: string;
  mustChangePassword: boolean;
  isAdmin: boolean;
}

export type AuthStatus = 'loading' | 'anonymous' | 'authenticated';

export interface AuthContextType {
  user: UserProfile | null;
  isAuthenticated: boolean;
  status: AuthStatus;
  login: (usernameOrEmail: string, password: string, signal?: AbortSignal) => Promise<{ success: boolean; message: string; warning?: string }>;
  register: (data: {
    username: string;
    displayName: string;
    email: string;
    password: string;
  }) => Promise<{ success: boolean; message: string; warning?: string }>;
  establishSession: (token: string, sessionPlayer?: CloudPlayer) => Promise<UserProfile>;
  clearSession: () => void;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => void;
  saveProfile: (input: { displayName: string; email: string }) => Promise<{ success: boolean; message: string }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AUTH_SYNC_GRACE_MS = 3_000;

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

function profileFromPlayer(player: CloudPlayer): UserProfile {
  const role = (player.role ?? 'member') as UserProfile['role'];
  return {
    id: player.id,
    username: player.username,
    displayName: player.display_name,
    email: player.email,
    role,
    createdAt: player.created_at ?? new Date().toISOString(),
    lastLoginAt: player.last_login_at ?? new Date().toISOString(),
    mustChangePassword: Boolean(player.must_change_password),
    isAdmin: role === 'admin' || role === 'owner',
  };
}

function removeLegacyAuthCaches(): void {
  try {
    localStorage.removeItem('devnexus_auth_current_user');
    localStorage.removeItem('devnexus_accounts_db');
  } catch {
    // Authentication is still verified by the backend if browser storage is unavailable.
  }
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

async function loadCurrentPlayer(session?: AuthSessionResponse): Promise<CloudPlayer> {
  if (session?.player) return session.player;
  const { data } = await api.get<CloudPlayer>('/auth/me');
  return data;
}

async function emitSessionReadyWithGrace(
  player: CloudPlayer,
  token: string,
  source: 'login' | 'register',
): Promise<AuthSessionSyncOutcome> {
  let timerId: ReturnType<typeof globalThis.setTimeout> | undefined;
  const syncPromise = emitAuthSessionReady(player, token, { source });
  const timeoutPromise = new Promise<AuthSessionSyncOutcome>((resolve) => {
    timerId = globalThis.setTimeout(() => resolve({}), AUTH_SYNC_GRACE_MS);
  });
  try {
    return await Promise.race([syncPromise, timeoutPromise]);
  } finally {
    if (timerId !== undefined) {
      globalThis.clearTimeout(timerId);
    }
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');
  const lastEmittedTokenRef = useRef<string | null>(null);

  const notifySessionReady = useCallback(
    (player: CloudPlayer, token: string | null, source: 'refresh' | 'establish') => {
      if (token && lastEmittedTokenRef.current === token) return;
      lastEmittedTokenRef.current = token;
      void emitAuthSessionReady(player, token, { source });
    },
    [],
  );

  const clearSession = useCallback(() => {
    lastEmittedTokenRef.current = null;
    setAccessToken(null);
    clearClaims();
    emitAuthLoggedOut();
    setUser(null);
    setStatus('anonymous');
  }, []);

  const establishSession = useCallback(async (token: string, sessionPlayer?: CloudPlayer) => {
    setAccessToken(token);
    try {
      const player = await loadCurrentPlayer(sessionPlayer ? { player: sessionPlayer } : undefined);
      const profile = profileFromPlayer(player);
      setUser(profile);
      if (player.role) setClaims([player.role], scopesForRoles([player.role]));
      setStatus('authenticated');
      notifySessionReady(player, token, 'establish');
      return profile;
    } catch (error) {
      clearSession();
      throw error;
    }
  }, [clearSession, notifySessionReady]);

  useEffect(() => {
    let cancelled = false;
    removeLegacyAuthCaches();

    refreshAuthSession()
      .then(async (session) => {
        const token = session.access_token || session.token || getAccessToken();
        const player = await loadCurrentPlayer(session);
        if (cancelled) return;
        setUser(profileFromPlayer(player));
        setStatus('authenticated');
        notifySessionReady(player, token, 'refresh');
      })
      .catch(() => {
        if (cancelled) return;
        lastEmittedTokenRef.current = null;
        setAccessToken(null);
        setUser(null);
        setStatus('anonymous');
      });

    return () => {
      cancelled = true;
    };
  }, [notifySessionReady]);

  useEffect(() => {
    const handleUnauthorized = () => {
      lastEmittedTokenRef.current = null;
      setAccessToken(null);
      emitAuthLoggedOut();
      setUser(null);
      setStatus('anonymous');
    };
    const handleSessionRefreshed = (event: Event) => {
      const detail = (event as CustomEvent<{ token?: string; player?: CloudPlayer }>).detail;
      if (!detail?.player) return;
      const token = detail.token ?? getAccessToken();
      setUser(profileFromPlayer(detail.player));
      setStatus('authenticated');
      notifySessionReady(detail.player, token, 'refresh');
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    window.addEventListener('auth:session-refreshed', handleSessionRefreshed);
    return () => {
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
      window.removeEventListener('auth:session-refreshed', handleSessionRefreshed);
    };
  }, [notifySessionReady]);

  const login = useCallback(async (usernameOrEmail: string, password: string, signal?: AbortSignal) => {
    const query = usernameOrEmail.trim().toLowerCase();
    const isEn = isEnglishLang();
    try {
      const { data } = await api.post<AuthSessionResponse>(
        '/auth/login',
        { username: query, password },
        { signal },
      );
      const token = data.access_token || data.token;
      if (!token) {
        throw new Error('Authentication response did not include an access token');
      }
      setAccessToken(token);
      const player = await loadCurrentPlayer(data);
      lastEmittedTokenRef.current = token;
      setUser(profileFromPlayer(player));
      if (player.role) setClaims([player.role], scopesForRoles([player.role]));
      setStatus('authenticated');
      dispatchWorkspaceSynced(data.workspace_id);

      const syncResult = await emitSessionReadyWithGrace(player, token, 'login');
      return {
        success: true,
        message: syncResult.conflict
          ? (isEn ? 'Choose a save slot to enter the game.' : 'Chọn bản tiến trình để vào game.')
          : (isEn ? `Welcome back, ${player.display_name}!` : `Chào mừng trở lại, ${player.display_name}!`),
        ...(syncResult.syncWarning ? { warning: syncResult.syncWarning } : {}),
      };
    } catch (error) {
      setAccessToken(null);
      return {
        success: false,
        message: getAuthLoginErrorMessage(error, isEn ? 'en' : 'vi'),
      };
    }
  }, []);

  const register = useCallback(async (data: {
    username: string;
    displayName: string;
    email: string;
    password: string;
  }) => {
    const checked = validateRegistration(data);
    if (!checked.ok) return { success: false, message: checked.message };

    const { username, email, displayName, password } = checked.value;
    const isEn = isEnglishLang();
    try {
      const { data: session } = await api.post<AuthSessionResponse>('/auth/register', {
        username,
        email,
        display_name: displayName,
        password,
      });
      const token = session.access_token || session.token;
      if (!token) {
        throw new Error('Authentication response did not include an access token');
      }
      setAccessToken(token);
      const player = await loadCurrentPlayer(session);
      lastEmittedTokenRef.current = token;
      setUser(profileFromPlayer(player));
      if (player.role) setClaims([player.role], scopesForRoles([player.role]));
      setStatus('authenticated');
      dispatchWorkspaceSynced(session.workspace_id);

      const syncResult = await emitSessionReadyWithGrace(player, token, 'register');
      return {
        success: true,
        message: syncResult.conflict
          ? (isEn ? 'Choose a save slot to enter the game.' : 'Chọn bản tiến trình để vào game.')
          : (isEn ? `Account created! Welcome ${displayName}.` : `Tạo tài khoản thành công! Xin chào ${displayName}.`),
        ...(syncResult.syncWarning ? { warning: syncResult.syncWarning } : {}),
      };
    } catch (error) {
      setAccessToken(null);
      return {
        success: false,
        message: getApiErrorMessage(
          error,
          isEn ? 'Unable to create account. Please try again.' : 'Chưa thể tạo tài khoản. Vui lòng thử lại.',
        ),
      };
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Clear local session state even if server-side revocation fails.
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const saveProfile = useCallback(async (input: { displayName: string; email: string }) => {
    if (!user) return { success: false, message: 'Chưa đăng nhập.' };
    const checked = validateProfile(input);
    if (!checked.ok) return { success: false, message: checked.message };

    try {
      const { data: player } = await api.patch<CloudPlayer>('/auth/profile', {
        display_name: checked.value.displayName,
        email: checked.value.email,
      });
      emitAuthProfileUpdated(player);
      setUser((previous) => previous ? {
        ...previous,
        displayName: player.display_name,
        email: player.email,
      } : null);
      return { success: true, message: 'Đã lưu hồ sơ thành công.' };
    } catch (error) {
      return {
        success: false,
        message: getApiErrorMessage(error, 'Chưa lưu được hồ sơ. Thử lại sau.'),
      };
    }
  }, [user]);

  const updateProfile = useCallback((updates: Partial<UserProfile>) => {
    setUser((previous) => previous ? { ...previous, ...updates } : null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: status === 'authenticated',
      status,
      login,
      register,
      establishSession,
      clearSession,
      logout,
      updateProfile,
      saveProfile,
    }),
    [user, status, login, register, establishSession, clearSession, logout, updateProfile, saveProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
