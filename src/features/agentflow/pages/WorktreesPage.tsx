import { useEffect, useRef, useState } from 'react'
import {
  Alert,
  Button,
  Card,
  CardContent,
  Chip,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Typography,
} from '@mui/material'
import axios from 'axios'
import {
  PageHeader,
  QueryEmptyState,
  QueryErrorState,
  QueryLoadingState,
  extractApiErrorMessage,
  hasAdminPermission,
  useAdminToast,
} from '@/features/admin'
import { useAiHubAuth } from '@/features/ai-hub/auth-context'
import { useCreateWorktreeAction, useWorktreeAction, useWorktrees } from '../api'
import type { AgentFlowWorktree, AgentFlowWorktreeActionKind } from '../types'

interface ActiveAction {
  worktreeId: string
  actionId: string
  kind: AgentFlowWorktreeActionKind
}

function isUnauthorized(error: unknown): boolean {
  return axios.isAxiosError(error) && [401, 403].includes(error.response?.status ?? 0)
}

function downloadBundle(markdown: string, slug: string) {
  const url = URL.createObjectURL(new Blob([markdown], { type: 'text/markdown;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `${slug}-review-bundle.md`
  link.click()
  URL.revokeObjectURL(url)
}

function WorktreeCard({
  worktree,
  canWrite,
  busy,
  verifyProfile,
  onAction,
  actionStatus,
}: {
  worktree: AgentFlowWorktree
  canWrite: boolean
  busy: boolean
  verifyProfile: 'rust' | 'web'
  onAction: (worktree: AgentFlowWorktree, kind: AgentFlowWorktreeActionKind, args?: Record<string, unknown>) => void
  actionStatus?: string
}) {
  return (
    <Card component="article" variant="outlined" sx={{ height: '100%', minWidth: 0, borderRadius: 1.5 }}>
      <CardContent>
        <Stack spacing={1.5} sx={{ minWidth: 0 }}>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography variant="h6" component="h2" sx={{ overflowWrap: 'anywhere' }}>
              {worktree.slug}
            </Typography>
            <Chip size="small" variant="outlined" label={worktree.branch} />
            <Chip
              size="small"
              color={worktree.verify_status === 'passed' ? 'success' : worktree.verify_status === 'failed' ? 'error' : 'default'}
              label={`Verify: ${worktree.verify_status.replace('_', ' ')}`}
            />
            {worktree.dirty && (
              <Chip
                size="small"
                color="warning"
                variant="outlined"
                sx={{ color: 'text.primary' }}
                label="Dirty"
              />
            )}
          </Stack>
          <Stack spacing={0.25}>
            <Typography variant="caption" color="text.secondary">
              Worktree
            </Typography>
            <Typography variant="body2" sx={{ fontFamily: 'monospace', overflowWrap: 'anywhere' }}>
              {worktree.worktree_path}
            </Typography>
          </Stack>
          <Stack spacing={0.25}>
            <Typography variant="caption" color="text.secondary">
              Repository
            </Typography>
            <Typography variant="body2" sx={{ fontFamily: 'monospace', overflowWrap: 'anywhere' }}>
              {worktree.repo_path}
            </Typography>
          </Stack>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} flexWrap="wrap">
            <Button
              size="small"
              variant="contained"
              disabled={!canWrite || busy}
              onClick={() => onAction(worktree, 'verify', { profile: verifyProfile })}
            >
              Verify
            </Button>
            <Button
              size="small"
              variant="outlined"
              disabled={!canWrite || busy}
              onClick={() => onAction(worktree, 'build_review_bundle', { gates: [] })}
            >
              Build review bundle
            </Button>
            <Button
              size="small"
              variant="outlined"
              disabled={!canWrite || busy}
              onClick={() => onAction(worktree, 'open_ide', { ide: 'vscode' })}
            >
              Open in VS Code
            </Button>
            <Button
              size="small"
              variant="outlined"
              disabled={!canWrite || busy}
              onClick={() => onAction(worktree, 'open_ide', { ide: 'antigravity' })}
            >
              Open in Antigravity
            </Button>
          </Stack>
          {actionStatus && (
            <Typography variant="body2" role="status" color="text.secondary">
              Action: {actionStatus}
            </Typography>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}

export function WorktreesPage() {
  const { identity } = useAiHubAuth()
  const canWrite = hasAdminPermission(identity, 'agentflow.resources.write')
  const { showError, showSuccess } = useAdminToast()
  const worktrees = useWorktrees()
  const createAction = useCreateWorktreeAction()
  const [activeAction, setActiveAction] = useState<ActiveAction | null>(null)
  const [verifyProfile, setVerifyProfile] = useState<'rust' | 'web'>('rust')
  const handledAction = useRef<string | null>(null)
  const actionQuery = useWorktreeAction(
    activeAction?.worktreeId ?? '',
    activeAction?.actionId ?? null,
  )

  useEffect(() => {
    const action = actionQuery.data
    if (!action || (action.status !== 'succeeded' && action.status !== 'failed')) return
    if (handledAction.current === action.id) return
    handledAction.current = action.id
    void worktrees.refetch()
    if (action.status === 'succeeded') {
      showSuccess(action.kind === 'build_review_bundle' ? 'Review bundle đã sẵn sàng.' : 'Worktree action hoàn tất.')
    } else {
      showError(action.error ?? 'Worktree action thất bại.')
    }
  }, [actionQuery.data, showError, showSuccess, worktrees])

  const handleAction = async (
    worktree: AgentFlowWorktree,
    kind: AgentFlowWorktreeActionKind,
    args?: Record<string, unknown>,
  ) => {
    handledAction.current = null
    setActiveAction(null)
    try {
      const action = await createAction.mutateAsync({ worktreeId: worktree.id, kind, args })
      setActiveAction({ worktreeId: worktree.id, actionId: action.id, kind })
    } catch (error) {
      showError(extractApiErrorMessage(error, 'Không thể gửi action đến runtime.'))
    }
  }

  if (worktrees.isLoading) return <QueryLoadingState />
  if (worktrees.isError) {
    if (isUnauthorized(worktrees.error)) {
      return <Alert severity="error">Bạn không có quyền truy cập danh sách worktrees.</Alert>
    }
    return (
      <QueryErrorState
        message="Không thể tải danh sách worktrees."
        onRetry={() => void worktrees.refetch()}
      />
    )
  }

  const action = actionQuery.data
  const busy =
    createAction.isPending ||
    (Boolean(activeAction) && (!action || action.status === 'pending' || action.status === 'running'))
  const reviewMarkdown =
    action?.kind === 'build_review_bundle' && typeof action.result?.markdown === 'string'
      ? action.result.markdown
      : null

  return (
    <Stack spacing={2.5} sx={{ minWidth: 0 }}>
      <PageHeader
        title="Worktrees"
        description="Theo dõi verify và gửi thao tác tới runtime local. Push và merge luôn do người dùng thực hiện."
      />
      <FormControl size="small" sx={{ width: { xs: '100%', sm: 220 } }}>
        <InputLabel id="worktree-verify-profile-label">Verify profile</InputLabel>
        <Select
          labelId="worktree-verify-profile-label"
          label="Verify profile"
          value={verifyProfile}
          onChange={(event) => {
            if (event.target.value === 'rust' || event.target.value === 'web') {
              setVerifyProfile(event.target.value)
            }
          }}
        >
          <MenuItem value="rust">Rust (cargo)</MenuItem>
          <MenuItem value="web">Web (npm)</MenuItem>
        </Select>
      </FormControl>
      {!canWrite && (
        <Alert severity="warning">Bạn chỉ có quyền xem worktrees; cần quyền ghi AgentFlow để chạy action.</Alert>
      )}
      {actionQuery.isError && (
        <Alert severity="error">
          {isUnauthorized(actionQuery.error)
            ? 'Bạn không có quyền xem trạng thái action.'
            : extractApiErrorMessage(actionQuery.error, 'Không thể tải trạng thái action.')}
        </Alert>
      )}
      {activeAction && action?.status === 'failed' && action.error && (
        <Alert severity="error">{action.error}</Alert>
      )}
      {reviewMarkdown && action?.status === 'succeeded' && (
        <Alert
          severity="success"
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => {
                const worktree = worktrees.data?.find((item) => item.id === activeAction?.worktreeId)
                downloadBundle(reviewMarkdown, worktree?.slug ?? 'worktree')
              }}
            >
              Download .md
            </Button>
          }
        >
          Review bundle đã được tạo.
        </Alert>
      )}
      {worktrees.data?.length ? (
        <Grid container spacing={1.5}>
          {worktrees.data.map((worktree) => (
            <Grid item xs={12} md={6} key={worktree.id}>
              <WorktreeCard
                worktree={worktree}
                canWrite={canWrite}
                busy={busy}
                verifyProfile={verifyProfile}
                onAction={(item, kind, args) => void handleAction(item, kind, args)}
                actionStatus={
                  activeAction?.worktreeId === worktree.id
                    ? action?.status ?? 'pending'
                    : undefined
                }
              />
            </Grid>
          ))}
        </Grid>
      ) : (
        <QueryEmptyState message="Chưa có worktree nào được đăng ký." />
      )}
    </Stack>
  )
}
