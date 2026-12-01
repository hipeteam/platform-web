import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RuntimesPage } from './RuntimesPage'

const mocks = vi.hoisted(() => ({
  useRuntimes: vi.fn(),
  useRuntimeTools: vi.fn(),
  usePairRuntime: vi.fn(),
}))

vi.mock('../api', () => mocks)
vi.mock('@/features/ai-hub/auth-context', () => ({
  useAiHubAuth: () => ({ identity: { roles: ['admin'] } }),
}))
vi.mock('@/features/admin', () => ({
  PageHeader: ({ title }: { title: string }) => <h1>{title}</h1>,
  QueryEmptyState: ({ message }: { message: string }) => <div>{message}</div>,
  QueryErrorState: ({ message }: { message: string }) => <div role="alert">{message}</div>,
  QueryLoadingState: () => <div role="status">Loading</div>,
  extractApiErrorMessage: (_error: unknown, fallback: string) => fallback,
  hasAdminPermission: () => true,
  useAdminToast: () => ({ showError: vi.fn(), showSuccess: vi.fn() }),
}))

describe('RuntimesPage', () => {
  beforeEach(() => {
    mocks.useRuntimes.mockReset()
    mocks.useRuntimeTools.mockReset()
    mocks.usePairRuntime.mockReturnValue({
      mutateAsync: vi.fn(),
      reset: vi.fn(),
      isPending: false,
    })
  })

  it('shows heartbeat presence and the tools advertised for a runtime', () => {
    mocks.useRuntimes.mockReturnValue({
      isLoading: false,
      isError: false,
      data: [{
        id: 'runtime-1',
        name: 'Local',
        status: 'connected',
        last_heartbeat: new Date().toISOString(),
        created_at: '',
        updated_at: '',
      }],
    })
    mocks.useRuntimeTools.mockReturnValue({
      isLoading: false,
      isError: false,
      data: { tools: ['fs_read', 'verify'] },
    })

    const markup = renderToStaticMarkup(<RuntimesPage />)

    expect(markup).toContain('Online')
    expect(markup).toContain('fs_read')
    expect(markup).toContain('verify')
  })

  it('renders an explicit unauthorized state', () => {
    mocks.useRuntimes.mockReturnValue({
      isLoading: false,
      isError: true,
      error: { isAxiosError: true, response: { status: 403 } },
    })

    expect(renderToStaticMarkup(<RuntimesPage />)).toContain('không có quyền')
  })

  it('renders loading and empty states', () => {
    mocks.useRuntimes.mockReturnValue({ isLoading: true, isError: false })
    expect(renderToStaticMarkup(<RuntimesPage />)).toContain('Loading')

    mocks.useRuntimes.mockReturnValue({ isLoading: false, isError: false, data: [] })
    expect(renderToStaticMarkup(<RuntimesPage />)).toContain('Chưa có runtime nào')
  })
})
