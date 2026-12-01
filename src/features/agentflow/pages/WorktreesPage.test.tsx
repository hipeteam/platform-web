import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { WorktreesPage } from './WorktreesPage'

const mocks = vi.hoisted(() => ({
  useWorktrees: vi.fn(),
  useCreateWorktreeAction: vi.fn(),
  useWorktreeAction: vi.fn(),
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

describe('WorktreesPage', () => {
  beforeEach(() => {
    mocks.useWorktrees.mockReset()
    mocks.useCreateWorktreeAction.mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    })
    mocks.useWorktreeAction.mockReturnValue({ isLoading: false, isError: false })
  })

  it('lists worktrees with verify, review bundle, and IDE actions', () => {
    mocks.useWorktrees.mockReturnValue({
      isLoading: false,
      isError: false,
      data: [{
        id: 'wt-1',
        runtime_id: 'runtime-1',
        repo_path: 'C:\\repo',
        worktree_path: 'C:\\repo\\.wt\\task',
        branch: 'task/feature',
        slug: 'feature',
        status: 'active',
        dirty: true,
        verify_status: 'not_run',
        verify_result: null,
        verify_updated_at: null,
        created_at: '',
        updated_at: '',
      }],
    })

    const markup = renderToStaticMarkup(<WorktreesPage />)

    expect(markup).toContain('Verify')
    expect(markup).toContain('Build review bundle')
    expect(markup).toContain('Open in VS Code')
    expect(markup).toContain('Open in Antigravity')
  })

  it('renders an explicit unauthorized state', () => {
    mocks.useWorktrees.mockReturnValue({
      isLoading: false,
      isError: true,
      error: { isAxiosError: true, response: { status: 403 } },
    })

    expect(renderToStaticMarkup(<WorktreesPage />)).toContain('không có quyền')
  })

  it('renders loading and empty states', () => {
    mocks.useWorktrees.mockReturnValue({ isLoading: true, isError: false })
    expect(renderToStaticMarkup(<WorktreesPage />)).toContain('Loading')

    mocks.useWorktrees.mockReturnValue({ isLoading: false, isError: false, data: [] })
    expect(renderToStaticMarkup(<WorktreesPage />)).toContain('Chưa có worktree nào')
  })
})
