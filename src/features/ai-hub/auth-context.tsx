import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { getAiHubCurrentIdentity, logoutAiHub } from './api'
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
  const [status, setStatus] = useState<AiHubAuthStatus>(token ? 'loading' : 'anonymous')
  const hasBootstrapped = useRef(false)

  const clearToken = useCallback(() => {
    setTokenState(null)
    setIdentity(null)
    setStatus('anonymous')
  }, [])

  const logout = useCallback(() => {
    void logoutAiHub().catch(() => undefined)
    clearToken()
  }, [clearToken])

  const establishSession = useCallback(async (_nextToken: string) => {
    setTokenState('cookie')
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
    if (hasBootstrapped.current) return
    hasBootstrapped.current = true
    setStatus('loading')
    void getAiHubCurrentIdentity().then((nextIdentity) => {
      if (!isAiHubAdminIdentity(nextIdentity)) throw new Error('AI Hub admin access required')
      setTokenState('cookie')
      setIdentity(nextIdentity)
      setStatus('authenticated')
    }).catch(() => clearToken())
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
