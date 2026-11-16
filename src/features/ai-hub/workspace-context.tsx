import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

interface WorkspaceContextValue {
  workspaceId: number | null
  setWorkspaceId: (workspaceId: number | null) => void
}

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined)
const STORAGE_KEY = 'ai_hub_workspace_id'

export function AiHubWorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [workspaceId, setWorkspaceIdState] = useState<number | null>(() => {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    const parsed = raw ? Number(raw) : NaN
    return Number.isInteger(parsed) && parsed > 0 ? parsed : 1
  })
  const setWorkspaceId = useCallback((next: number | null) => {
    setWorkspaceIdState(next)
    if (next === null) sessionStorage.removeItem(STORAGE_KEY)
    else sessionStorage.setItem(STORAGE_KEY, String(next))
  }, [])

  useEffect(() => {
    const applyWorkspace = (candidate: unknown, fallbackToDefault: boolean) => {
      const wsId = typeof candidate === 'number' ? candidate : Number(candidate)
      if (Number.isInteger(wsId) && wsId > 0) {
        setWorkspaceId(wsId)
        return
      }
      if (fallbackToDefault) {
        setWorkspaceIdState((current) => {
          if (current !== null) return current
          sessionStorage.setItem(STORAGE_KEY, '1')
          return 1
        })
      }
    }

    const handleSessionRefreshed = (event: Event) => {
      const detail = (event as CustomEvent<{ workspaceId?: number | null }>).detail
      applyWorkspace(detail?.workspaceId, true)
    }

    const handleWorkspaceSynced = (event: Event) => {
      const detail = (event as CustomEvent<{ workspaceId?: number | null }>).detail
      applyWorkspace(detail?.workspaceId, false)
    }

    window.addEventListener('auth:session-refreshed', handleSessionRefreshed)
    window.addEventListener('auth:workspace-synced', handleWorkspaceSynced)
    return () => {
      window.removeEventListener('auth:session-refreshed', handleSessionRefreshed)
      window.removeEventListener('auth:workspace-synced', handleWorkspaceSynced)
    }
  }, [setWorkspaceId])

  const value = useMemo(() => ({ workspaceId, setWorkspaceId }), [workspaceId, setWorkspaceId])
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
}

export function useAiHubWorkspace() {
  const context = useContext(WorkspaceContext)
  if (!context) throw new Error('useAiHubWorkspace must be used within AiHubWorkspaceProvider')
  return context
}
