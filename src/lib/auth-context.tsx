import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import {
  connectCloudAccount,
  hasPendingSaveConflict,
  loginExistingCloud,
  logoutCloudAccount,
  updateCloudProfile,
  onAccountSessionReady,
  resumeCloudSave,
  type CloudPlayer,
} from '@/features/anima-arena/services/animaCloudSync';
import { validateProfile, validateRegistration } from '@/lib/account-policy';
import { getApiErrorMessage } from '@/services/api';
import { hashNewPassword, upgradedPasswordHash } from '@/lib/password-storage';

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  email: string;
  avatarUrl?: string;
  role: 'developer' | 'member' | 'admin';
  createdAt: string;
  lastLoginAt: string;
}

interface StoredAccount extends UserProfile {
  passwordHash: string;
}

export interface AuthContextType {
  user: UserProfile | null;
  isAuthenticated: boolean;
  login: (usernameOrEmail: string, password: string) => Promise<{ success: boolean; message: string }>;
  register: (data: {
    username: string;
    displayName: string;
    email: string;
    password: string;
  }) => Promise<{ success: boolean; message: string }>;
  logout: () => void;
  updateProfile: (updates: Partial<UserProfile>) => void;
  saveProfile: (input: { displayName: string; email: string }) => Promise<{ success: boolean; message: string }>;
}

const CURRENT_USER_KEY = 'devnexus_auth_current_user';
const ACCOUNTS_DB_KEY = 'devnexus_accounts_db';

function isRemovedDemoAccount(account: { id?: string; username?: string; email?: string } | null | undefined): boolean {
  if (!account) return false;
  return account.id === 'usr_demo_1997'
    || account.username?.toLowerCase() === 'demo'
    || account.email?.toLowerCase() === 'explorer@workspace.local';
}

function getAccountsDB(): StoredAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_DB_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const accounts = parsed.filter((account) => account && !isRemovedDemoAccount(account));
    if (accounts.length !== parsed.length) saveAccountsDB(accounts);
    return accounts;
  } catch {
    return [];
  }
}

function saveAccountsDB(accounts: StoredAccount[]): void {
  try {
    localStorage.setItem(ACCOUNTS_DB_KEY, JSON.stringify(accounts));
  } catch {
    // ignore
  }
}

function adoptCloudPlayer(player: CloudPlayer, seed?: Partial<StoredAccount>): UserProfile {
  const accounts = getAccountsDB();
  const existing = accounts.find(
    (acc) => acc.id === player.id || acc.username.toLowerCase() === player.username.toLowerCase()
  );
  const stored: StoredAccount = {
    id: player.id,
    username: player.username,
    displayName: player.display_name,
    email: player.email,
    avatarUrl: existing?.avatarUrl ?? seed?.avatarUrl,
    role: player.role ?? existing?.role ?? seed?.role ?? 'member',
    createdAt: existing?.createdAt ?? seed?.createdAt ?? new Date().toISOString(),
    lastLoginAt: new Date().toISOString(),
    passwordHash: existing?.passwordHash || seed?.passwordHash || '',
  };
  const next = accounts.filter(
    (acc) => acc.id !== existing?.id && acc.id !== player.id && acc.username.toLowerCase() !== player.username.toLowerCase()
  );
  next.push(stored);
  saveAccountsDB(next);
  return {
    id: stored.id,
    username: stored.username,
    displayName: stored.displayName,
    email: stored.email,
    avatarUrl: stored.avatarUrl,
    role: stored.role,
    createdAt: stored.createdAt,
    lastLoginAt: stored.lastLoginAt,
  };
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const raw = localStorage.getItem(CURRENT_USER_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (isRemovedDemoAccount(parsed)) {
          localStorage.removeItem(CURRENT_USER_KEY);
          return null;
        }
        return parsed;
      }
    } catch {
      // ignore
    }
    return null;
  });

  // Sync current user to localStorage
  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(CURRENT_USER_KEY);
      }
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    void resumeCloudSave();
  }, [user]);

  useEffect(() => onAccountSessionReady((player) => {
    setUser(adoptCloudPlayer(player));
  }), []);

  const login = useCallback(async (usernameOrEmail: string, password: string): Promise<{ success: boolean; message: string }> => {
    const query = usernameOrEmail.trim().toLowerCase();
    const accounts = getAccountsDB();
    const account = accounts.find(
      (acc) => acc.username.toLowerCase() === query || acc.email.toLowerCase() === query
    );

    if (!account) {
      try {
        const player = await loginExistingCloud(query, password);
        const imported = adoptCloudPlayer(player, {
          passwordHash: await hashNewPassword(password),
          role: player.role ?? 'member',
          createdAt: new Date().toISOString(),
        });
        setUser(imported);
        if (hasPendingSaveConflict()) {
          return { success: true, message: 'Chọn bản tiến trình để vào game.' };
        }
        return { success: true, message: `Chào mừng trở lại, ${player.display_name}! Tiến trình đã tải từ tài khoản.` };
      } catch (error) {
        const status = (error as { response?: { status?: number } }).response?.status;
        const fallback = status === 401
          ? 'Mật khẩu không đúng.'
          : status === 404
          ? 'Tài khoản không tồn tại. Vui lòng kiểm tra lại hoặc Đăng ký mới.'
          : 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra backend hoặc thử lại sau.';
        return { success: false, message: getApiErrorMessage(error, fallback) };
      }
    }

    // Bản ghi local có thể giữ hash cũ sau khi server đổi mật khẩu qua migration.
    // Backend mới là nguồn xác thực cuối cùng, vì vậy cache cũ không được chặn request đăng nhập.
    const cloud = await connectCloudAccount({
      mode: 'login',
      username: account.username,
      email: account.email,
      displayName: account.displayName,
      password,
    });
    if (!cloud.ok || !cloud.player) {
      return { success: false, message: cloud.message };
    }

    const upgraded = await upgradedPasswordHash(password, account.passwordHash);
    if (upgraded) {
      account.passwordHash = upgraded;
      saveAccountsDB(accounts.map((item) => (
        item.id === account.id ? { ...item, passwordHash: upgraded } : item
      )));
    }

    const updatedUser = adoptCloudPlayer(cloud.player, account);
    setUser(updatedUser);
    if (cloud.conflict) {
      return { success: true, message: 'Chọn bản tiến trình để vào game.' };
    }
    return { success: true, message: `Chào mừng trở lại, ${updatedUser.displayName}!` };
  }, []);

  const register = useCallback(
    async (data: {
      username: string;
      displayName: string;
      email: string;
      password: string;
    }): Promise<{ success: boolean; message: string }> => {
      const checked = validateRegistration(data);
      if (!checked.ok) return { success: false, message: checked.message };
      const { username, email, displayName, password } = checked.value;

      const accounts = getAccountsDB();
      if (accounts.some((acc) => acc.username.toLowerCase() === username)) {
        return { success: false, message: 'Tên đăng nhập này đã được sử dụng. Vui lòng chọn tên khác.' };
      }
      if (accounts.some((acc) => acc.email.toLowerCase() === email)) {
        return { success: false, message: 'Email này đã được đăng ký. Vui lòng đăng nhập.' };
      }

      const passwordHash = await hashNewPassword(password);
      const cloud = await connectCloudAccount({
        mode: 'register',
        username,
        email,
        displayName,
        password,
      });
      if (!cloud.ok || !cloud.player) {
        return { success: false, message: cloud.message };
      }

      const userProfile = adoptCloudPlayer(cloud.player, {
        passwordHash,
        role: cloud.player.role ?? 'member',
        createdAt: new Date().toISOString(),
      });
      setUser(userProfile);
      if (cloud.conflict) {
        return { success: true, message: 'Chọn bản tiến trình để vào game.' };
      }
      return { success: true, message: `Tạo tài khoản thành công! Xin chào ${displayName}.` };
    },
    []
  );

  const logout = useCallback(() => {
    logoutCloudAccount();
    setUser(null);
  }, []);

  const saveProfile = useCallback(async (input: { displayName: string; email: string }) => {
    if (!user) return { success: false, message: 'Chưa đăng nhập.' };
    const checked = validateProfile(input);
    if (!checked.ok) return { success: false, message: checked.message };
    const taken = getAccountsDB().some(
      (account) => account.id !== user.id && account.email.toLowerCase() === checked.value.email
    );
    if (taken) return { success: false, message: 'Email này đã được đăng ký. Vui lòng dùng email khác.' };
    try {
      const player = await updateCloudProfile(checked.value);
      setUser((prev) => {
        if (!prev) return null;
        const updated = { ...prev, displayName: player.display_name, email: player.email };
        const nextAccounts = getAccountsDB().map((account) => (
          account.id === prev.id ? { ...account, displayName: updated.displayName, email: updated.email } : account
        ));
        saveAccountsDB(nextAccounts);
        return updated;
      });
      return { success: true, message: 'Đã lưu hồ sơ thành công.' };
    } catch (error) {
      const isNetworkIssue = axios.isAxiosError(error) && (error.code === 'ECONNABORTED' || !error.response);
      if (isNetworkIssue) {
        setUser((prev) => {
          if (!prev) return null;
          const updated = { ...prev, displayName: checked.value.displayName, email: checked.value.email };
          const nextAccounts = getAccountsDB().map((account) => (
            account.id === prev.id ? { ...account, displayName: updated.displayName, email: updated.email } : account
          ));
          saveAccountsDB(nextAccounts);
          return updated;
        });
        return { success: true, message: 'Đã lưu hồ sơ cục bộ (Máy chủ backend đang ngoại tuyến, sẽ đồng bộ khi kết nối).' };
      }
      if (error instanceof Error && error.message.startsWith('Phiên đồng bộ')) {
        return { success: false, message: error.message };
      }
      return { success: false, message: getApiErrorMessage(error, 'Chưa lưu được hồ sơ. Thử lại sau.') };
    }
  }, [user]);

  const updateProfile = useCallback((updates: Partial<UserProfile>) => {
    setUser((prev) => {
      if (!prev) return null;
      const updated = { ...prev, ...updates };
      // Also sync to accounts DB
      const accounts = getAccountsDB();
      const nextAccounts = accounts.map((acc) => (acc.id === prev.id ? { ...acc, ...updates } : acc));
      saveAccountsDB(nextAccounts);
      return updated;
    });
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
      updateProfile,
      saveProfile,
    }),
    [user, login, register, logout, updateProfile, saveProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

const defaultAuthContext: AuthContextType = {
  user: null,
  isAuthenticated: false,
  login: async () => ({ success: false, message: 'Đang tải phiên...' }),
  register: async () => ({ success: false, message: 'Đang tải phiên...' }),
  logout: () => {},
  updateProfile: () => {},
  saveProfile: async () => ({ success: false, message: 'Đang tải phiên...' }),
};

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    return defaultAuthContext;
  }
  return context;
}
