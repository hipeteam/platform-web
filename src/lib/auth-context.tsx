import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  api,
  getApiErrorMessage,
  refreshAuthSession,
  setAccessToken,
  type AuthSessionResponse,
} from '@/services/api';
import {
  connectCloudAccount,
  logoutCloudAccount,
  onAccountSessionReady,
  resumeCloudSave,
  setCloudPlayer,
  updateCloudProfile,
  type CloudPlayer,
} from '@/features/anima-arena/services/animaCloudSync';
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
    mustChangePassword: Boolean((player as CloudPlayer & { must_change_password?: boolean }).must_change_password),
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

async function loadCurrentPlayer(session?: AuthSessionResponse): Promise<CloudPlayer> {
  if (session?.player) return session.player;
  const { data } = await api.get<CloudPlayer>('/auth/me');
  return data;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');

  const clearSession = useCallback(() => {
    setAccessToken(null);
    logoutCloudAccount();
    setUser(null);
    setStatus('anonymous');
  }, []);

  const establishSession = useCallback(async (token: string, sessionPlayer?: CloudPlayer) => {
    setAccessToken(token);
    try {
      const player = await loadCurrentPlayer(sessionPlayer ? { player: sessionPlayer } : undefined);
      setCloudPlayer(player);
      const profile = profileFromPlayer(player);
      setUser(profile);
      setStatus('authenticated');
      return profile;
    } catch (error) {
      clearSession();
      throw error;
    }
  }, [clearSession]);

  useEffect(() => {
    let cancelled = false;
    removeLegacyAuthCaches();

    refreshAuthSession()
      .then(async (session) => {
        const player = await loadCurrentPlayer(session);
        if (cancelled) return;
        setCloudPlayer(player);
        setUser(profileFromPlayer(player));
        setStatus('authenticated');
      })
      .catch(() => {
        if (cancelled) return;
        setAccessToken(null);
        setUser(null);
        setStatus('anonymous');
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (status !== 'authenticated') return;
    void resumeCloudSave();
  }, [status]);

  useEffect(() => onAccountSessionReady((player) => {
    setCloudPlayer(player);
    setUser(profileFromPlayer(player));
    setStatus('authenticated');
  }), []);

  useEffect(() => {
    const handleUnauthorized = () => {
      setAccessToken(null);
      logoutCloudAccount();
      setUser(null);
      setStatus('anonymous');
    };
    const handleSessionRefreshed = (event: Event) => {
      const detail = (event as CustomEvent<{ player?: CloudPlayer }>).detail;
      if (!detail?.player) return;
      setCloudPlayer(detail.player);
      setUser(profileFromPlayer(detail.player));
      setStatus('authenticated');
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    window.addEventListener('auth:session-refreshed', handleSessionRefreshed);
    return () => {
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
      window.removeEventListener('auth:session-refreshed', handleSessionRefreshed);
    };
  }, []);

  const login = useCallback(async (usernameOrEmail: string, password: string, signal?: AbortSignal) => {
    const query = usernameOrEmail.trim().toLowerCase();
    try {
      const result = await connectCloudAccount({
        mode: 'login',
        username: query,
        email: query,
        displayName: query,
        password,
        signal,
      });
      if (!result.ok || !result.player) {
        return { success: false, message: result.message };
      }
      setUser(profileFromPlayer(result.player));
      setStatus('authenticated');
      const isEn = typeof localStorage !== 'undefined'
        && (localStorage.getItem('daylight-lang') || localStorage.getItem('app-lang')) === 'en';
      return {
        success: true,
        message: result.conflict
          ? (isEn ? 'Choose a save slot to enter the game.' : 'Chọn bản tiến trình để vào game.')
          : (isEn ? `Welcome back, ${result.player.display_name}!` : `Chào mừng trở lại, ${result.player.display_name}!`),
        ...(result.syncWarning ? { warning: result.syncWarning } : {}),
      };
    } catch (error) {
      const isEn = typeof localStorage !== 'undefined'
        && (localStorage.getItem('daylight-lang') || localStorage.getItem('app-lang')) === 'en';
      return {
        success: false,
        message: getApiErrorMessage(
          error,
          isEn ? 'Unable to sign in. Please try again.' : 'Không thể đăng nhập. Vui lòng thử lại.',
        ),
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
    const result = await connectCloudAccount({
      mode: 'register',
      username,
      email,
      displayName,
      password,
    });
    if (!result.ok || !result.player) return { success: false, message: result.message };

    setUser(profileFromPlayer(result.player));
    setStatus('authenticated');
    return {
      success: true,
      message: result.conflict
        ? 'Chọn bản tiến trình để vào game.'
        : `Tạo tài khoản thành công! Xin chào ${displayName}.`,
      ...(result.syncWarning ? { warning: result.syncWarning } : {}),
    };
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const saveProfile = useCallback(async (input: { displayName: string; email: string }) => {
    if (!user) return { success: false, message: 'Chưa đăng nhập.' };
    const checked = validateProfile(input);
    if (!checked.ok) return { success: false, message: checked.message };

    try {
      const player = await updateCloudProfile(checked.value);
      setCloudPlayer(player);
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
