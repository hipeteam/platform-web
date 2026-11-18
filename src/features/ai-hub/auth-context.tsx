import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getAccessToken } from '@/services/api';
import { useAuth } from '@/lib/auth-context';
import { onAuthLoggedOut, onAuthSessionReady, type CloudPlayer } from '@/core/auth/authEvents';
import { isAiHubAdminIdentity } from './auth';
import type { AiHubIdentity } from './types';

type AiHubAuthStatus = 'loading' | 'anonymous' | 'authenticated';

interface AiHubAuthContextValue {
  token: string | null;
  identity: AiHubIdentity | null;
  status: AiHubAuthStatus;
  isAuthenticated: boolean;
  isAdmin: boolean;
  establishSession: (token: string, expiresIn?: number, player?: CloudPlayer) => Promise<void>;
  establishSessionFromGame: () => Promise<void>;
  clearToken: () => void;
  logout: () => Promise<void>;
}

const AiHubAuthContext = createContext<AiHubAuthContextValue | undefined>(undefined);

export function AiHubAuthProvider({ children }: { children: React.ReactNode }) {
  const auth = useAuth();
  const [token, setToken] = useState<string | null>(() => getAccessToken());

  useEffect(() => {
    const updateToken = () => setToken(getAccessToken());
    window.addEventListener('auth:session-refreshed', updateToken);
    window.addEventListener('auth:unauthorized', updateToken);
    const unsubReady = onAuthSessionReady((_player, nextToken) => {
      setToken(nextToken ?? getAccessToken());
    });
    const unsubLogout = onAuthLoggedOut(() => {
      setToken(null);
    });
    return () => {
      window.removeEventListener('auth:session-refreshed', updateToken);
      window.removeEventListener('auth:unauthorized', updateToken);
      unsubReady();
      unsubLogout();
    };
  }, []);

  useEffect(() => {
    if (auth.status !== 'loading') setToken(getAccessToken());
  }, [auth.status]);

  const identity = useMemo<AiHubIdentity | null>(() => {
    if (!auth.user) return null;
    return {
      issuer: 'db://system-users',
      subject: auth.user.id,
      email: auth.user.email,
      display_name: auth.user.displayName,
      roles: [auth.user.role],
      scopes: auth.user.role === 'admin' || auth.user.role === 'owner' ? ['ai_hub:admin'] : [],
    };
  }, [auth.user]);

  const isAdmin = identity ? isAiHubAdminIdentity(identity) : false;

  const establishSession = useCallback(async (nextToken: string, _expiresIn?: number, player?: CloudPlayer) => {
    const user = await auth.establishSession(nextToken, player);
    if (user.role !== 'admin' && user.role !== 'owner') {
      auth.clearSession();
      throw new Error('AI Hub admin access required');
    }
    setToken(getAccessToken());
  }, [auth]);

  const establishSessionFromGame = useCallback(async () => {
    if (!auth.user) {
      throw new Error('No game session available');
    }
    if (auth.user.role !== 'admin' && auth.user.role !== 'owner') {
      throw new Error('Game account does not have admin privileges');
    }
    // Re-use the existing game session token for AI Hub access.
    const currentToken = getAccessToken();
    if (currentToken) {
      setToken(currentToken);
    }
  }, [auth]);

  const clearToken = useCallback(() => {
    auth.clearSession();
    setToken(null);
  }, [auth]);

  const logout = useCallback(async () => {
    await auth.logout();
    setToken(null);
  }, [auth]);

  const value = useMemo(() => ({
    token,
    identity,
    status: auth.status,
    isAuthenticated: auth.isAuthenticated,
    isAdmin,
    establishSession,
    establishSessionFromGame,
    clearToken,
    logout,
  }), [token, identity, auth.status, auth.isAuthenticated, isAdmin, establishSession, establishSessionFromGame, clearToken, logout]);

  return <AiHubAuthContext.Provider value={value}>{children}</AiHubAuthContext.Provider>;
}

export function useAiHubAuth() {
  const context = useContext(AiHubAuthContext);
  if (!context) throw new Error('useAiHubAuth must be used within AiHubAuthProvider');
  return context;
}
