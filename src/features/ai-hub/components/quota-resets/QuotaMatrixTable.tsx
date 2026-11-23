import {
  Box,
  Button,
  Chip,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  Tooltip,
  Typography,
} from '@mui/material';
import { AddOutlined, LinkOutlined } from '@mui/icons-material';
import { useLanguage } from '@/lib/language-context';
import { formatReset } from '../../pages/quota-resets/helpers';
import type { UserQuotaRecord } from '../../types';
import {
  computeQuotaMetrics,
  formatCompactReset,
  getResetUrgency,
  type AccountMatrixRow,
  type PlatformMeta,
  type QuotaSortField,
  type QuotaSortOrder,
} from './quotaResetUtils';

export interface QuotaMatrixTableProps {
  rows: readonly AccountMatrixRow[];
  platforms: readonly PlatformMeta[];
  sortField: QuotaSortField;
  sortOrder: QuotaSortOrder;
  onRequestSort: (field: QuotaSortField) => void;
  onQuickAddForAccount: (
    source: { account_name: string; user_email?: string | null; plan_tier: string },
    targetPlatformKey?: string
  ) => void;
  onEditQuota: (quota: UserQuotaRecord) => void;
}

export function QuotaMatrixTable({
  rows,
  platforms,
  sortField,
  sortOrder,
  onRequestSort,
  onQuickAddForAccount,
  onEditQuota,
}: QuotaMatrixTableProps) {
  const { t } = useLanguage();

  return (
    <TableContainer
      component={Paper}
      variant="outlined"
      sx={{ borderRadius: 3, overflowX: 'auto', boxShadow: '0 2px 10px rgba(0,0,0,0.03)' }}
    >
      <Table size="medium">
        <TableHead sx={{ bgcolor: 'action.hover' }}>
          <TableRow>
            <TableCell sx={{ fontWeight: 800, fontSize: '0.84rem' }}>
              <TableSortLabel
                active={sortField === 'account'}
                direction={sortField === 'account' ? sortOrder : 'asc'}
                onClick={() => onRequestSort('account')}
              >
                {t('Tài khoản / Email', 'Account / Email')}
              </TableSortLabel>
            </TableCell>
            <TableCell sx={{ fontWeight: 800, fontSize: '0.84rem', width: 95 }}>
              <TableSortLabel
                active={sortField === 'plan'}
                direction={sortField === 'plan' ? sortOrder : 'asc'}
                onClick={() => onRequestSort('plan')}
              >
                {t('Gói', 'Plan')}
              </TableSortLabel>
            </TableCell>
            {platforms.map((p) => (
              <TableCell
                key={p.key}
                align="center"
                sx={{ fontWeight: 800, fontSize: '0.84rem', minWidth: 145 }}
              >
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
          {rows.map((row) => (
            <TableRow
              key={row.account_name}
              hover
              sx={{ '&:last-child td, &:last-child th': { border: 0 } }}
            >
              <TableCell sx={{ py: 1.5 }}>
                <Typography variant="body2" fontWeight={750} sx={{ lineHeight: 1.3 }}>
                  {row.account_name}
                </Typography>
                {row.user_email && row.user_email !== row.account_name ? (
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ display: 'block', mt: 0.25 }}
                  >
                    {row.user_email}
                  </Typography>
                ) : null}
              </TableCell>

              <TableCell sx={{ py: 1.5 }}>
                <Chip
                  size="small"
                  label={row.plan_tier}
                  color={row.plan_tier.toLowerCase() === 'pro' ? 'secondary' : 'default'}
                  variant={row.plan_tier.toLowerCase() === 'pro' ? 'filled' : 'outlined'}
                  sx={{ fontWeight: 700, fontSize: '0.72rem', height: 22 }}
                />
              </TableCell>

              {platforms.map((p) => {
                const quota = row.providers[p.key];
                if (!quota) {
                  return (
                    <TableCell key={p.key} align="center" sx={{ py: 1.5 }}>
                      <Tooltip
                        title={t(
                          `Thêm ${p.name} cho tài khoản này`,
                          `Add ${p.name} for this account`
                        )}
                      >
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() => onQuickAddForAccount(row, p.key)}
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
                  );
                }

                const { percentRemaining, isExhausted, isCooldown } = computeQuotaMetrics(quota);
                const urgency = getResetUrgency(quota.reset_at);
                const isExpired = urgency.status === 'EXPIRED';
                const isUrgent = urgency.status === 'URGENT';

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
                            <Typography
                              variant="caption"
                              color="error.main"
                              sx={{ display: 'block', fontWeight: 700 }}
                            >
                              ⚠️ {t('Đã quá ngày reset!', 'Reset date passed!')}
                            </Typography>
                          ) : isUrgent ? (
                            <Typography
                              variant="caption"
                              color="warning.main"
                              sx={{ display: 'block', fontWeight: 700 }}
                            >
                              ⏳ {urgency.labelVi}
                            </Typography>
                          ) : null}
                          {percentRemaining !== null ? (
                            <Typography variant="caption" sx={{ display: 'block' }}>
                              {t('Còn lại:', 'Remaining:')} {percentRemaining}%
                            </Typography>
                          ) : null}
                          {['codex', 'copilot'].includes(quota.platform_key) ? (
                            <Typography
                              variant="caption"
                              color={quota.agent_paired ? 'success.main' : 'info.main'}
                              sx={{ display: 'block', fontWeight: 650 }}
                            >
                              {quota.agent_paired
                                ? '✓ ' + t('Đã kết nối tự động', 'Auto sync paired')
                                : '⚡ ' + t('Hỗ trợ kết nối tự động', 'Supports auto sync')}
                            </Typography>
                          ) : null}
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ display: 'block', mt: 0.5, fontStyle: 'italic' }}
                          >
                            {t('Click để chỉnh sửa / xóa', 'Click to edit / delete')}
                          </Typography>
                        </Box>
                      }
                    >
                      <Box
                        onClick={() => onEditQuota(quota)}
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
                            bgcolor:
                              isExpired || isExhausted
                                ? 'error.main'
                                : isUrgent || isCooldown
                                  ? 'warning.main'
                                  : 'success.main',
                            flexShrink: 0,
                          }}
                        />
                        <Typography
                          variant="body2"
                          fontWeight={750}
                          sx={{
                            fontSize: '0.82rem',
                            color: isExpired ? 'error.main' : 'text.primary',
                          }}
                        >
                          {formatCompactReset(quota.reset_at)}
                        </Typography>
                        {isExpired ? (
                          <Chip
                            size="small"
                            label={t('Hết hạn', 'Expired')}
                            sx={{
                              height: 16,
                              fontSize: '0.62rem',
                              fontWeight: 800,
                              bgcolor: 'error.main',
                              color: 'common.white',
                              px: 0.25,
                            }}
                          />
                        ) : isUrgent ? (
                          <Chip
                            size="small"
                            label={urgency.labelVi}
                            sx={{
                              height: 16,
                              fontSize: '0.62rem',
                              fontWeight: 800,
                              bgcolor: 'warning.main',
                              color: 'common.white',
                              px: 0.25,
                            }}
                          />
                        ) : null}
                        {quota.agent_paired ? (
                          <LinkOutlined
                            sx={{ fontSize: 13, color: 'primary.main', opacity: 0.85 }}
                          />
                        ) : null}
                        {percentRemaining !== null && percentRemaining < 100 ? (
                          <Typography
                            variant="caption"
                            sx={{
                              fontSize: '0.72rem',
                              color: isExhausted ? 'error.main' : 'text.secondary',
                              fontWeight: 600,
                            }}
                          >
                            ({percentRemaining}%)
                          </Typography>
                        ) : null}
                      </Box>
                    </Tooltip>
                  </TableCell>
                );
              })}

              <TableCell align="right" sx={{ py: 1.5 }}>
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
                      `Thêm provider khác cho ${row.account_name}`,
                      `Add another provider for ${row.account_name}`
                    )}
                    onClick={() => onQuickAddForAccount(row)}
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
  );
}
