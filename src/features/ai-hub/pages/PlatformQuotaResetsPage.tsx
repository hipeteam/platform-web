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
  LinearProgress,
  MenuItem,
  Stack,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material'
import {
  AddOutlined,
  CheckOutlined,
  DeleteOutline,
  EditOutlined,
  ExpandMoreOutlined,
  LinkOutlined,
  ContentCopyOutlined,
  ScheduleOutlined,
  SmartToyOutlined,
} from '@mui/icons-material'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useLanguage } from '@/lib/language-context'
import {
  createUserQuota,
  createUserQuotaAgentToken,
  deleteUserQuota,
  getAiHubApiBaseUrl,
  revokeUserQuotaAgentToken,
  savePlatformQuotaReset,
  updateUserQuota,
  usePlatformQuotaResets,
  useUserQuotas,
} from '../api'
import type { UserQuotaRecord, UserQuotaWindow } from '../types'

const knownPlatforms = [
  { key: 'codex', name: 'OpenAI Codex', mark: '✳', color: '#10a37f' },
  { key: 'antigravity', name: 'Google Antigravity', mark: '✦', color: '#4285f4' },
  { key: 'cursor', name: 'Cursor', mark: '⌘', color: '#8b5cf6' },
]

type PlatformDraft = {
  platform_key: string
  platform_name: string
  reset_at: string
  timezone: string
  note: string
}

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
  quota_windows: QuotaWindowDraft[]
}

function toLocalInput(iso: string | null) {
  if (!iso) return ''
  const date = new Date(iso)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

function formatReset(iso: string | null, locale: string) {
  if (!iso) return locale === 'vi' ? 'Chưa nhập thời gian' : 'No reset time entered'
  return new Intl.DateTimeFormat(locale === 'vi' ? 'vi-VN' : 'en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(iso))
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

  const [activeTab, setActiveTab] = useState<'users' | 'platforms'>('users')
  const [platformFilter, setPlatformFilter] = useState<string>('all')

  // Platform Query & Mutations
  const platformQuery = usePlatformQuotaResets()
  const [platformDialogOpen, setPlatformDialogOpen] = useState(false)
  const [platformDraft, setPlatformDraft] = useState<PlatformDraft | null>(null)

  const savePlatformMutation = useMutation({
    mutationFn: savePlatformQuotaReset,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['ai-hub', 'platform-quota-resets'] })
      setPlatformDialogOpen(false)
    },
  })

  // User Quota Query & Mutations
  const userQuotasQuery = useUserQuotas()
  const [userQuotaDialogOpen, setUserQuotaDialogOpen] = useState(false)
  const [userQuotaDraft, setUserQuotaDraft] = useState<UserQuotaDraft | null>(null)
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
      const knownRemaining = draft.quota_windows
        .filter((window) => window.remaining_percent !== '')
        .map((window) => Number(window.remaining_percent))
      const resetTimes = draft.quota_windows
        .filter((window) => window.resets_at !== '')
        .map((window) => new Date(window.resets_at).toISOString())
      const payload = {
        platform_key: draft.platform_key,
        account_name: draft.account_name,
        user_email: draft.user_email || undefined,
        plan_tier: draft.plan_tier,
        quota_remaining: knownRemaining.length ? Math.round(Math.min(...knownRemaining)) : null,
        quota_limit: 100,
        quota_unit: '%',
        reset_at: resetTimes.length ? resetTimes.sort()[0] : undefined,
        status: draft.status,
        note: draft.note || undefined,
        quota_windows: draft.quota_windows.map((window) => ({
          label: window.label.trim(),
          scope: window.scope.trim() || undefined,
          remaining_percent: window.remaining_percent === '' ? undefined : Number(window.remaining_percent),
          usage_known: window.remaining_percent !== '',
          resets_at: window.resets_at ? new Date(window.resets_at).toISOString() : undefined,
        })),
      }
      if (draft.id) {
        return updateUserQuota(draft.id, payload)
      }
      return createUserQuota(payload)
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['ai-hub', 'user-quotas'] })
      setUserQuotaDialogOpen(false)
    },
  })

  const deleteUserQuotaMutation = useMutation({
    mutationFn: deleteUserQuota,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['ai-hub', 'user-quotas'] })
    },
  })

  const savedPlatforms = useMemo(
    () => new Map((platformQuery.data ?? []).map((item) => [item.platform_key, item])),
    [platformQuery.data]
  )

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
    const list = userQuotasQuery.data ?? []
    if (platformFilter === 'all') return list
    return list.filter((item) => item.platform_key === platformFilter)
  }, [userQuotasQuery.data, platformFilter])

  const openPlatformEditor = (platform?: (typeof platforms)[number]) => {
    const existing = platform ? savedPlatforms.get(platform.key) : undefined
    setPlatformDraft({
      platform_key: platform?.key ?? '',
      platform_name: existing?.platform_name ?? platform?.name ?? '',
      reset_at: toLocalInput(existing?.reset_at ?? null),
      timezone: existing?.timezone ?? 'Asia/Ho_Chi_Minh',
      note: existing?.note ?? '',
    })
    setPlatformDialogOpen(true)
  }

  const openUserQuotaEditor = (quota?: UserQuotaRecord) => {
    if (quota) {
      const existingWindows = quota.quota_windows ?? []
      const windows = existingWindows.length
        ? existingWindows.map(toWindowDraft)
        : quota.quota_remaining !== null
          ? [{
            key: `legacy-${quota.id}`,
            label: 'Quota',
            scope: '',
            remaining_percent: String(getQuotaPercent(quota.quota_remaining, quota.quota_limit) ?? ''),
            resets_at: toLocalInput(quota.reset_at),
            editing: true,
          }]
          : [{ key: `new-${quota.id}`, label: '', scope: '', remaining_percent: '', resets_at: '', editing: true }]
      setUserQuotaDraft({
        id: quota.id,
        platform_key: quota.platform_key,
        account_name: quota.account_name,
        user_email: quota.user_email ?? '',
        plan_tier: quota.plan_tier,
        status: quota.status,
        note: quota.note ?? '',
        quota_windows: windows,
      })
    } else {
      setUserQuotaDraft({
        platform_key: 'codex',
        account_name: '',
        user_email: '',
        plan_tier: 'Free',
        status: 'ACTIVE',
        note: '',
        quota_windows: [{ key: `new-${Date.now()}`, label: '', scope: '', remaining_percent: '', resets_at: '', editing: true }],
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
        <Stack direction="row" spacing={1.5}>
          {activeTab === 'users' ? (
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
          ) : (
            <Button
              variant="contained"
              startIcon={<AddOutlined />}
              onClick={() => openPlatformEditor()}
              sx={{
                background: 'linear-gradient(135deg, #38bdf8, #2563eb)',
                fontWeight: 800,
                borderRadius: '12px',
                px: 1.75,
                py: 0.75,
                boxShadow: '0 4px 16px rgba(37, 99, 235, 0.35)',
              }}
            >
              {t('Thêm Nền Tảng AI', 'Add AI Platform')}
            </Button>
          )}
        </Stack>
      </Box>

      {/* Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs
          value={activeTab}
          onChange={(_, val) => setActiveTab(val)}
          variant="scrollable"
          scrollButtons="auto"
          allowScrollButtonsMobile
          sx={{ minHeight: 40, '& .MuiTabs-indicator': { height: 2 } }}
        >
          <Tab
            icon={<SmartToyOutlined sx={{ fontSize: 17 }} />}
            iconPosition="start"
            value="users"
            label={t('Tài khoản & Quota', 'Accounts & Quota')}
            sx={{ minHeight: 40, py: 0.5, fontWeight: 700, textTransform: 'none', fontSize: '0.84rem' }}
          />
          <Tab
            icon={<ScheduleOutlined sx={{ fontSize: 17 }} />}
            iconPosition="start"
            value="platforms"
            label={t('Lịch reset', 'Reset schedules')}
            sx={{ minHeight: 40, py: 0.5, fontWeight: 700, textTransform: 'none', fontSize: '0.84rem' }}
          />
        </Tabs>
      </Box>

      {/* TAB 1: USER QUOTAS */}
      {activeTab === 'users' && (
        <Stack spacing={1.25}>
          {/* Filter Bar */}
          <Stack direction="row" spacing={0.75} alignItems="center" sx={{ flexWrap: 'wrap' }}>
            <Chip
              size="small"
              label={t('Tất cả', 'All')}
              clickable
              color={platformFilter === 'all' ? 'primary' : 'default'}
              onClick={() => setPlatformFilter('all')}
            />
            {platforms.map((p) => (
              <Chip
                key={p.key}
                label={p.name}
                clickable
                color={platformFilter === p.key ? 'primary' : 'default'}
                onClick={() => setPlatformFilter(p.key)}
                size="small"
              />
            ))}
          </Stack>

          {/* User Quotas Grid */}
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
          ) : (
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
                        </Stack>
                      </CardContent>

                      <Divider />

                      {/* Card Actions */}
                      <Box sx={{ p: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Stack direction="row" spacing={0.5} flexWrap="wrap">
                          {quota.platform_key === 'codex' ? (
                            <Tooltip title={quota.agent_paired
                              ? t('Quản lý kết nối tự động Codex', 'Manage Codex auto sync')
                              : t('Kết nối Codex CLI trên máy đang đăng nhập', 'Connect the signed-in Codex CLI on a computer')}>
                              <Button size="small" variant="outlined" startIcon={<LinkOutlined />} onClick={() => openAgentDialog(quota)}>
                                {quota.agent_paired ? t('Agent Codex', 'Codex Agent') : t('Kết nối tự động', 'Connect auto sync')}
                              </Button>
                            </Tooltip>
                          ) : null}
                        </Stack>
                        <Stack direction="row" spacing={0.5}>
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
        </Stack>
      )}

      {/* TAB 2: SYSTEM PLATFORM RESETS */}
      {activeTab === 'platforms' && (
        <Stack spacing={2.5}>
          <Alert severity="info">
            {t(
              'Lịch reset theo chu kỳ chung của từng hãng AI (OpenAI Codex, Google Antigravity, Cursor) được quản trị viên thiết lập.',
              'Global vendor refresh schedule configured by administrators.'
            )}
          </Alert>
          <Grid container spacing={2}>
            {platforms.map((platform) => {
              const item = savedPlatforms.get(platform.key)
              return (
                <Grid item xs={12} md={6} lg={4} key={platform.key}>
                  <Card variant="outlined" sx={{ height: '100%', borderRadius: 3 }}>
                    <CardContent sx={{ p: 2.5 }}>
                      <Stack spacing={2.5}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <Box
                            sx={{
                              display: 'grid',
                              placeItems: 'center',
                              width: 44,
                              height: 44,
                              borderRadius: 2.5,
                              bgcolor: `${platform.color}18`,
                              color: platform.color,
                              fontSize: 23,
                              fontWeight: 700,
                            }}
                          >
                            {platform.mark}
                          </Box>
                          <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Typography fontWeight={700}>{item?.platform_name ?? platform.name}</Typography>
                            <Typography variant="caption" color="text.secondary">
                              {platform.key}
                            </Typography>
                          </Box>
                          <Chip
                            size="small"
                            label={item?.source === 'AUTOMATIC' ? t('Tự động', 'Automatic') : t('Thủ công', 'Manual')}
                            variant="outlined"
                          />
                        </Box>
                        <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
                          <ScheduleOutlined color="action" fontSize="small" />
                          <Box>
                            <Typography variant="body2" fontWeight={650}>
                              {formatReset(item?.reset_at ?? null, lang)}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {item?.timezone ?? 'Asia/Ho_Chi_Minh'}
                            </Typography>
                          </Box>
                        </Box>
                        {item?.note ? (
                          <Typography variant="body2" color="text.secondary">
                            {item.note}
                          </Typography>
                        ) : null}
                        <Button startIcon={<EditOutlined />} variant="outlined" onClick={() => openPlatformEditor(platform)}>
                          {t('Cập nhật thời gian', 'Update reset time')}
                        </Button>
                      </Stack>
                    </CardContent>
                  </Card>
                </Grid>
              )
            })}
          </Grid>
        </Stack>
      )}

      {/* DIALOG: USER QUOTA (ADD / EDIT) */}
      <Dialog
        open={userQuotaDialogOpen}
        onClose={() => setUserQuotaDialogOpen(false)}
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
                <TextField
                  select
                  label={t('Nền tảng AI Agent', 'AI Agent Platform')}
                  value={userQuotaDraft.platform_key}
                  onChange={(e) => setUserQuotaDraft({ ...userQuotaDraft, platform_key: e.target.value })}
                >
                  {platforms.map((p) => (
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
                  placeholder={t('Codex cá nhân, Cursor công ty', 'Example: Personal Codex, Work Cursor')}
                  helperText={t('Đây là tên bạn tự đặt để phân biệt tài khoản, không cần lấy mã từ IDE/CLI.', 'Choose a label to tell accounts apart; no ID is required from the IDE/CLI.')}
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
                  <TextField
                    fullWidth
                    label={t('Gói dịch vụ', 'Plan')}
                    value={userQuotaDraft.plan_tier}
                    onChange={(e) => setUserQuotaDraft({ ...userQuotaDraft, plan_tier: e.target.value })}
                    placeholder={t('Google AI Pro, Cursor Ultra', 'Example: Google AI Pro, Cursor Ultra')}
                    helperText={t('Nhập tên gói đúng như nhà cung cấp hiển thị.', 'Use the plan name shown by the provider.')}
                  />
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

                <Box>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                    <Box>
                      <Typography fontWeight={700}>{t('Các cửa sổ quota', 'Quota windows')}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {t('Mỗi nhóm có % và giờ reset riêng. Để trống % nếu chưa rõ.', 'Each pool has its own percentage and reset time. Leave it blank if unknown.')}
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
                                {window.resets_at ? ` · ${formatReset(window.resets_at, lang)}` : ''}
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
                                label={t('Reset cửa sổ này', 'This window resets at')}
                                type="datetime-local"
                                value={window.resets_at}
                                onChange={(event) => setUserQuotaDraft({
                                  ...userQuotaDraft,
                                  quota_windows: userQuotaDraft.quota_windows.map((item) => item.key === window.key ? { ...item, resets_at: event.target.value } : item),
                                })}
                                InputLabelProps={{ shrink: true }}
                              />
                            </Box>
                          </Collapse>
                        </Stack>
                      </Card>
                    ))}
                  </Stack>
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
              <Button onClick={() => setUserQuotaDialogOpen(false)}>{t('Hủy', 'Cancel')}</Button>
              <Button
                variant="contained"
                disabled={
                  !userQuotaDraft.account_name.trim() ||
                  userQuotaDraft.quota_windows.length === 0 ||
                  userQuotaDraft.quota_windows.some((window) => !window.label.trim()) ||
                  userQuotaDraft.quota_windows.some((window) => window.remaining_percent !== '' && (!Number.isFinite(Number(window.remaining_percent)) || Number(window.remaining_percent) < 0 || Number(window.remaining_percent) > 100)) ||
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
        <DialogTitle fontWeight={800}>{t('Kết nối Codex để đồng bộ quota', 'Connect Codex quota sync')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <DialogContentText>
              {t(
                'Agent chạy trên máy đã đăng nhập Codex, đọc quota/reset từ app-server. Không đọc prompt, mã nguồn hay file credential.',
                'Runs on a signed-in Codex device and reads quota/reset data from the app-server. It does not read prompts, source code, or credential files.'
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
                <TextField
                  fullWidth
                  multiline
                  minRows={3}
                  label={t('Lệnh PowerShell (chạy tại thư mục dự án)', 'PowerShell command (run from the project folder)')}
                  value={`$env:CODEX_QUOTA_API_URL='${getAiHubApiBaseUrl()}'; python dev-backend/scripts/codex_quota_agent.py`}
                  InputProps={{ readOnly: true }}
                />
                <Button startIcon={<ContentCopyOutlined />} onClick={async () => {
                  await navigator.clipboard.writeText(`$env:CODEX_QUOTA_API_URL='${getAiHubApiBaseUrl()}'; python dev-backend/scripts/codex_quota_agent.py`)
                  setAgentCopied(true)
                }}>
                  {agentCopied ? t('Đã sao chép', 'Copied') : t('Sao chép lệnh', 'Copy command')}
                </Button>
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

      {/* DIALOG: SYSTEM PLATFORM SCHEDULE EDIT */}
      <Dialog open={platformDialogOpen} onClose={() => setPlatformDialogOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>{t('Cập nhật lịch quota toàn hệ thống', 'Update system quota schedule')}</DialogTitle>
        {platformDraft && (
          <>
            <DialogContent>
              <Stack spacing={2} sx={{ pt: 1 }}>
                <TextField
                  select
                  label={t('Nền tảng', 'Platform')}
                  value={platformDraft.platform_key}
                  onChange={(event) => {
                    const p = platforms.find((entry) => entry.key === event.target.value)
                    setPlatformDraft({
                      ...platformDraft,
                      platform_key: event.target.value,
                      platform_name: p?.name ?? platformDraft.platform_name,
                    })
                  }}
                  disabled={Boolean(savedPlatforms.get(platformDraft.platform_key))}
                >
                  {platforms.map((platform) => (
                    <MenuItem key={platform.key} value={platform.key}>
                      {platform.name}
                    </MenuItem>
                  ))}
                  <MenuItem value="custom">{t('Khác', 'Other')}</MenuItem>
                </TextField>

                {(platformDraft.platform_key === 'custom' ||
                  (!knownPlatforms.some((item) => item.key === platformDraft.platform_key) &&
                    !savedPlatforms.has(platformDraft.platform_key))) && (
                  <TextField
                    label={t('Tên nền tảng', 'Platform name')}
                    value={platformDraft.platform_name}
                    onChange={(e) => setPlatformDraft({ ...platformDraft, platform_name: e.target.value })}
                    required
                  />
                )}

                <TextField
                  label={t('Thời điểm reset', 'Reset time')}
                  type="datetime-local"
                  value={platformDraft.reset_at}
                  onChange={(e) => setPlatformDraft({ ...platformDraft, reset_at: e.target.value })}
                  InputLabelProps={{ shrink: true }}
                />

                <TextField
                  select
                  label={t('Múi giờ', 'Timezone')}
                  value={platformDraft.timezone}
                  onChange={(e) => setPlatformDraft({ ...platformDraft, timezone: e.target.value })}
                >
                  <MenuItem value="Asia/Ho_Chi_Minh">Asia/Ho_Chi_Minh (UTC+7)</MenuItem>
                  <MenuItem value="UTC">UTC</MenuItem>
                  <MenuItem value="America/Los_Angeles">America/Los_Angeles</MenuItem>
                </TextField>

                <TextField
                  label={t('Ghi chú', 'Note')}
                  value={platformDraft.note}
                  onChange={(e) => setPlatformDraft({ ...platformDraft, note: e.target.value })}
                  multiline
                  minRows={2}
                  inputProps={{ maxLength: 1000 }}
                />

                {savePlatformMutation.isError && (
                  <Alert severity="error">{t('Lưu không thành công. Vui lòng thử lại.', 'Could not save changes. Please try again.')}</Alert>
                )}
              </Stack>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2 }}>
              <Button onClick={() => setPlatformDialogOpen(false)}>{t('Hủy', 'Cancel')}</Button>
              <Button
                variant="contained"
                disabled={!platformDraft.platform_key || !platformDraft.platform_name.trim() || savePlatformMutation.isPending}
                onClick={() =>
                  savePlatformMutation.mutate({
                    ...platformDraft,
                    reset_at: platformDraft.reset_at ? new Date(platformDraft.reset_at).toISOString() : null,
                  })
                }
              >
                {t('Lưu', 'Save')}
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Stack>
  )
}
