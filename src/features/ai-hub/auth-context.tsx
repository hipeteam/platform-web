import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { getAiHubCurrentIdentity, logoutAiHub, setAiHubBearerToken } from './api'
import { isAiHubAdminIdentity } from './auth'
import type { AiHubIdentity } from './types'

type AiHubAuthStatus = 'loading' | 'anonymous' | 'authenticated'

interface AiHubAuthContextValue {
  token: string | null
  identity: AiHubIdentity | null
  status: AiHubAuthStatus
  isAuthenticated: boolean
  isAdmin: boolean
  establishSession: (token: string) => Promise<void>
  clearToken: () => void
  logout: () => Promise<void>
}

const AiHubAuthContext = createContext<AiHubAuthContextValue | undefined>(undefined)

function readStoredAiHubToken(): string | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage.getItem('ai_hub_admin_token')
  } catch {
    return null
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

  const establishSession = useCallback(async (nextToken: string) => {
    setAiHubBearerToken(nextToken)
    setTokenState('bearer')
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
    window.addEventListener('ai-hub:unauthorized', clearToken)
    return () => window.removeEventListener('ai-hub:unauthorized', clearToken)
  }, [clearToken])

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
