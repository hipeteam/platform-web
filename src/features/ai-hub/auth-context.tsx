import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { getAiHubCurrentIdentity, logoutAiHub, refreshAiHubSession, setAiHubBearerToken } from './api'
import { isAiHubAdminIdentity } from './auth'
import type { AiHubIdentity } from './types'

type AiHubAuthStatus = 'loading' | 'anonymous' | 'authenticated'

interface AiHubAuthContextValue {
  token: string | null
  identity: AiHubIdentity | null
  status: AiHubAuthStatus
  isAuthenticated: boolean
  isAdmin: boolean
  establishSession: (token: string, expiresIn?: number) => Promise<void>
  clearToken: () => void
  logout: () => Promise<void>
}

const AiHubAuthContext = createContext<AiHubAuthContextValue | undefined>(undefined)

const TOKEN_STORAGE_KEY = 'ai_hub_admin_token'
const TOKEN_EXPIRY_KEY = 'ai_hub_admin_token_expires_at'
/** Refresh khi còn dưới X giây để hết hạn */
const REFRESH_THRESHOLD_SECONDS = 300 // 5 phút

function readStoredAiHubToken(): string | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

function readStoredExpiresAt(): number | null {
  try {
    const raw = localStorage.getItem(TOKEN_EXPIRY_KEY)
    if (!raw) return null
    const val = Number(raw)
    return Number.isFinite(val) ? val : null
  } catch {
    return null
  }
}

function persistTokenWithExpiry(token: string, expiresIn: number): void {
  const expiresAt = Date.now() + expiresIn * 1000
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(TOKEN_STORAGE_KEY, token)
      localStorage.setItem(TOKEN_EXPIRY_KEY, String(expiresAt))
    }
  } catch {
    // ignore
  }
}

function clearStoredToken(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(TOKEN_STORAGE_KEY)
      localStorage.removeItem(TOKEN_EXPIRY_KEY)
    }
  } catch {
    // ignore
  }
}

export function AiHubAuthProvider({ children }: { children: React.ReactNode }) {
  const initialTokenRef = useRef<string | null>(null)
  const [token, setTokenState] = useState<string | null>(() => {
    initialTokenRef.current = readStoredAiHubToken()
    return initialTokenRef.current
  })
  const [identity, setIdentity] = useState<AiHubIdentity | null>(null)
  const [status, setStatus] = useState<AiHubAuthStatus>(() => initialTokenRef.current ? 'loading' : 'anonymous')

  const clearToken = useCallback(() => {
    setAiHubBearerToken(null)
    clearStoredToken()
    setTokenState(null)
    setIdentity(null)
    setStatus('anonymous')
  }, [])

  const logout = useCallback(async () => {
    try {
      await logoutAiHub()
    } catch {
      // Local session state is cleared even if the server cannot be reached.
    } finally {
      clearToken()
    }
  }, [clearToken])

  const establishSession = useCallback(async (nextToken: string, expiresIn?: number) => {
    setAiHubBearerToken(nextToken)
    setTokenState(nextToken)
    if (expiresIn) persistTokenWithExpiry(nextToken, expiresIn)
    setStatus('loading')
    try {
      const nextIdentity = await getAiHubCurrentIdentity()
      if (!isAiHubAdminIdentity(nextIdentity)) throw new Error('AI Hub admin access required')
      setIdentity(nextIdentity)
      setStatus('authenticated')
    } catch (error) {
      clearToken()
      throw error
    }
  }, [clearToken])

  useEffect(() => {
    const storedToken = initialTokenRef.current
    if (!storedToken) return

    let cancelled = false
    setAiHubBearerToken(storedToken)
    getAiHubCurrentIdentity()
      .then((nextIdentity) => {
        if (cancelled) return
        if (!isAiHubAdminIdentity(nextIdentity)) throw new Error('AI Hub admin access required')
        setIdentity(nextIdentity)
        setStatus('authenticated')
      })
      .catch(() => {
        if (!cancelled) clearToken()
      })

    return () => { cancelled = true }
  }, [clearToken])

  useEffect(() => {
    const handleTokenRefreshed = (e: Event) => {
      const custom = e as CustomEvent<{ token: string }>
      if (custom.detail?.token) {
        setTokenState(custom.detail.token)
      }
    }
    window.addEventListener('ai-hub:unauthorized', clearToken)
    window.addEventListener('ai-hub:token-refreshed', handleTokenRefreshed)
    return () => {
      window.removeEventListener('ai-hub:unauthorized', clearToken)
      window.removeEventListener('ai-hub:token-refreshed', handleTokenRefreshed)
    }
  }, [clearToken])

  // Proactive silent token refresh: khi token còn dưới REFRESH_THRESHOLD_SECONDS giây
  useEffect(() => {
    if (status !== 'authenticated') return

    const expiresAt = readStoredExpiresAt()
    if (!expiresAt) return

    const msUntilThreshold = expiresAt - REFRESH_THRESHOLD_SECONDS * 1000 - Date.now()
    if (msUntilThreshold <= 0) {
      // Đã qua ngưỡng, refresh ngay
      refreshAiHubSession()
        .then((result) => {
          setAiHubBearerToken(result.access_token)
          setTokenState(result.access_token)
          persistTokenWithExpiry(result.access_token, result.expires_in)
        })
        .catch(() => clearToken())
      return
    }

    const timerId = window.setTimeout(() => {
      refreshAiHubSession()
        .then((result) => {
          setAiHubBearerToken(result.access_token)
          setTokenState(result.access_token)
          persistTokenWithExpiry(result.access_token, result.expires_in)
        })
        .catch(() => clearToken())
    }, msUntilThreshold)

    return () => window.clearTimeout(timerId)
  }, [status, token, clearToken])

  const value = useMemo(() => ({
    token,
    identity,
    status,
    isAuthenticated: status === 'authenticated',
    isAdmin: status === 'authenticated',
    establishSession,
    clearToken,
    logout,
  }), [clearToken, establishSession, identity, logout, status, token])
  return <AiHubAuthContext.Provider value={value}>{children}</AiHubAuthContext.Provider>
}

export function useAiHubAuth() {
  const context = useContext(AiHubAuthContext)
  if (!context) throw new Error('useAiHubAuth must be used within AiHubAuthProvider')
  return context
}
