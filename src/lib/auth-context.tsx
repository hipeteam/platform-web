import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';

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
}

const CURRENT_USER_KEY = 'devnexus_auth_current_user';
const ACCOUNTS_DB_KEY = 'devnexus_accounts_db';

// Simple deterministic hash for local client-side credentials
function hashPassword(pass: string): string {
  let hash = 0;
  for (let i = 0; i < pass.length; i++) {
    hash = (hash << 5) - hash + pass.charCodeAt(i);
    hash |= 0;
  }
  return `hash_${Math.abs(hash).toString(36)}_${pass.length}`;
}

const DEFAULT_DEMO_ACCOUNT: StoredAccount = {
  id: 'usr_demo_1997',
  username: 'demo',
  displayName: 'DevNexus Explorer',
  email: 'explorer@devnexus.local',
  role: 'developer',
  createdAt: new Date('2026-01-01').toISOString(),
  lastLoginAt: new Date().toISOString(),
  passwordHash: hashPassword('123456'),
};

function getAccountsDB(): StoredAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  // Initialize with demo account
  const initial = [DEFAULT_DEMO_ACCOUNT];
  try {
    localStorage.setItem(ACCOUNTS_DB_KEY, JSON.stringify(initial));
  } catch {
    // ignore
  }
  return initial;
}

function saveAccountsDB(accounts: StoredAccount[]): void {
  try {
    localStorage.setItem(ACCOUNTS_DB_KEY, JSON.stringify(accounts));
  } catch {
    // ignore
  }
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const raw = localStorage.getItem(CURRENT_USER_KEY);
      if (raw) {
        return JSON.parse(raw);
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

  const login = useCallback(async (usernameOrEmail: string, password: string): Promise<{ success: boolean; message: string }> => {
    const query = usernameOrEmail.trim().toLowerCase();
    const accounts = getAccountsDB();
    const account = accounts.find(
      (acc) => acc.username.toLowerCase() === query || acc.email.toLowerCase() === query
    );

    if (!account) {
      return { success: false, message: 'Tài khoản không tồn tại. Vui lòng kiểm tra lại hoặc Đăng ký mới.' };
    }

    const inputHash = hashPassword(password);
    if (account.passwordHash !== inputHash) {
      return { success: false, message: 'Mật khẩu không chính xác.' };
    }

    const updatedUser: UserProfile = {
      id: account.id,
      username: account.username,
      displayName: account.displayName,
      email: account.email,
      avatarUrl: account.avatarUrl,
      role: account.role,
      createdAt: account.createdAt,
      lastLoginAt: new Date().toISOString(),
    };

    // Update lastLoginAt in DB
    const updatedAccounts = accounts.map((acc) => (acc.id === account.id ? { ...acc, lastLoginAt: updatedUser.lastLoginAt } : acc));
    saveAccountsDB(updatedAccounts);

    setUser(updatedUser);
    return { success: true, message: `Chào mừng trở lại, ${updatedUser.displayName}!` };
  }, []);

  const register = useCallback(
    async (data: {
      username: string;
      displayName: string;
      email: string;
      password: string;
    }): Promise<{ success: boolean; message: string }> => {
      const username = data.username.trim().toLowerCase();
      const email = data.email.trim().toLowerCase();
      const displayName = data.displayName.trim() || username;

      if (!username || username.length < 3) {
        return { success: false, message: 'Tên đăng nhập phải có ít nhất 3 ký tự.' };
      }
      if (!email || !email.includes('@')) {
        return { success: false, message: 'Địa chỉ email không hợp lệ.' };
      }
      if (!data.password || data.password.length < 6) {
        return { success: false, message: 'Mật khẩu phải có tối thiểu 6 ký tự.' };
      }

      const accounts = getAccountsDB();
      if (accounts.some((acc) => acc.username.toLowerCase() === username)) {
        return { success: false, message: 'Tên đăng nhập này đã được sử dụng. Vui lòng chọn tên khác.' };
      }
      if (accounts.some((acc) => acc.email.toLowerCase() === email)) {
        return { success: false, message: 'Email này đã được đăng ký. Vui lòng đăng nhập.' };
      }

      const newAccount: StoredAccount = {
        id: `usr_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 6)}`,
        username,
        displayName,
        email,
        role: 'member',
        createdAt: new Date().toISOString(),
        lastLoginAt: new Date().toISOString(),
        passwordHash: hashPassword(data.password),
      };

      accounts.push(newAccount);
      saveAccountsDB(accounts);

      const userProfile: UserProfile = {
        id: newAccount.id,
        username: newAccount.username,
        displayName: newAccount.displayName,
        email: newAccount.email,
        role: newAccount.role,
        createdAt: newAccount.createdAt,
        lastLoginAt: newAccount.lastLoginAt,
      };

      setUser(userProfile);
      return { success: true, message: `Tạo tài khoản thành công! Xin chào ${displayName}.` };
    },
    []
  );

  const logout = useCallback(() => {
    setUser(null);
  }, []);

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
    }),
    [user, login, register, logout, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
