import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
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
  logout: () => void
}

const AiHubAuthContext = createContext<AiHubAuthContextValue | undefined>(undefined)
export function AiHubAuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setTokenState] = useState<string | null>(null)
  const [identity, setIdentity] = useState<AiHubIdentity | null>(null)
  const [status, setStatus] = useState<AiHubAuthStatus>('anonymous')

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

  // Don't eagerly fetch /ai-hub/auth/me on initial mount since no pages require auth.
  // Auth session is established on-demand via establishSession.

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
