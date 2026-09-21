import { createContext, useContext, useMemo, useState } from 'react'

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
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null
  })
  const setWorkspaceId = (next: number | null) => {
    setWorkspaceIdState(next)
    if (next === null) sessionStorage.removeItem(STORAGE_KEY)
    else sessionStorage.setItem(STORAGE_KEY, String(next))
  }
  const value = useMemo(() => ({ workspaceId, setWorkspaceId }), [workspaceId])
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
}

export function useAiHubWorkspace() {
  const context = useContext(WorkspaceContext)
  if (!context) throw new Error('useAiHubWorkspace must be used within AiHubWorkspaceProvider')
  return context
}
