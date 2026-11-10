import { useMemo, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  InputAdornment,
  LinearProgress,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material'
import {
  AddOutlined,
  CheckOutlined,
  DeleteOutline,
  EditOutlined,
  ExpandMoreOutlined,
  GridViewOutlined,
  LinkOutlined,
  ContentCopyOutlined,
  RefreshOutlined,
  ScheduleOutlined,
  SearchOutlined,
  SmartToyOutlined,
  TableRowsOutlined,
} from '@mui/icons-material'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useLanguage } from '../../../lib/language-context'
import {
  createUserQuota,
  createUserQuotaAgentToken,
  deleteUserQuota,
  getAiHubApiBaseUrl,
  revokeUserQuotaAgentToken,
  rolloverUserQuotaResets,
  updateUserQuota,
  usePlatformQuotaResets,
  useUserQuotas,
} from '../api'
import type { UserQuotaRecord, UserQuotaWindow } from '../types'

const knownPlatforms = [
  { key: 'codex', name: 'OpenAI Codex', mark: '✳', color: '#10a37f' },
  { key: 'antigravity', name: 'Google Antigravity', mark: '✦', color: '#4285f4' },
  { key: 'cursor', name: 'Cursor', mark: '⌘', color: '#8b5cf6' },
  { key: 'copilot', name: 'GitHub Copilot', mark: '⚡', color: '#6e40c9' },
]

type QuotaWindowDraft = {
  key: string
  label: string
  scope: string
  remaining_percent: string
  resets_at: string
  editing: boolean
}

type UserQuotaDraft = {
  id?: number
  platform_key: string
  account_name: string
  user_email: string
  plan_tier: string
  status: 'ACTIVE' | 'COOLDOWN' | 'EXHAUSTED'
  note: string
  remaining_percent: string
  reset_at: string
  show_advanced: boolean
  quota_windows: QuotaWindowDraft[]
}

import {
  computeRecommendedResetDate,
  format24hReset,
  formatCompactReset,
  getRecommendedResetPeriod,
  getResetUrgency,
  toLocalInput,
} from '../quota-utils'
export { computeRecommendedResetDate, getRecommendedResetPeriod }

function formatReset(iso: string | null, _locale?: string) {
  return format24hReset(iso)
}

function getQuotaPercent(remaining: number | null, limit: number | null) {
  if (remaining === null || limit === null || limit <= 0) return null
  return Math.min(100, Math.max(0, Math.round((remaining / limit) * 100)))
}

function formatPercent(value: number, locale: string) {
  return `${new Intl.NumberFormat(locale === 'vi' ? 'vi-VN' : 'en-US', { maximumFractionDigits: 1 }).format(value)}%`
}

function toWindowDraft(window: UserQuotaWindow, index: number): QuotaWindowDraft {
  return {
    key: `${window.limit_id ?? 'window'}-${index}-${Date.now()}`,
    label: window.label,
    scope: window.scope ?? '',
    remaining_percent: window.usage_known !== false && window.remaining_percent != null ? String(window.remaining_percent) : '',
    resets_at: toLocalInput(window.resets_at ?? null),
    editing: false,
  }
}

export function PlatformQuotaResetsPage() {
  const { lang } = useLanguage()
  const t = (vi: string, en: string) => (lang === 'vi' ? vi : en)
  const queryClient = useQueryClient()

  const [platformFilter, setPlatformFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [viewMode, setViewMode] = useState<'matrix' | 'cards'>('matrix')

  // Platform Query (for labels & marks)
  const platformQuery = usePlatformQuotaResets()

  // User Quota Query & Mutations
  const userQuotasQuery = useUserQuotas()
  const [userQuotaDialogOpen, setUserQuotaDialogOpen] = useState(false)
  const [userQuotaDraft, setUserQuotaDraft] = useState<UserQuotaDraft | null>(null)
  // tracks the account_name we're "quick-adding" a provider for (null = normal add/edit)
  const [quickAddSourceAccount, setQuickAddSourceAccount] = useState<string | null>(null)
  const [expandedQuotaDetails, setExpandedQuotaDetails] = useState<Set<number>>(() => new Set())
  const [agentDialogOpen, setAgentDialogOpen] = useState(false)
  const [agentTarget, setAgentTarget] = useState<UserQuotaRecord | null>(null)
  const [agentToken, setAgentToken] = useState<string | null>(null)
  const [agentCopied, setAgentCopied] = useState(false)

  const createAgentTokenMutation = useMutation({
    mutationFn: createUserQuotaAgentToken,
    onSuccess: async (result) => {
      setAgentToken(result.pairing_token)
      setAgentTarget((current) => current ? { ...current, agent_paired: true, agent_last_seen_at: null } : current)
      await queryClient.invalidateQueries({ queryKey: ['ai-hub', 'user-quotas'] })
    },
  })

  const revokeAgentTokenMutation = useMutation({
    mutationFn: revokeUserQuotaAgentToken,
    onSuccess: async () => {
      setAgentToken(null)
      setAgentTarget((current) => current ? { ...current, agent_paired: false, agent_last_seen_at: null } : current)
      await queryClient.invalidateQueries({ queryKey: ['ai-hub', 'user-quotas'] })
    },
  })

  const saveUserQuotaMutation = useMutation({
    mutationFn: async (draft: UserQuotaDraft) => {
      let quotaRemaining: number | null = null
      let resetAtIso: string | undefined = undefined
      let windowsPayload: Array<{
        label: string
        scope?: string
        remaining_percent?: number
        usage_known: boolean
        resets_at?: string
      }> = []

      if (draft.show_advanced && draft.quota_windows.length > 0) {
        const knownRemaining = draft.quota_windows
          .filter((window) => window.remaining_percent !== '')
          .map((window) => Number(window.remaining_percent))
        const resetTimes = draft.quota_windows
          .filter((window) => window.resets_at !== '')
          .map((window) => new Date(window.resets_at).toISOString())
        quotaRemaining = knownRemaining.length ? Math.round(Math.min(...knownRemaining)) : null
        resetAtIso = resetTimes.length ? resetTimes.sort()[0] : undefined
        windowsPayload = draft.quota_windows.map((window) => ({
          label: window.label.trim() || 'Mặc định',
          scope: window.scope.trim() || undefined,
          remaining_percent: window.remaining_percent === '' ? undefined : Number(window.remaining_percent),
          usage_known: window.remaining_percent !== '',
          resets_at: window.resets_at ? new Date(window.resets_at).toISOString() : undefined,
        }))
      } else {
        quotaRemaining = draft.remaining_percent !== '' ? Number(draft.remaining_percent) : null
        resetAtIso = draft.reset_at ? new Date(draft.reset_at).toISOString() : undefined
        windowsPayload = [{
          label: 'Mặc định',
          remaining_percent: draft.remaining_percent === '' ? undefined : Number(draft.remaining_percent),
          usage_known: draft.remaining_percent !== '',
          resets_at: resetAtIso,
        }]
      }

      const payload = {
        platform_key: draft.platform_key,
        account_name: draft.account_name,
        user_email: draft.user_email || undefined,
        plan_tier: draft.plan_tier,
        quota_remaining: quotaRemaining,
        quota_limit: 100,
        quota_unit: '%',
        reset_at: resetAtIso,
        status: draft.status,
        note: draft.note || undefined,
        quota_windows: windowsPayload,
      }
      if (draft.id) {
        return updateUserQuota(draft.id, payload)
      }
      return createUserQuota(payload)
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['ai-hub', 'user-quotas'] })
      setUserQuotaDialogOpen(false)
      setQuickAddSourceAccount(null)
    },
  })

  const deleteUserQuotaMutation = useMutation({
    mutationFn: deleteUserQuota,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['ai-hub', 'user-quotas'] })
    },
  })

  const rolloverMutation = useMutation({
    mutationFn: rolloverUserQuotaResets,
    onSuccess: async (res) => {
      await queryClient.invalidateQueries({ queryKey: ['ai-hub', 'user-quotas'] })
      alert(t(`Đã tự động tính chu kỳ reset mới cho ${res.updated_count} tài khoản.`, `Updated reset cycles for ${res.updated_count} accounts.`))
    },
  })

  const platforms = useMemo(
    () => [
      ...knownPlatforms,
      ...(platformQuery.data ?? [])
        .filter((item) => !knownPlatforms.some((known) => known.key === item.platform_key))
        .map((item) => ({ key: item.platform_key, name: item.platform_name, mark: 'AI', color: '#94a3b8' })),
    ],
    [platformQuery.data]
  )

  const filteredUserQuotas = useMemo(() => {
    let list = userQuotasQuery.data ?? []
    if (platformFilter !== 'all') {
      list = list.filter((item) => item.platform_key === platformFilter)
    }
    const q = searchQuery.trim().toLowerCase()
    if (q) {
      list = list.filter((item) =>
        item.account_name.toLowerCase().includes(q) ||
        (item.user_email && item.user_email.toLowerCase().includes(q))
      )
    }
    return list
  }, [userQuotasQuery.data, platformFilter, searchQuery])

  type AccountMatrixRow = {
    account_name: string
    user_email: string | null
    plan_tier: string
    providers: Record<string, UserQuotaRecord>
  }

  const matrixRows = useMemo<AccountMatrixRow[]>(() => {
    const list = userQuotasQuery.data ?? []
    const map = new Map<string, AccountMatrixRow>()

    for (const item of list) {
      let row = map.get(item.account_name)
      if (!row) {
        row = {
          account_name: item.account_name,
          user_email: item.user_email,
          plan_tier: item.plan_tier,
          providers: {},
        }
        map.set(item.account_name, row)
      }
      if (!row.user_email && item.user_email) row.user_email = item.user_email
      if (item.plan_tier && item.plan_tier.toLowerCase() === 'pro') row.plan_tier = item.plan_tier
      row.providers[item.platform_key] = item
    }

    let rows = Array.from(map.values())
    if (platformFilter !== 'all') {
      rows = rows.filter((r) => Boolean(r.providers[platformFilter]))
    }
    const q = searchQuery.trim().toLowerCase()
    if (q) {
      rows = rows.filter((r) =>
        r.account_name.toLowerCase().includes(q) ||
        (r.user_email && r.user_email.toLowerCase().includes(q))
      )
    }
    return rows
  }, [userQuotasQuery.data, platformFilter, searchQuery])

  /** Open the form to add a brand-new provider for an existing account (pre-fills name/email/plan). */
  const openQuickAddForAccount = (
    source: { account_name: string; user_email?: string | null; plan_tier: string },
    targetPlatformKey?: string
  ) => {
    const existingKeys = (userQuotasQuery.data ?? [])
      .filter((q) => q.account_name === source.account_name)
      .map((q) => q.platform_key)
    const availablePlatforms = platforms.filter((p) => !existingKeys.includes(p.key))
    const selectedPlatform = (targetPlatformKey && availablePlatforms.some((p) => p.key === targetPlatformKey))
      ? targetPlatformKey
      : availablePlatforms[0]?.key ?? 'codex'
    const defaultPlan = source.plan_tier
    const recReset = computeRecommendedResetDate(selectedPlatform, defaultPlan)
    setQuickAddSourceAccount(source.account_name)
    setUserQuotaDraft({
      platform_key: selectedPlatform,
      account_name: source.account_name,
      user_email: source.user_email ?? '',
      plan_tier: defaultPlan,
      status: 'ACTIVE',
      note: '',
      remaining_percent: '100',
      reset_at: recReset,
      show_advanced: false,
      quota_windows: [{
        key: `new-${Date.now()}`,
        label: 'Mặc định',
        scope: '',
        remaining_percent: '100',
        resets_at: recReset,
        editing: false,
      }],
    })
    setUserQuotaDialogOpen(true)
  }

  const openUserQuotaEditor = (quota?: UserQuotaRecord) => {
    setQuickAddSourceAccount(null)
    if (quota) {
      const existingWindows = quota.quota_windows ?? []
      const windows = existingWindows.length
        ? existingWindows.map(toWindowDraft)
        : []
      const pct = quota.quota_remaining !== null ? String(getQuotaPercent(quota.quota_remaining, quota.quota_limit) ?? '') : ''
      const reset = toLocalInput(quota.reset_at)
      setUserQuotaDraft({
        id: quota.id,
        platform_key: quota.platform_key,
        account_name: quota.account_name,
        user_email: quota.user_email ?? '',
        plan_tier: quota.plan_tier,
        status: quota.status,
        note: quota.note ?? '',
        remaining_percent: pct || (existingWindows[0]?.remaining_percent != null ? String(existingWindows[0].remaining_percent) : '100'),
        reset_at: reset || (existingWindows[0]?.resets_at ? toLocalInput(existingWindows[0].resets_at) : ''),
        show_advanced: existingWindows.length > 1,
        quota_windows: windows.length ? windows : [{
          key: `w-${quota.id}`,
          label: 'Mặc định',
          scope: '',
          remaining_percent: pct || '100',
          resets_at: reset,
          editing: false,
        }],
      })
    } else {
      const defaultPlatform = 'codex'
      const defaultPlan = 'Free'
      const recReset = computeRecommendedResetDate(defaultPlatform, defaultPlan)
      setUserQuotaDraft({
        platform_key: defaultPlatform,
        account_name: '',
        user_email: '',
        plan_tier: defaultPlan,
        status: 'ACTIVE',
        note: '',
        remaining_percent: '100',
        reset_at: recReset,
        show_advanced: false,
        quota_windows: [{
          key: `new-${Date.now()}`,
          label: 'Mặc định',
          scope: '',
          remaining_percent: '100',
          resets_at: recReset,
          editing: false,
        }],
      })
    }
    setUserQuotaDialogOpen(true)
  }

  const openAgentDialog = (quota: UserQuotaRecord) => {
    setAgentTarget(quota)
    setAgentToken(null)
    setAgentCopied(false)
    setAgentDialogOpen(true)
  }

  return (
    <Stack spacing={1.5}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
          <Box
            sx={{
              display: 'grid',
              placeItems: 'center',
              width: 40,
              height: 40,
              borderRadius: 2.5,
              background: 'linear-gradient(135deg, #38bdf8, #2563eb)',
              color: '#ffffff',
              boxShadow: '0 8px 24px rgba(37, 99, 235, 0.35)',
            }}
          >
            <SmartToyOutlined sx={{ fontSize: 25 }} />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h5" fontWeight={850} sx={{ letterSpacing: '-0.02em', lineHeight: 1.2 }}>
              {t('Quản lý AI Agent & Hạn Mức Quota', 'AI Agent & Quota Management')}
            </Typography>
          </Box>
        </Box>
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
          <Tooltip title={t('Tự động tính và gia hạn ngày reset chu kỳ tiếp theo theo cơ chế từng hãng', 'Auto-advance expired reset cycles according to platform policy')}>
            <Button
              variant="outlined"
              startIcon={<ScheduleOutlined />}
              disabled={rolloverMutation.isPending}
              onClick={() => rolloverMutation.mutate()}
              sx={{ fontWeight: 700, borderRadius: '12px', px: 1.5, py: 0.75 }}
            >
              {rolloverMutation.isPending ? t('Đang tính…', 'Calculating…') : t('⚡ Tự động tính ngày reset', '⚡ Auto-advance reset')}
            </Button>
          </Tooltip>
          <Tooltip title={t('Làm mới dữ liệu', 'Refresh data')}>
            <IconButton
              size="small"
              onClick={() => queryClient.invalidateQueries({ queryKey: ['ai-hub', 'user-quotas'] })}
              sx={{ borderRadius: 2, border: 1, borderColor: 'divider', p: 0.8 }}
            >
              <RefreshOutlined fontSize="small" />
            </IconButton>
          </Tooltip>
          <Button
            variant="contained"
            startIcon={<AddOutlined />}
            onClick={() => openUserQuotaEditor()}
            sx={{
              background: 'linear-gradient(135deg, #38bdf8, #2563eb)',
              fontWeight: 800,
              borderRadius: '12px',
              px: 1.75,
              py: 0.75,
              boxShadow: '0 4px 16px rgba(37, 99, 235, 0.35)',
            }}
          >
            {t('Thêm AI Agent & Quota', 'Add AI Agent & Quota')}
          </Button>
        </Stack>
      </Box>

      {/* Standard Rules Compact Banner */}
      <Alert
        severity="info"
        icon={<ScheduleOutlined fontSize="small" />}
        sx={{ py: 0.6, px: 1.5, borderRadius: 2.5, fontSize: '0.82rem', alignItems: 'center' }}
      >
        {t(
          '💡 Chu kỳ reset chuẩn: OpenAI Codex, Cursor, GitHub Copilot (Free: 1 tháng · Pro: 1 tuần) | Google Antigravity: 1 tuần / lần.',
          '💡 Standard reset cycles: OpenAI Codex, Cursor, GitHub Copilot (Free: 1 month · Pro: 1 week) | Google Antigravity: Every 1 week.'
        )}
      </Alert>

      {/* Controls Bar: Search + Filter + View Switcher */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5 }}>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ flexWrap: 'wrap', flex: 1, minWidth: 260 }}>
          <TextField
            size="small"
            placeholder={t('Tìm tài khoản, email...', 'Search account, email...')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchOutlined sx={{ fontSize: 18, color: 'text.secondary' }} />
                </InputAdornment>
              ),
            }}
            sx={{
              width: { xs: '100%', sm: 220 },
              '& .MuiOutlinedInput-root': {
                borderRadius: '10px',
                bgcolor: 'action.hover',
                fontSize: '0.82rem',
              },
            }}
          />
          <Chip
            size="small"
            label={t('Tất cả', 'All')}
            clickable
            color={platformFilter === 'all' ? 'primary' : 'default'}
            onClick={() => setPlatformFilter('all')}
            sx={{ fontWeight: platformFilter === 'all' ? 700 : 500 }}
          />
          {platforms.map((p) => (
            <Chip
              key={p.key}
              label={p.name}
              clickable
              color={platformFilter === p.key ? 'primary' : 'default'}
              onClick={() => setPlatformFilter(p.key)}
              size="small"
              sx={{ fontWeight: platformFilter === p.key ? 700 : 500 }}
            />
          ))}
        </Stack>

        <ToggleButtonGroup
          value={viewMode}
          exclusive
          onChange={(_, next) => next && setViewMode(next)}
          size="small"
        >
          <ToggleButton value="matrix" sx={{ py: 0.35, px: 1.25, textTransform: 'none', fontSize: '0.8rem', fontWeight: 700 }}>
            <TableRowsOutlined sx={{ fontSize: 16, mr: 0.5 }} />
            {t('Bảng ma trận', 'Matrix table')}
          </ToggleButton>
          <ToggleButton value="cards" sx={{ py: 0.35, px: 1.25, textTransform: 'none', fontSize: '0.8rem', fontWeight: 700 }}>
            <GridViewOutlined sx={{ fontSize: 16, mr: 0.5 }} />
            {t('Dạng thẻ', 'Cards')}
          </ToggleButton>
        </ToggleButtonGroup>
      </Box>

          {/* User Quotas Content */}
          {userQuotasQuery.isLoading ? (
            <Typography sx={{ py: 4, textAlign: 'center' }}>Đang tải quota…</Typography>
          ) : userQuotasQuery.isError ? (
            <Alert severity="error">{t('Không thể tải danh sách quota tài khoản.', 'Unable to load account quotas.')}</Alert>
          ) : filteredUserQuotas.length === 0 ? (
            <Card variant="outlined" sx={{ py: 6, textAlign: 'center', borderRadius: 3 }}>
              <Typography color="text.secondary">
                {t('Chưa có quota. Thêm tài khoản để bắt đầu.', 'No quotas yet. Add an account to get started.')}
              </Typography>
            </Card>
          ) : viewMode === 'matrix' ? (
            /* VIEW MODE: MATRIX TABLE */
            <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 3, overflowX: 'auto', boxShadow: '0 2px 10px rgba(0,0,0,0.03)' }}>
              <Table size="medium">
                <TableHead sx={{ bgcolor: 'action.hover' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 800, fontSize: '0.84rem' }}>
                      {t('Tài khoản / Email', 'Account / Email')}
                    </TableCell>
                    <TableCell sx={{ fontWeight: 800, fontSize: '0.84rem', width: 95 }}>
                      {t('Gói', 'Plan')}
                    </TableCell>
                    {platforms.map((p) => (
                      <TableCell key={p.key} align="center" sx={{ fontWeight: 800, fontSize: '0.84rem', minWidth: 145 }}>
                        <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
                          <Box
                            sx={{
                              width: 22,
                              height: 22,
                              borderRadius: 1,
                              bgcolor: `${p.color}20`,
                              color: p.color,
                              display: 'grid',
                              placeItems: 'center',
                              fontSize: 13,
                              fontWeight: 800,
                            }}
                          >
                            {p.mark}
                          </Box>
                          <span>{p.name}</span>
                        </Box>
                      </TableCell>
                    ))}
                    <TableCell align="right" sx={{ fontWeight: 800, fontSize: '0.84rem', width: 80 }}>
                      {t('Thao tác', 'Actions')}
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {matrixRows.map((row) => (
                    <TableRow key={row.account_name} hover sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
                      {/* Account / Email */}
                      <TableCell sx={{ py: 1.5 }}>
                        <Typography variant="body2" fontWeight={750} sx={{ lineHeight: 1.3 }}>
                          {row.account_name}
                        </Typography>
                        {row.user_email && row.user_email !== row.account_name ? (
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>
                            {row.user_email}
                          </Typography>
                        ) : null}
                      </TableCell>

                      {/* Plan Tier */}
                      <TableCell sx={{ py: 1.5 }}>
                        <Chip
                          size="small"
                          label={row.plan_tier}
                          color={row.plan_tier.toLowerCase() === 'pro' ? 'secondary' : 'default'}
                          variant={row.plan_tier.toLowerCase() === 'pro' ? 'filled' : 'outlined'}
                          sx={{ fontWeight: 700, fontSize: '0.72rem', height: 22 }}
                        />
                      </TableCell>

                      {/* Platforms */}
                      {platforms.map((p) => {
                        const quota = row.providers[p.key]
                        if (!quota) {
                          return (
                            <TableCell key={p.key} align="center" sx={{ py: 1.5 }}>
                              <Tooltip title={t(`Thêm ${p.name} cho tài khoản này`, `Add ${p.name} for this account`)}>
                                <Button
                                  size="small"
                                  variant="outlined"
                                  onClick={() => openQuickAddForAccount(row, p.key)}
                                  sx={{
                                    borderStyle: 'dashed',
                                    borderColor: 'divider',
                                    color: 'text.secondary',
                                    fontSize: '0.75rem',
                                    py: 0.3,
                                    px: 1,
                                    minWidth: 70,
                                    textTransform: 'none',
                                    '&:hover': {
                                      borderColor: p.color,
                                      color: p.color,
                                      bgcolor: `${p.color}10`,
                                      borderStyle: 'solid',
                                    },
                                  }}
                                >
                                  + Thêm
                                </Button>
                              </Tooltip>
                            </TableCell>
                          )
                        }

                        const quotaWindows = quota.quota_windows ?? []
                        const knownWindows = quotaWindows.filter((window) => window.usage_known !== false && window.remaining_percent != null)
                        const percentRemaining = knownWindows.length
                          ? Math.min(...knownWindows.map((window) => window.remaining_percent as number))
                          : quotaWindows.length
                            ? null
                            : getQuotaPercent(quota.quota_remaining, quota.quota_limit)
                        const isExhausted = percentRemaining === 0 || (!quotaWindows.length && quota.status === 'EXHAUSTED')
                        const isCooldown = quota.status === 'COOLDOWN'
                        const urgency = getResetUrgency(quota.reset_at)
                        const isExpired = urgency.status === 'EXPIRED'
                        const isUrgent = urgency.status === 'URGENT'

                        return (
                          <TableCell key={p.key} align="center" sx={{ py: 1.5 }}>
                            <Tooltip
                              title={
                                <Box sx={{ p: 0.5 }}>
                                  <Typography variant="caption" sx={{ display: 'block', fontWeight: 700 }}>
                                    {p.name} · {quota.plan_tier}
                                  </Typography>
                                  <Typography variant="caption" sx={{ display: 'block' }}>
                                    {t('Reset (24h):', 'Reset (24h):')} {formatReset(quota.reset_at)}
                                  </Typography>
                                  {isExpired ? (
                                    <Typography variant="caption" color="error.main" sx={{ display: 'block', fontWeight: 700 }}>
                                      ⚠️ {t('Đã quá ngày reset!', 'Reset date passed!')}
                                    </Typography>
                                  ) : isUrgent ? (
                                    <Typography variant="caption" color="warning.main" sx={{ display: 'block', fontWeight: 700 }}>
                                      ⏳ {urgency.labelVi}
                                    </Typography>
                                  ) : null}
                                  {percentRemaining !== null ? (
                                    <Typography variant="caption" sx={{ display: 'block' }}>
                                      {t('Còn lại:', 'Remaining:')} {percentRemaining}%
                                    </Typography>
                                  ) : null}
                                  {['codex', 'copilot'].includes(quota.platform_key) ? (
                                    <Typography variant="caption" color={quota.agent_paired ? 'success.main' : 'info.main'} sx={{ display: 'block', fontWeight: 650 }}>
                                      {quota.agent_paired ? '✓ ' + t('Đã kết nối tự động', 'Auto sync paired') : '⚡ ' + t('Hỗ trợ kết nối tự động', 'Supports auto sync')}
                                    </Typography>
                                  ) : null}
                                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5, fontStyle: 'italic' }}>
                                    {t('Click để chỉnh sửa / xóa', 'Click to edit / delete')}
                                  </Typography>
                                </Box>
                              }
                            >
                              <Box
                                onClick={() => openUserQuotaEditor(quota)}
                                sx={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: 0.75,
                                  px: 1.25,
                                  py: 0.5,
                                  borderRadius: 2,
                                  bgcolor: isExpired
                                    ? 'rgba(239, 68, 68, 0.12)'
                                    : isUrgent
                                    ? 'rgba(245, 158, 11, 0.12)'
                                    : isExhausted
                                    ? 'error.50'
                                    : isCooldown
                                    ? 'warning.50'
                                    : `${p.color}10`,
                                  border: 1,
                                  borderColor: isExpired
                                    ? 'rgba(239, 68, 68, 0.5)'
                                    : isUrgent
                                    ? 'rgba(245, 158, 11, 0.5)'
                                    : isExhausted
                                    ? 'error.light'
                                    : isCooldown
                                    ? 'warning.light'
                                    : `${p.color}35`,
                                  cursor: 'pointer',
                                  transition: 'all 150ms ease',
                                  '&:hover': {
                                    bgcolor: `${p.color}20`,
                                    borderColor: p.color,
                                    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                                  },
                                }}
                              >
                                <Box
                                  sx={{
                                    width: 7,
                                    height: 7,
                                    borderRadius: '50%',
                                    bgcolor: isExpired || isExhausted
                                      ? 'error.main'
                                      : isUrgent || isCooldown
                                      ? 'warning.main'
                                      : 'success.main',
                                    flexShrink: 0,
                                  }}
                                />
                                <Typography variant="body2" fontWeight={750} sx={{ fontSize: '0.82rem', color: isExpired ? 'error.main' : 'text.primary' }}>
                                  {formatCompactReset(quota.reset_at)}
                                </Typography>
                                {isExpired ? (
                                  <Chip
                                    size="small"
                                    label={t('Hết hạn', 'Expired')}
                                    sx={{ height: 16, fontSize: '0.62rem', fontWeight: 800, bgcolor: 'error.main', color: '#fff', px: 0.25 }}
                                  />
                                ) : isUrgent ? (
                                  <Chip
                                    size="small"
                                    label={urgency.labelVi}
                                    sx={{ height: 16, fontSize: '0.62rem', fontWeight: 800, bgcolor: 'warning.main', color: '#fff', px: 0.25 }}
                                  />
                                ) : null}
                                {quota.agent_paired ? (
                                  <LinkOutlined sx={{ fontSize: 13, color: 'primary.main', opacity: 0.85 }} />
                                ) : null}
                                {percentRemaining !== null && percentRemaining < 100 ? (
                                  <Typography variant="caption" sx={{ fontSize: '0.72rem', color: isExhausted ? 'error.main' : 'text.secondary', fontWeight: 600 }}>
                                    ({percentRemaining}%)
                                  </Typography>
                                ) : null}
                              </Box>
                            </Tooltip>
                          </TableCell>
                        )
                      })}

                      {/* Action cell */}
                      <TableCell align="right" sx={{ py: 1.5 }}>
                        <Tooltip title={t('Thêm provider khác cho tài khoản này', 'Add another provider for this account')}>
                          <IconButton
                            size="small"
                            color="primary"
                            onClick={() => openQuickAddForAccount(row)}
                          >
                            <AddOutlined fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          ) : (
            /* VIEW MODE: CARDS GRID */
            <Grid container spacing={2}>
              {filteredUserQuotas.map((quota) => {
                const platform = platforms.find((p) => p.key === quota.platform_key) || {
                  key: quota.platform_key,
                  name: quota.platform_key.toUpperCase(),
                  mark: 'AI',
                  color: '#94a3b8',
                }
                const quotaWindows = quota.quota_windows ?? []
                const knownWindows = quotaWindows.filter((window) => window.usage_known !== false && window.remaining_percent != null)
                const percentRemaining = knownWindows.length
                  ? Math.min(...knownWindows.map((window) => window.remaining_percent as number))
                  : quotaWindows.length
                    ? null
                    : getQuotaPercent(quota.quota_remaining, quota.quota_limit)
                const isExhausted = percentRemaining === 0 || (!quotaWindows.length && quota.status === 'EXHAUSTED')
                const isCooldown = quota.status === 'COOLDOWN'
                const isQuotaUnknown = quotaWindows.length > 0 && !knownWindows.length
                const lastObservedAt = quota.telemetry_json?.observed_at ?? null
                const isSnapshotStale = quota.source === 'PASSIVE_SYNC' && (
                  !lastObservedAt || Date.now() - Date.parse(lastObservedAt) > 15 * 60 * 1000
                )
                const displayedStatus = isQuotaUnknown ? t('CHƯA RÕ', 'UNKNOWN') : quota.status

                return (
                  <Grid item xs={12} md={6} lg={4} key={quota.id}>
                    <Card
                      variant="outlined"
                      sx={{
                        height: '100%',
                        borderRadius: 3,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                        borderColor: isExhausted ? 'error.light' : isCooldown ? 'warning.light' : 'divider',
                      }}
                    >
                      <CardContent sx={{ p: 2.5 }}>
                        <Stack spacing={2}>
                          {/* Header row */}
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                              <Box
                                sx={{
                                  display: 'grid',
                                  placeItems: 'center',
                                  width: 42,
                                  height: 42,
                                  borderRadius: 2.5,
                                  bgcolor: `${platform.color}15`,
                                  color: platform.color,
                                  fontSize: 22,
                                  fontWeight: 700,
                                }}
                              >
                                {platform.mark}
                              </Box>
                              <Box>
                                <Typography fontWeight={700} variant="subtitle1">
                                  {quota.account_name}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {platform.name}
                                </Typography>
                              </Box>
                            </Box>
                            <Stack direction="row" spacing={0.5}>
                              <Chip
                                size="small"
                                label={quota.plan_tier}
                                sx={{ fontWeight: 650, fontSize: 11 }}
                                color="secondary"
                                variant="outlined"
                              />
                              <Chip
                                size="small"
                                label={displayedStatus}
                                color={isQuotaUnknown ? 'default' : isExhausted ? 'error' : isCooldown ? 'warning' : 'success'}
                                sx={{ fontWeight: 650, fontSize: 11 }}
                              />
                            </Stack>
                          </Box>

                          {/* Email & Source */}
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Typography variant="body2" color="text.secondary" sx={{ textOverflow: 'ellipsis', overflow: 'hidden' }}>
                              {quota.user_email || t('Không có email', 'No email linked')}
                            </Typography>
                            <Stack direction="row" spacing={0.5} alignItems="center">
                              <Chip
                                size="small"
                                variant="outlined"
                                label={quota.source === 'PASSIVE_SYNC' ? t('Tự động', 'Automatic') : t('Thủ công', 'Manual')}
                                color={quota.source === 'PASSIVE_SYNC' ? 'info' : 'default'}
                                sx={{ fontSize: 10, height: 20 }}
                              />
                              {isSnapshotStale ? (
                                <Chip size="small" label={t('Dữ liệu cũ', 'Stale')} color="warning" sx={{ fontSize: 10, height: 20 }} />
                              ) : null}
                            </Stack>
                          </Box>

                          {/* Quota Progress */}
                          <Box sx={{ mt: 1 }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                            <Typography variant="body2" fontWeight={600}>
                                {quotaWindows.length
                                  ? t('Quota còn lại · cửa sổ thấp nhất', 'Quota remaining · tightest window')
                                  : quota.quota_unit === '%'
                                  ? t('Quota còn lại', 'Quota remaining')
                                  : t(
                                    `Còn ${quota.quota_remaining?.toLocaleString() ?? '—'} / ${quota.quota_limit?.toLocaleString() ?? '—'} ${quota.quota_unit}`,
                                    `${quota.quota_remaining?.toLocaleString() ?? '—'} / ${quota.quota_limit?.toLocaleString() ?? '—'} ${quota.quota_unit} remaining`
                                  )}
                              </Typography>
                              <Typography variant="body2" fontWeight={700} color={percentRemaining === null ? 'text.secondary' : isExhausted ? 'error.main' : isCooldown ? 'warning.main' : 'primary.main'}>
                                {percentRemaining === null ? t('Chưa rõ', 'Unknown') : formatPercent(percentRemaining, lang)}
                              </Typography>
                            </Box>
                            <LinearProgress
                              variant={percentRemaining === null ? 'indeterminate' : 'determinate'}
                              value={percentRemaining ?? undefined}
                              color={isExhausted ? 'error' : isCooldown ? 'warning' : percentRemaining !== null && percentRemaining < 25 ? 'warning' : 'primary'}
                              sx={{ height: 8, borderRadius: 4 }}
                            />
                          </Box>

                          {quotaWindows.length ? (
                            <>
                              <Button
                                size="small"
                                variant="text"
                                endIcon={<ExpandMoreOutlined sx={{ transform: expandedQuotaDetails.has(quota.id) ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 150ms ease' }} />}
                                onClick={() => setExpandedQuotaDetails((current) => {
                                  const next = new Set(current)
                                  if (next.has(quota.id)) next.delete(quota.id)
                                  else next.add(quota.id)
                                  return next
                                })}
                                aria-expanded={expandedQuotaDetails.has(quota.id)}
                              >
                                {expandedQuotaDetails.has(quota.id)
                                  ? t('Ẩn chi tiết', 'Hide details')
                                  : t(`Xem ${quotaWindows.length} cửa sổ quota`, `Show ${quotaWindows.length} quota windows`)}
                              </Button>
                              <Collapse in={expandedQuotaDetails.has(quota.id)}>
                                <Stack spacing={1} sx={{ pt: 0.5 }}>
                                  {quotaWindows.map((window, index) => (
                                    <Box key={`${window.limit_id ?? 'limit'}-${window.scope ?? ''}-${index}`} sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                                      <Box sx={{ minWidth: 0 }}>
                                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                          {window.label}{window.scope ? ` · ${window.scope}` : ''}
                                        </Typography>
                                        {window.resets_at ? (
                                          <Typography variant="caption" color="text.secondary">{formatReset(window.resets_at, lang)}</Typography>
                                        ) : null}
                                      </Box>
                                      <Typography variant="caption" fontWeight={700} sx={{ flexShrink: 0 }}>
                                        {window.usage_known !== false && window.remaining_percent != null ? formatPercent(window.remaining_percent, lang) : t('Chưa rõ', 'Unknown')}
                                      </Typography>
                                    </Box>
                                  ))}
                                  {lastObservedAt ? (
                                    <Typography variant="caption" color="text.secondary">
                                      {t('Đồng bộ gần nhất:', 'Last collected:')} {formatReset(lastObservedAt, lang)}
                                    </Typography>
                                  ) : null}
                                </Stack>
                              </Collapse>
                            </>
                          ) : null}

                          {/* Reset Time */}
                          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', pt: 0.5 }}>
                            <ScheduleOutlined fontSize="small" color="action" />
                            <Box>
                              <Typography variant="caption" color="text.secondary">
                                {t('Reset vào lúc:', 'Refreshes at:')}{' '}
                                <Typography component="span" variant="caption" fontWeight={650} color="text.primary">
                                  {formatReset(quota.reset_at, lang)}
                                </Typography>
                              </Typography>
                            </Box>
                          </Box>

                          {quota.note && (
                            <Typography variant="caption" color="text.secondary" sx={{ bgcolor: 'action.hover', p: 1, borderRadius: 1.5 }}>
                              {quota.note}
                            </Typography>
                          )}

                          {/* Missing-platform quick-add row */}
                          {(() => {
                            const missingPlatforms = knownPlatforms.filter(
                              (p) => p.key !== quota.platform_key && !(userQuotasQuery.data ?? []).some(
                                (q) => q.account_name === quota.account_name && q.platform_key === p.key
                              )
                            )
                            if (missingPlatforms.length === 0) return null
                            return (
                              <Stack direction="row" spacing={0.5} alignItems="center" flexWrap="wrap">
                                <Typography variant="caption" color="text.disabled" sx={{ mr: 0.25 }}>
                                  {t('Thêm nhanh:', 'Quick add:')}
                                </Typography>
                                {missingPlatforms.map((p) => (
                                  <Chip
                                    key={p.key}
                                    size="small"
                                    label={`+ ${p.name}`}
                                    onClick={() => openQuickAddForAccount(quota, p.key)}
                                    variant="outlined"
                                    sx={{
                                      fontSize: '0.68rem',
                                      height: 20,
                                      borderColor: p.color,
                                      color: p.color,
                                      cursor: 'pointer',
                                      '&:hover': { bgcolor: `${p.color}15` },
                                    }}
                                  />
                                ))}
                              </Stack>
                            )
                          })()}
                        </Stack>
                      </CardContent>

                      <Divider />

                      {/* Card Actions */}
                      <Box sx={{ p: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Stack direction="row" spacing={0.5} flexWrap="wrap">
                          {['codex', 'copilot'].includes(quota.platform_key) ? (
                            <Tooltip title={quota.agent_paired
                              ? t(`Quản lý kết nối tự động ${quota.platform_key.toUpperCase()}`, `Manage ${quota.platform_key} auto sync`)
                              : t(`Kết nối tự động ${quota.platform_key.toUpperCase()} trên máy`, `Connect ${quota.platform_key} auto sync on computer`)}>
                              <Button size="small" variant="outlined" startIcon={<LinkOutlined />} onClick={() => openAgentDialog(quota)}>
                                {quota.agent_paired ? t(`Agent ${quota.platform_key.toUpperCase()}`, `${quota.platform_key} Agent`) : t('Kết nối tự động', 'Connect auto sync')}
                              </Button>
                            </Tooltip>
                          ) : null}
                        </Stack>
                        <Stack direction="row" spacing={0.5}>
                          {(() => {
                            const hasMissing = knownPlatforms.some(
                              (p) => !(userQuotasQuery.data ?? []).some(
                                (q) => q.account_name === quota.account_name && q.platform_key === p.key
                              )
                            )
                            if (!hasMissing) return null
                            return (
                              <Tooltip title={t('Thêm provider khác cho tài khoản này', 'Add another provider for this account')}>
                                <IconButton size="small" color="primary" onClick={() => openQuickAddForAccount(quota)}>
                                  <AddOutlined fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            )
                          })()}
                          <IconButton size="small" onClick={() => openUserQuotaEditor(quota)}>
                            <EditOutlined fontSize="small" />
                          </IconButton>
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => {
                              if (window.confirm(t(`Bạn có chắc muốn xoá quota của "${quota.account_name}"?`, `Delete quota for "${quota.account_name}"?`))) {
                                deleteUserQuotaMutation.mutate(quota.id)
                              }
                            }}
                          >
                            <DeleteOutline fontSize="small" />
                          </IconButton>
                        </Stack>
                      </Box>
                    </Card>
                  </Grid>
                )
              })}
            </Grid>
          )}

      {/* DIALOG: USER QUOTA (ADD / EDIT) */}
      <Dialog
        open={userQuotaDialogOpen}
        onClose={() => { setUserQuotaDialogOpen(false); setQuickAddSourceAccount(null) }}
        fullWidth
        maxWidth="sm"
        PaperProps={{ sx: { borderRadius: '20px', p: 1, maxHeight: 'calc(100% - 32px)' } }}
      >
        <DialogTitle sx={{ fontWeight: 800, fontSize: '1.2rem', pb: 1 }}>
          {userQuotaDraft?.id
            ? t('Cập nhật Thông Tin AI Agent & Quota', 'Edit AI Agent & Quota')
            : t('Thêm AI Agent & Quota Mới', 'Add New AI Agent & Quota')}
        </DialogTitle>
        {userQuotaDraft && (
          <>
            <DialogContent>
              <Stack spacing={2.2} sx={{ pt: 1 }}>
                {/* Quick-add banner / hint */}
                {quickAddSourceAccount ? (
                  <Alert severity="success" sx={{ py: 0.75, px: 1.5, borderRadius: 2, fontSize: '0.82rem', fontWeight: 600 }}>
                    📋 {t(
                      `Thêm provider mới cho tài khoản: ${quickAddSourceAccount}`,
                      `Adding a new provider for account: ${quickAddSourceAccount}`
                    )}
                  </Alert>
                ) : (
                  <Alert severity="info" sx={{ py: 0.75, px: 1.5, borderRadius: 2, fontSize: '0.8rem' }}>
                    {t(
                      '💡 Cơ chế reset: Codex, Cursor, Copilot (Free: 1 tháng reset · Pro: 1 tuần reset) | Google Antigravity: 1 tuần reset 1 lần',
                      '💡 Reset rules: Codex, Cursor, Copilot (Free: 1 month · Pro: 1 week) | Google Antigravity: Every 1 week'
                    )}
                  </Alert>
                )}

                <TextField
                  select
                  label={t('Nền tảng AI Agent', 'AI Agent Platform')}
                  value={userQuotaDraft.platform_key}
                  onChange={(e) => {
                    const nextPlatform = e.target.value
                    const calculated = computeRecommendedResetDate(nextPlatform, userQuotaDraft.plan_tier)
                    setUserQuotaDraft({
                      ...userQuotaDraft,
                      platform_key: nextPlatform,
                      quota_windows: userQuotaDraft.quota_windows.map((w, idx) => idx === 0 && !w.resets_at ? { ...w, resets_at: calculated } : w),
                    })
                  }}
                  helperText={quickAddSourceAccount
                    ? t('Chỉ hiển thị platform chưa có cho tài khoản này.', 'Only showing platforms not yet registered for this account.')
                    : undefined}
                >
                  {(quickAddSourceAccount
                    ? platforms.filter((p) => !(userQuotasQuery.data ?? []).some((q) => q.account_name === quickAddSourceAccount && q.platform_key === p.key))
                    : platforms
                  ).map((p) => (
                    <MenuItem key={p.key} value={p.key}>
                      {p.name}
                    </MenuItem>
                  ))}
                </TextField>

                <TextField
                  fullWidth
                  label={t('Tên nhận biết tài khoản *', 'Account label *')}
                  value={userQuotaDraft.account_name}
                  onChange={(e) => setUserQuotaDraft({ ...userQuotaDraft, account_name: e.target.value })}
                  required
                  disabled={Boolean(quickAddSourceAccount)}
                  placeholder={t('Codex cá nhân, Cursor công ty', 'Example: Personal Codex, Work Cursor')}
                  helperText={quickAddSourceAccount
                    ? t('Tài khoản đã xác định, không thể đổi khi nhập nhanh.', 'Account is locked when quick-adding.')
                    : t('Đây là tên bạn tự đặt để phân biệt tài khoản, không cần lấy mã từ IDE/CLI.', 'Choose a label to tell accounts apart; no ID is required from the IDE/CLI.')}
                />

                <TextField
                  fullWidth
                  label={t('Email liên kết (tuỳ chọn)', 'Linked Email (optional)')}
                  type="email"
                  value={userQuotaDraft.user_email}
                  onChange={(e) => setUserQuotaDraft({ ...userQuotaDraft, user_email: e.target.value })}
                  placeholder="user@example.com"
                />

                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
                  <Box>
                    <TextField
                      fullWidth
                      label={t('Gói dịch vụ', 'Plan')}
                      value={userQuotaDraft.plan_tier}
                      onChange={(e) => {
                        const nextPlan = e.target.value
                        const calculated = computeRecommendedResetDate(userQuotaDraft.platform_key, nextPlan)
                        setUserQuotaDraft({
                          ...userQuotaDraft,
                          plan_tier: nextPlan,
                          reset_at: calculated,
                          quota_windows: userQuotaDraft.quota_windows.map((w) => ({ ...w, resets_at: calculated })),
                        })
                      }}
                      placeholder={t('Free, Pro, Ultra', 'Example: Free, Pro, Ultra')}
                    />
                    <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 0.75, flexWrap: 'wrap' }}>
                      <Chip
                        size="small"
                        label="Free"
                        clickable
                        variant={userQuotaDraft.plan_tier.toLowerCase() === 'free' ? 'filled' : 'outlined'}
                        color={userQuotaDraft.plan_tier.toLowerCase() === 'free' ? 'primary' : 'default'}
                        onClick={() => {
                          const calculated = computeRecommendedResetDate(userQuotaDraft.platform_key, 'Free')
                          setUserQuotaDraft({
                            ...userQuotaDraft,
                            plan_tier: 'Free',
                            reset_at: calculated,
                            quota_windows: userQuotaDraft.quota_windows.map((w) => ({ ...w, resets_at: calculated })),
                          })
                        }}
                        sx={{ fontSize: '0.72rem', height: 22 }}
                      />
                      <Chip
                        size="small"
                        label="Pro"
                        clickable
                        variant={userQuotaDraft.plan_tier.toLowerCase() === 'pro' ? 'filled' : 'outlined'}
                        color={userQuotaDraft.plan_tier.toLowerCase() === 'pro' ? 'primary' : 'default'}
                        onClick={() => {
                          const calculated = computeRecommendedResetDate(userQuotaDraft.platform_key, 'Pro')
                          setUserQuotaDraft({
                            ...userQuotaDraft,
                            plan_tier: 'Pro',
                            reset_at: calculated,
                            quota_windows: userQuotaDraft.quota_windows.map((w) => ({ ...w, resets_at: calculated })),
                          })
                        }}
                        sx={{ fontSize: '0.72rem', height: 22 }}
                      />
                      <Button
                        size="small"
                        variant="text"
                        onClick={() => {
                          const calculated = computeRecommendedResetDate(userQuotaDraft.platform_key, userQuotaDraft.plan_tier)
                          setUserQuotaDraft({
                            ...userQuotaDraft,
                            reset_at: calculated,
                            quota_windows: userQuotaDraft.quota_windows.map((w) => ({ ...w, resets_at: calculated })),
                          })
                        }}
                        sx={{ fontSize: '0.72rem', py: 0, px: 0.5, minWidth: 0, textTransform: 'none' }}
                      >
                        ⚡ {t('Tính ngày chuẩn', 'Standard reset')}
                      </Button>
                    </Stack>
                  </Box>

                  <TextField
                    select
                    fullWidth
                    label={t('Trạng thái', 'Status')}
                    value={userQuotaDraft.status}
                    onChange={(e) =>
                      setUserQuotaDraft({
                        ...userQuotaDraft,
                        status: e.target.value as 'ACTIVE' | 'COOLDOWN' | 'EXHAUSTED',
                      })
                    }
                  >
                    <MenuItem value="ACTIVE">ACTIVE (Khả dụng)</MenuItem>
                    <MenuItem value="COOLDOWN">COOLDOWN (Đang hạ nhiệt)</MenuItem>
                    <MenuItem value="EXHAUSTED">EXHAUSTED (Hết quota)</MenuItem>
                  </TextField>
                </Box>

                {/* Primary Quota % & Reset 24h */}
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, bgcolor: 'action.hover', p: 1.5, borderRadius: 2.5 }}>
                  {/* Quota % */}
                  <Box>
                    <TextField
                      fullWidth
                      type="number"
                      label={t('Quota còn lại (%)', 'Quota remaining (%)')}
                      value={userQuotaDraft.remaining_percent}
                      onChange={(e) => {
                        const val = e.target.value === '' ? '' : String(Math.min(100, Math.max(0, Number(e.target.value))))
                        setUserQuotaDraft({
                          ...userQuotaDraft,
                          remaining_percent: val,
                          status: val === '0' ? 'EXHAUSTED' : userQuotaDraft.status === 'EXHAUSTED' ? 'ACTIVE' : userQuotaDraft.status,
                        })
                      }}
                      inputProps={{ min: 0, max: 100, step: 1 }}
                      helperText={t('Để trống nếu chưa rõ % sử dụng', 'Leave empty if unknown')}
                    />
                    <Stack direction="row" spacing={0.75} sx={{ mt: 0.75, flexWrap: 'wrap' }}>
                      {['100', '75', '50', '25', '0'].map((pct) => (
                        <Chip
                          key={pct}
                          size="small"
                          label={`${pct}%`}
                          clickable
                          variant={userQuotaDraft.remaining_percent === pct ? 'filled' : 'outlined'}
                          color={pct === '0' ? 'error' : pct === '100' ? 'success' : 'default'}
                          onClick={() => setUserQuotaDraft({
                            ...userQuotaDraft,
                            remaining_percent: pct,
                            status: pct === '0' ? 'EXHAUSTED' : userQuotaDraft.status === 'EXHAUSTED' ? 'ACTIVE' : userQuotaDraft.status,
                          })}
                          sx={{ fontSize: '0.72rem', height: 22 }}
                        />
                      ))}
                    </Stack>
                  </Box>

                  {/* Reset At */}
                  <Box>
                    <TextField
                      fullWidth
                      label={t('Thời điểm reset (24h)', 'Reset time (24h)')}
                      type="datetime-local"
                      value={userQuotaDraft.reset_at}
                      onChange={(e) => setUserQuotaDraft({ ...userQuotaDraft, reset_at: e.target.value })}
                      InputLabelProps={{ shrink: true }}
                      helperText={
                        userQuotaDraft.reset_at
                          ? `📅 ${t('Định dạng 24h:', '24h format:')} ${format24hReset(userQuotaDraft.reset_at)}`
                          : t('Chưa đặt ngày reset', 'No reset date set')
                      }
                    />
                    <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 0.75, flexWrap: 'wrap' }}>
                      <Button
                        size="small"
                        variant="text"
                        onClick={() => {
                          const calculated = computeRecommendedResetDate(userQuotaDraft.platform_key, userQuotaDraft.plan_tier)
                          setUserQuotaDraft({ ...userQuotaDraft, reset_at: calculated })
                        }}
                        sx={{ fontSize: '0.72rem', py: 0, px: 0.5, minWidth: 0, textTransform: 'none' }}
                      >
                        ⚡ {t('Tính tự động theo gói', 'Auto calculate')}
                      </Button>
                    </Stack>
                  </Box>
                </Box>

                {/* Advanced Multi-window Section (Collapsible) */}
                <Box sx={{ borderTop: 1, borderColor: 'divider', pt: 1 }}>
                  <Button
                    size="small"
                    variant="text"
                    endIcon={<ExpandMoreOutlined sx={{ transform: userQuotaDraft.show_advanced ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 150ms ease' }} />}
                    onClick={() => setUserQuotaDraft({ ...userQuotaDraft, show_advanced: !userQuotaDraft.show_advanced })}
                    sx={{ textTransform: 'none', color: 'text.secondary', fontSize: '0.8rem', px: 0 }}
                  >
                    {userQuotaDraft.show_advanced
                      ? t('Ẩn cấu hình nhiều cửa sổ quota nâng cao', 'Hide advanced quota windows')
                      : t('⚙️ Nâng cao: Cấu hình chia nhỏ cửa sổ quota (Gemini, Claude, GPT...)', '⚙️ Advanced: Multi-window quota breakdown')}
                  </Button>

                  <Collapse in={userQuotaDraft.show_advanced}>
                    <Box sx={{ pt: 1.5 }}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                        <Box>
                          <Typography fontWeight={700} variant="body2">{t('Các cửa sổ quota con', 'Quota sub-windows')}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {t('Dùng khi nền tảng chia quota riêng biệt cho từng nhóm model.', 'Used when platform splits quota separately by model group.')}
                          </Typography>
                        </Box>
                        <Button
                          size="small"
                          startIcon={<AddOutlined />}
                          onClick={() => setUserQuotaDraft({
                            ...userQuotaDraft,
                            quota_windows: [...userQuotaDraft.quota_windows, { key: `window-${Date.now()}`, label: '', scope: '', remaining_percent: '', resets_at: '', editing: true }],
                          })}
                        >
                          {t('Thêm cửa sổ', 'Add window')}
                        </Button>
                      </Stack>
                      <Stack spacing={1.5}>
                        {userQuotaDraft.quota_windows.map((window, index) => (
                          <Card key={window.key} variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                            <Stack spacing={1}>
                              <Stack direction="row" spacing={1} alignItems="center">
                                <Box sx={{ flex: 1, minWidth: 0 }}>
                                  <Typography fontWeight={700} variant="body2" noWrap>
                                    {window.label.trim() || t(`Cửa sổ ${index + 1}`, `Window ${index + 1}`)}
                                    {window.scope.trim() ? ` · ${window.scope.trim()}` : ''}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary" noWrap>
                                    {window.remaining_percent === '' ? t('Quota chưa rõ', 'Quota unknown') : formatPercent(Number(window.remaining_percent), lang)}
                                    {window.resets_at ? ` · ${formatReset(window.resets_at)}` : ''}
                                  </Typography>
                                </Box>
                                <Button
                                  size="small"
                                  startIcon={window.editing ? <CheckOutlined /> : <EditOutlined />}
                                  onClick={() => setUserQuotaDraft({
                                    ...userQuotaDraft,
                                    quota_windows: userQuotaDraft.quota_windows.map((item) => item.key === window.key ? { ...item, editing: !item.editing } : item),
                                  })}
                                >
                                  {window.editing ? t('Xong', 'Done') : t('Sửa', 'Edit')}
                                </Button>
                                <IconButton
                                  size="small"
                                  aria-label={t('Xóa cửa sổ quota', 'Remove quota window')}
                                  onClick={() => setUserQuotaDraft({
                                    ...userQuotaDraft,
                                    quota_windows: userQuotaDraft.quota_windows.filter((item) => item.key !== window.key),
                                  })}
                                >
                                  <DeleteOutline fontSize="small" />
                                </IconButton>
                              </Stack>
                              <Collapse in={window.editing}>
                                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5, pt: 1 }}>
                                  <TextField
                                    fullWidth
                                    required
                                    label={t('Tên cửa sổ / chu kỳ', 'Window / period name')}
                                    value={window.label}
                                    placeholder={t('5 giờ, hàng tuần', 'Example: 5-hour, weekly')}
                                    onChange={(event) => setUserQuotaDraft({
                                      ...userQuotaDraft,
                                      quota_windows: userQuotaDraft.quota_windows.map((item) => item.key === window.key ? { ...item, label: event.target.value } : item),
                                    })}
                                  />
                                  <TextField
                                    fullWidth
                                    label={t('Nhóm model (tuỳ chọn)', 'Model group (optional)')}
                                    value={window.scope}
                                    placeholder={t('Gemini, Claude + GPT', 'Example: Gemini, Claude + GPT')}
                                    onChange={(event) => setUserQuotaDraft({
                                      ...userQuotaDraft,
                                      quota_windows: userQuotaDraft.quota_windows.map((item) => item.key === window.key ? { ...item, scope: event.target.value } : item),
                                    })}
                                  />
                                  <TextField
                                    fullWidth
                                    type="number"
                                    label={t('Quota còn lại (%)', 'Quota remaining (%)')}
                                    value={window.remaining_percent}
                                    inputProps={{ min: 0, max: 100, step: 0.1 }}
                                    onChange={(event) => setUserQuotaDraft({
                                      ...userQuotaDraft,
                                      quota_windows: userQuotaDraft.quota_windows.map((item) => item.key === window.key ? { ...item, remaining_percent: event.target.value === '' ? '' : String(Math.min(100, Math.max(0, Number(event.target.value)))) } : item),
                                    })}
                                  />
                                  <TextField
                                    fullWidth
                                    label={t('Reset cửa sổ này (24h)', 'This window resets at (24h)')}
                                    type="datetime-local"
                                    value={window.resets_at}
                                    onChange={(event) => setUserQuotaDraft({
                                      ...userQuotaDraft,
                                      quota_windows: userQuotaDraft.quota_windows.map((item) => item.key === window.key ? { ...item, resets_at: event.target.value } : item),
                                    })}
                                    InputLabelProps={{ shrink: true }}
                                    helperText={window.resets_at ? `📅 24h: ${format24hReset(window.resets_at)}` : undefined}
                                  />
                                </Box>
                              </Collapse>
                            </Stack>
                          </Card>
                        ))}
                      </Stack>
                    </Box>
                  </Collapse>
                </Box>

                <TextField
                  fullWidth
                  label={t('Ghi chú', 'Note')}
                  value={userQuotaDraft.note}
                  onChange={(e) => setUserQuotaDraft({ ...userQuotaDraft, note: e.target.value })}
                  multiline
                  minRows={2}
                  inputProps={{ maxLength: 500 }}
                />

                {saveUserQuotaMutation.isError && (
                  <Alert severity="error">{t('Không thể lưu quota. Vui lòng thử lại.', 'Failed to save quota. Please try again.')}</Alert>
                )}
              </Stack>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2 }}>
              <Button onClick={() => { setUserQuotaDialogOpen(false); setQuickAddSourceAccount(null) }}>{t('Hủy', 'Cancel')}</Button>
              <Button
                variant="contained"
                disabled={
                  !userQuotaDraft.account_name.trim() ||
                  (userQuotaDraft.remaining_percent !== '' && (!Number.isFinite(Number(userQuotaDraft.remaining_percent)) || Number(userQuotaDraft.remaining_percent) < 0 || Number(userQuotaDraft.remaining_percent) > 100)) ||
                  (userQuotaDraft.show_advanced && (
                    userQuotaDraft.quota_windows.length === 0 ||
                    userQuotaDraft.quota_windows.some((window) => !window.label.trim()) ||
                    userQuotaDraft.quota_windows.some((window) => window.remaining_percent !== '' && (!Number.isFinite(Number(window.remaining_percent)) || Number(window.remaining_percent) < 0 || Number(window.remaining_percent) > 100))
                  )) ||
                  saveUserQuotaMutation.isPending
                }
                onClick={() => saveUserQuotaMutation.mutate(userQuotaDraft)}
              >
                {t('Lưu', 'Save')}
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      <Dialog open={agentDialogOpen} onClose={() => setAgentDialogOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle fontWeight={800}>
          {agentTarget?.platform_key === 'copilot'
            ? t('Kết nối GitHub Copilot để đồng bộ quota', 'Connect GitHub Copilot quota sync')
            : t('Kết nối Codex để đồng bộ quota', 'Connect Codex quota sync')}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Alert severity="info" sx={{ fontSize: '0.82rem', borderRadius: 2 }}>
              🛡️ {t(
                'Chế độ an toàn (On-demand): Agent chỉ chạy kiểm tra 1 lần duy nhất khi bạn bấm chạy lệnh, không chạy ngầm lặp lại, đảm bảo 100% tuân thủ tiêu chuẩn nhà cung cấp.',
                'Safety mode (On-demand): Agent runs a single check only when you execute the command. It does not run continuous polling, ensuring 100% provider compliance.'
              )}
            </Alert>
            <DialogContentText>
              {agentTarget?.platform_key === 'copilot'
                ? t(
                    'Đọc quota và ngày reset từ GitHub Copilot API bằng GitHub CLI (`gh auth token`) hoặc Personal Access Token (PAT). Không đọc mã nguồn hay kho lưu trữ.',
                    'Reads quota and reset dates via GitHub Copilot API using local `gh` CLI or a PAT. It does not read private source code or repositories.'
                  )
                : t(
                    'Đọc quota/reset từ app-server của Codex CLI đã đăng nhập trên máy. Không đọc prompt, mã nguồn hay file credential.',
                    'Reads quota/reset data from the signed-in Codex app-server. It does not read prompts, source code, or credential files.'
                  )}
            </DialogContentText>
            {agentTarget?.agent_paired && !agentToken ? (
              <Alert severity="success">
                {agentTarget.agent_last_seen_at
                  ? t(`Đã ghép nối · đồng bộ gần nhất ${formatReset(agentTarget.agent_last_seen_at, lang)}`, `Paired · last sync ${formatReset(agentTarget.agent_last_seen_at, lang)}`)
                  : t('Đã ghép nối · đang chờ lần đồng bộ đầu tiên.', 'Paired · waiting for the first sync.')}
              </Alert>
            ) : null}
            {agentToken ? (
              <>
                <Alert severity="warning">
                  {t('Mã chỉ hiển thị lần này. Hãy giữ bí mật; tạo mã mới sẽ thu hồi mã cũ.', 'This token is shown once. Keep it private; creating another token revokes this one.')}
                </Alert>
                <TextField fullWidth label={t('Mã ghép nối', 'Pairing token')} value={agentToken} InputProps={{ readOnly: true }} />
                {(() => {
                  const isCopilot = agentTarget?.platform_key === 'copilot'
                  const scriptName = isCopilot ? 'copilot_quota_agent.py' : 'codex_quota_agent.py'
                  const runCmd = `$env:AI_HUB_API_URL='${getAiHubApiBaseUrl()}'; $env:CODEX_QUOTA_API_URL='${getAiHubApiBaseUrl()}'; python dev-backend/scripts/${scriptName} --token '${agentToken}'`
                  return (
                    <>
                      <TextField
                        fullWidth
                        multiline
                        minRows={3}
                        label={t('Lệnh PowerShell (chạy tại thư mục dự án)', 'PowerShell command (run from the project folder)')}
                        value={runCmd}
                        InputProps={{ readOnly: true }}
                      />
                      <Button startIcon={<ContentCopyOutlined />} onClick={async () => {
                        await navigator.clipboard.writeText(runCmd)
                        setAgentCopied(true)
                      }}>
                        {agentCopied ? t('Đã sao chép', 'Copied') : t('Sao chép lệnh', 'Copy command')}
                      </Button>
                    </>
                  )
                })()}
              </>
            ) : null}
            {createAgentTokenMutation.isError ? <Alert severity="error">{t('Không thể tạo mã ghép nối.', 'Could not create a pairing token.')}</Alert> : null}
            {revokeAgentTokenMutation.isError ? <Alert severity="error">{t('Không thể thu hồi mã.', 'Could not revoke the token.')}</Alert> : null}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setAgentDialogOpen(false)}>{t('Đóng', 'Close')}</Button>
          {agentTarget?.agent_paired ? (
            <Button color="error" disabled={revokeAgentTokenMutation.isPending} onClick={() => revokeAgentTokenMutation.mutate(agentTarget.id)}>
              {t('Thu hồi kết nối', 'Revoke connection')}
            </Button>
          ) : (
            <Button variant="contained" disabled={!agentTarget || createAgentTokenMutation.isPending} onClick={() => agentTarget && createAgentTokenMutation.mutate(agentTarget.id)}>
              {createAgentTokenMutation.isPending ? t('Đang tạo…', 'Creating…') : t('Tạo mã ghép nối', 'Generate pairing token')}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Stack>
  )
}
