import { useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Collapse,
  Divider,
  Grid,
  IconButton,
  LinearProgress,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  AddOutlined,
  DeleteOutline,
  EditOutlined,
  ExpandMoreOutlined,
  LinkOutlined,
  ScheduleOutlined,
} from '@mui/icons-material';
import { useLanguage } from '@/lib/language-context';
import {
  formatPercent,
  formatReset,
  knownPlatforms,
} from '../../pages/quota-resets/helpers';
import type { UserQuotaRecord } from '../../types';
import { computeQuotaMetrics, type PlatformMeta } from './quotaResetUtils';

export interface QuotaCardsGridProps {
  quotas: readonly UserQuotaRecord[];
  allQuotas: readonly UserQuotaRecord[];
  platforms: readonly PlatformMeta[];
  onQuickAddForAccount: (
    source: { account_name: string; user_email?: string | null; plan_tier: string },
    targetPlatformKey?: string
  ) => void;
  onEditQuota: (quota: UserQuotaRecord) => void;
  onDeleteQuota: (quota: UserQuotaRecord) => void;
  onOpenAgentDialog: (quota: UserQuotaRecord) => void;
}

export function QuotaCardsGrid({
  quotas,
  allQuotas,
  platforms,
  onQuickAddForAccount,
  onEditQuota,
  onDeleteQuota,
  onOpenAgentDialog,
}: QuotaCardsGridProps) {
  const { lang, t } = useLanguage();
  const [expandedQuotaDetails, setExpandedQuotaDetails] = useState<Set<number>>(
    () => new Set()
  );

  return (
    <Grid container spacing={2}>
      {quotas.map((quota) => {
        const platform = platforms.find((p) => p.key === quota.platform_key) || {
          key: quota.platform_key,
          name: quota.platform_key.toUpperCase(),
          mark: 'AI',
          color: '#94a3b8',
        };
        const quotaWindows = quota.quota_windows ?? [];
        const {
          percentRemaining,
          isExhausted,
          isCooldown,
          isQuotaUnknown,
          isSnapshotStale,
          lastObservedAt,
        } = computeQuotaMetrics(quota);
        const displayedStatus = isQuotaUnknown ? t('CHƯA RÕ', 'UNKNOWN') : quota.status;

        const missingPlatforms = knownPlatforms.filter(
          (p) =>
            p.key !== quota.platform_key &&
            !allQuotas.some(
              (q) => q.account_name === quota.account_name && q.platform_key === p.key
            )
        );
        const hasMissing = knownPlatforms.some(
          (p) =>
            !allQuotas.some(
              (q) => q.account_name === quota.account_name && q.platform_key === p.key
            )
        );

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
                borderColor: isExhausted
                  ? 'error.light'
                  : isCooldown
                    ? 'warning.light'
                    : 'divider',
              }}
            >
              <CardContent sx={{ p: 2.5 }}>
                <Stack spacing={2}>
                  <Box
                    sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                    }}
                  >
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
                        color={
                          isQuotaUnknown
                            ? 'default'
                            : isExhausted
                              ? 'error'
                              : isCooldown
                                ? 'warning'
                                : 'success'
                        }
                        sx={{ fontWeight: 650, fontSize: 11 }}
                      />
                    </Stack>
                  </Box>

                  <Box
                    sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ textOverflow: 'ellipsis', overflow: 'hidden' }}
                    >
                      {quota.user_email || t('Không có email', 'No email linked')}
                    </Typography>
                    <Stack direction="row" spacing={0.5} alignItems="center">
                      <Chip
                        size="small"
                        variant="outlined"
                        label={
                          quota.source === 'PASSIVE_SYNC'
                            ? t('Tự động', 'Automatic')
                            : t('Thủ công', 'Manual')
                        }
                        color={quota.source === 'PASSIVE_SYNC' ? 'info' : 'default'}
                        sx={{ fontSize: 10, height: 20 }}
                      />
                      {isSnapshotStale ? (
                        <Chip
                          size="small"
                          label={t('Dữ liệu cũ', 'Stale')}
                          color="warning"
                          sx={{ fontSize: 10, height: 20 }}
                        />
                      ) : null}
                    </Stack>
                  </Box>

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
                      <Typography
                        variant="body2"
                        fontWeight={700}
                        color={
                          percentRemaining === null
                            ? 'text.secondary'
                            : isExhausted
                              ? 'error.main'
                              : isCooldown
                                ? 'warning.main'
                                : 'primary.main'
                        }
                      >
                        {percentRemaining === null
                          ? t('Chưa rõ', 'Unknown')
                          : formatPercent(percentRemaining, lang)}
                      </Typography>
                    </Box>
                    <LinearProgress
                      variant={percentRemaining === null ? 'indeterminate' : 'determinate'}
                      value={percentRemaining ?? undefined}
                      aria-label={t(
                        `Quota còn lại của ${quota.account_name}`,
                        `Remaining quota for ${quota.account_name}`
                      )}
                      color={
                        isExhausted
                          ? 'error'
                          : isCooldown
                            ? 'warning'
                            : percentRemaining !== null && percentRemaining < 25
                              ? 'warning'
                              : 'primary'
                      }
                      sx={{ height: 8, borderRadius: 4 }}
                    />
                  </Box>

                  {quotaWindows.length ? (
                    <>
                      <Button
                        size="small"
                        variant="text"
                        endIcon={
                          <ExpandMoreOutlined
                            sx={{
                              transform: expandedQuotaDetails.has(quota.id)
                                ? 'rotate(180deg)'
                                : 'rotate(0deg)',
                              transition: 'transform 150ms ease',
                            }}
                          />
                        }
                        onClick={() =>
                          setExpandedQuotaDetails((current) => {
                            const next = new Set(current);
                            if (next.has(quota.id)) next.delete(quota.id);
                            else next.add(quota.id);
                            return next;
                          })
                        }
                        aria-expanded={expandedQuotaDetails.has(quota.id)}
                      >
                        {expandedQuotaDetails.has(quota.id)
                          ? t('Ẩn chi tiết', 'Hide details')
                          : t(
                              `Xem ${quotaWindows.length} cửa sổ quota`,
                              `Show ${quotaWindows.length} quota windows`
                            )}
                      </Button>
                      <Collapse in={expandedQuotaDetails.has(quota.id)}>
                        <Stack spacing={1} sx={{ pt: 0.5 }}>
                          {quotaWindows.map((window, index) => (
                            <Box
                              key={`${window.limit_id ?? 'limit'}-${window.scope ?? ''}-${index}`}
                              sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}
                            >
                              <Box sx={{ minWidth: 0 }}>
                                <Typography
                                  variant="caption"
                                  color="text.secondary"
                                  sx={{
                                    display: 'block',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                  }}
                                >
                                  {window.label}
                                  {window.scope ? ` · ${window.scope}` : ''}
                                </Typography>
                                {window.resets_at ? (
                                  <Typography variant="caption" color="text.secondary">
                                    {formatReset(window.resets_at, lang)}
                                  </Typography>
                                ) : null}
                              </Box>
                              <Typography
                                variant="caption"
                                fontWeight={700}
                                sx={{ flexShrink: 0 }}
                              >
                                {window.usage_known !== false &&
                                window.remaining_percent != null
                                  ? formatPercent(window.remaining_percent, lang)
                                  : t('Chưa rõ', 'Unknown')}
                              </Typography>
                            </Box>
                          ))}
                          {lastObservedAt ? (
                            <Typography variant="caption" color="text.secondary">
                              {t('Đồng bộ gần nhất:', 'Last collected:')}{' '}
                              {formatReset(lastObservedAt, lang)}
                            </Typography>
                          ) : null}
                        </Stack>
                      </Collapse>
                    </>
                  ) : null}

                  <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', pt: 0.5 }}>
                    <ScheduleOutlined fontSize="small" color="action" />
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        {t('Reset vào lúc:', 'Refreshes at:')}{' '}
                        <Typography
                          component="span"
                          variant="caption"
                          fontWeight={650}
                          color="text.primary"
                        >
                          {formatReset(quota.reset_at, lang)}
                        </Typography>
                      </Typography>
                    </Box>
                  </Box>

                  {quota.note && (
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ bgcolor: 'action.hover', p: 1, borderRadius: 1.5 }}
                    >
                      {quota.note}
                    </Typography>
                  )}

                  {missingPlatforms.length > 0 && (
                    <Stack direction="row" spacing={0.5} alignItems="center" flexWrap="wrap">
                      <Typography variant="caption" color="text.disabled" sx={{ mr: 0.25 }}>
                        {t('Thêm nhanh:', 'Quick add:')}
                      </Typography>
                      {missingPlatforms.map((p) => (
                        <Chip
                          key={p.key}
                          size="small"
                          label={`+ ${p.name}`}
                          onClick={() => onQuickAddForAccount(quota, p.key)}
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
                  )}
                </Stack>
              </CardContent>

              <Divider />

              <Box
                sx={{
                  p: 1.5,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <Stack direction="row" spacing={0.5} flexWrap="wrap">
                  {['codex', 'copilot'].includes(quota.platform_key) ? (
                    <Tooltip
                      title={
                        quota.agent_paired
                          ? t(
                              `Quản lý kết nối tự động ${quota.platform_key.toUpperCase()}`,
                              `Manage ${quota.platform_key} auto sync`
                            )
                          : t(
                              `Kết nối tự động ${quota.platform_key.toUpperCase()} trên máy`,
                              `Connect ${quota.platform_key} auto sync on computer`
                            )
                      }
                    >
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<LinkOutlined />}
                        onClick={() => onOpenAgentDialog(quota)}
                      >
                        {quota.agent_paired
                          ? t(
                              `Agent ${quota.platform_key.toUpperCase()}`,
                              `${quota.platform_key} Agent`
                            )
                          : t('Kết nối tự động', 'Connect auto sync')}
                      </Button>
                    </Tooltip>
                  ) : null}
                </Stack>
                <Stack direction="row" spacing={0.5}>
                  {hasMissing && (
                    <Tooltip
                      title={t(
                        'Thêm provider khác cho tài khoản này',
                        'Add another provider for this account'
                      )}
                    >
                      <IconButton
                        size="small"
                        color="primary"
                        aria-label={t(
                          `Thêm provider khác cho ${quota.account_name}`,
                          `Add another provider for ${quota.account_name}`
                        )}
                        onClick={() => onQuickAddForAccount(quota)}
                      >
                        <AddOutlined fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                  <IconButton
                    size="small"
                    aria-label={t(`Chỉnh sửa ${quota.account_name}`, `Edit ${quota.account_name}`)}
                    onClick={() => onEditQuota(quota)}
                  >
                    <EditOutlined fontSize="small" />
                  </IconButton>
                  <IconButton
                    size="small"
                    color="error"
                    aria-label={t(`Xóa ${quota.account_name}`, `Delete ${quota.account_name}`)}
                    onClick={() => onDeleteQuota(quota)}
                  >
                    <DeleteOutline fontSize="small" />
                  </IconButton>
                </Stack>
              </Box>
            </Card>
          </Grid>
        );
      })}
    </Grid>
  );
}
