import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  Collapse,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  AddOutlined,
  CheckOutlined,
  DeleteOutline,
  EditOutlined,
  ExpandMoreOutlined,
} from '@mui/icons-material';
import { ResponsiveDialog } from '@/components/ui';
import { useLanguage } from '@/lib/language-context';
import {
  formatPercent,
  formatReset,
  type UserQuotaDraft,
} from '../../pages/quota-resets/helpers';
import type { UserQuotaRecord } from '../../types';
import {
  canSubmitQuotaDraft,
  computeRecommendedResetDate,
  format24hReset,
  type PlatformMeta,
} from './quotaResetUtils';

export interface UserQuotaFormDialogProps {
  open: boolean;
  draft: UserQuotaDraft | null;
  quickAddSourceAccount: string | null;
  showOptionalDetails: boolean;
  platforms: readonly PlatformMeta[];
  allQuotas: readonly UserQuotaRecord[];
  saving: boolean;
  saveError: boolean;
  onChangeDraft: (next: UserQuotaDraft) => void;
  onToggleOptionalDetails: () => void;
  onClose: () => void;
  onSubmit: (draft: UserQuotaDraft) => void;
}

export function UserQuotaFormDialog({
  open,
  draft,
  quickAddSourceAccount,
  showOptionalDetails,
  platforms,
  allQuotas,
  saving,
  saveError,
  onChangeDraft,
  onToggleOptionalDetails,
  onClose,
  onSubmit,
}: UserQuotaFormDialogProps) {
  const { lang, t } = useLanguage();

  const availablePlatforms = quickAddSourceAccount
    ? platforms.filter(
        (p) =>
          !allQuotas.some(
            (q) =>
              q.account_name === quickAddSourceAccount && q.platform_key === p.key
          )
      )
    : platforms;

  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      title={draft?.id ? t('Cập nhật quota', 'Edit quota') : t('Thêm quota', 'Add quota')}
      maxWidth="sm"
      disableClose={saving}
      actions={
        draft ? (
          <>
            <Button onClick={onClose} disabled={saving}>
              {t('Hủy', 'Cancel')}
            </Button>
            <Button
              variant="contained"
              disabled={!canSubmitQuotaDraft(draft) || saving}
              onClick={() => onSubmit(draft)}
            >
              {t('Lưu', 'Save')}
            </Button>
          </>
        ) : undefined
      }
    >
      {draft && (
        <Stack spacing={1.75} sx={{ pt: 1 }}>
          {quickAddSourceAccount ? (
            <Alert
              severity="success"
              sx={{ py: 0.75, px: 1.5, borderRadius: 2, fontSize: '0.82rem', fontWeight: 600 }}
            >
              {t(`Tài khoản: ${quickAddSourceAccount}`, `Account: ${quickAddSourceAccount}`)}
            </Alert>
          ) : null}

          <TextField
            select
            label={t('Nền tảng AI Agent', 'AI Agent Platform')}
            value={draft.platform_key}
            onChange={(e) => {
              const nextPlatform = e.target.value;
              const calculated = computeRecommendedResetDate(nextPlatform, draft.plan_tier);
              onChangeDraft({
                ...draft,
                platform_key: nextPlatform,
                reset_at: calculated,
                quota_windows: draft.quota_windows.map((window) => ({
                  ...window,
                  resets_at: calculated,
                })),
              });
            }}
            helperText={
              quickAddSourceAccount
                ? t(
                    'Chỉ hiển thị platform chưa có cho tài khoản này.',
                    'Only showing platforms not yet registered for this account.'
                  )
                : undefined
            }
          >
            {availablePlatforms.map((p) => (
              <MenuItem key={p.key} value={p.key}>
                {p.name}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            fullWidth
            label={t('Tên tài khoản *', 'Account name *')}
            value={draft.account_name}
            onChange={(e) => onChangeDraft({ ...draft, account_name: e.target.value })}
            required
            disabled={Boolean(quickAddSourceAccount)}
            placeholder={t('Ví dụ: Copilot cá nhân', 'Example: Personal Copilot')}
          />

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
            <TextField
              fullWidth
              label={t('Gói dịch vụ', 'Plan')}
              value={draft.plan_tier}
              onChange={(e) => {
                const nextPlan = e.target.value;
                const calculated = computeRecommendedResetDate(draft.platform_key, nextPlan);
                onChangeDraft({
                  ...draft,
                  plan_tier: nextPlan,
                  reset_at: calculated,
                  quota_windows: draft.quota_windows.map((w) => ({ ...w, resets_at: calculated })),
                });
              }}
              placeholder={t('Free, Pro, Team…', 'Free, Pro, Team…')}
            />

            <TextField
              select
              fullWidth
              label={t('Trạng thái', 'Status')}
              value={draft.status}
              onChange={(e) =>
                onChangeDraft({
                  ...draft,
                  status: e.target.value as 'ACTIVE' | 'COOLDOWN' | 'EXHAUSTED',
                })
              }
            >
              <MenuItem value="ACTIVE">{t('Khả dụng', 'Available')}</MenuItem>
              <MenuItem value="COOLDOWN">{t('Tạm nghỉ', 'On cooldown')}</MenuItem>
              <MenuItem value="EXHAUSTED">{t('Hết quota', 'Quota exhausted')}</MenuItem>
            </TextField>
          </Box>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
              gap: 2,
              bgcolor: 'action.hover',
              p: 1.5,
              borderRadius: 2.5,
            }}
          >
            <Box>
              <TextField
                fullWidth
                type="number"
                label={t('Quota còn lại (%)', 'Quota remaining (%)')}
                value={draft.remaining_percent}
                onChange={(e) => {
                  const val =
                    e.target.value === ''
                      ? ''
                      : String(Math.min(100, Math.max(0, Number(e.target.value))));
                  onChangeDraft({
                    ...draft,
                    remaining_percent: val,
                    status:
                      val === '0'
                        ? 'EXHAUSTED'
                        : draft.status === 'EXHAUSTED'
                          ? 'ACTIVE'
                          : draft.status,
                  });
                }}
                inputProps={{ min: 0, max: 100, step: 1 }}
                helperText={t('Để trống nếu chưa biết quota còn lại.', 'Leave blank if unknown.')}
              />
              <Stack direction="row" spacing={0.75} sx={{ mt: 0.75, flexWrap: 'wrap' }}>
                {['100', '75', '50', '25', '0'].map((pct) => (
                  <Chip
                    key={pct}
                    size="small"
                    label={`${pct}%`}
                    clickable
                    variant={draft.remaining_percent === pct ? 'filled' : 'outlined'}
                    color={pct === '0' ? 'error' : pct === '100' ? 'success' : 'default'}
                    onClick={() =>
                      onChangeDraft({
                        ...draft,
                        remaining_percent: pct,
                        status:
                          pct === '0'
                            ? 'EXHAUSTED'
                            : draft.status === 'EXHAUSTED'
                              ? 'ACTIVE'
                              : draft.status,
                      })
                    }
                    sx={{ fontSize: '0.72rem', height: 22 }}
                  />
                ))}
              </Stack>
            </Box>

            <Box>
              <TextField
                fullWidth
                label={t('Thời điểm reset (24h)', 'Reset time (24h)')}
                type="datetime-local"
                value={draft.reset_at}
                onChange={(e) => onChangeDraft({ ...draft, reset_at: e.target.value })}
                InputLabelProps={{ shrink: true }}
              />
              <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 0.75, flexWrap: 'wrap' }}>
                <Button
                  size="small"
                  variant="text"
                  onClick={() => {
                    const calculated = computeRecommendedResetDate(
                      draft.platform_key,
                      draft.plan_tier
                    );
                    onChangeDraft({ ...draft, reset_at: calculated });
                  }}
                  sx={{ fontSize: '0.72rem', py: 0, px: 0.5, minWidth: 0, textTransform: 'none' }}
                >
                  ⚡ {t('Tính tự động theo gói', 'Auto calculate')}
                </Button>
              </Stack>
            </Box>
          </Box>

          <Box sx={{ borderTop: 1, borderColor: 'divider', pt: 0.75 }}>
            <Button
              size="small"
              variant="text"
              endIcon={
                <ExpandMoreOutlined
                  sx={{
                    transform: showOptionalDetails ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform 150ms ease',
                  }}
                />
              }
              onClick={onToggleOptionalDetails}
              aria-expanded={showOptionalDetails}
              sx={{ textTransform: 'none', color: 'text.secondary', fontSize: '0.8rem', px: 0 }}
            >
              {t('Thông tin thêm (email, ghi chú)', 'More details (email, note)')}
            </Button>
            <Collapse in={showOptionalDetails}>
              <Stack spacing={1.5} sx={{ pt: 1 }}>
                <TextField
                  fullWidth
                  label={t('Email liên kết', 'Linked email')}
                  type="email"
                  value={draft.user_email}
                  onChange={(e) => onChangeDraft({ ...draft, user_email: e.target.value })}
                  placeholder="user@example.com"
                />
                <TextField
                  fullWidth
                  label={t('Ghi chú', 'Note')}
                  value={draft.note}
                  onChange={(e) => onChangeDraft({ ...draft, note: e.target.value })}
                  multiline
                  minRows={2}
                  inputProps={{ maxLength: 500 }}
                />
              </Stack>
            </Collapse>
          </Box>

          <Box sx={{ borderTop: 1, borderColor: 'divider', pt: 1 }}>
            <Button
              size="small"
              variant="text"
              endIcon={
                <ExpandMoreOutlined
                  sx={{
                    transform: draft.show_advanced ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform 150ms ease',
                  }}
                />
              }
              onClick={() => onChangeDraft({ ...draft, show_advanced: !draft.show_advanced })}
              sx={{ textTransform: 'none', color: 'text.secondary', fontSize: '0.8rem', px: 0 }}
            >
              {draft.show_advanced
                ? t('Ẩn cửa sổ quota', 'Hide quota windows')
                : t('Nhiều cửa sổ quota', 'Multiple quota windows')}
            </Button>

            <Collapse in={draft.show_advanced}>
              <Box sx={{ pt: 1.5 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                  <Box>
                    <Typography fontWeight={700} variant="body2">
                      {t('Các cửa sổ quota con', 'Quota sub-windows')}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {t(
                        'Dùng khi nền tảng chia quota riêng biệt cho từng nhóm model.',
                        'Used when platform splits quota separately by model group.'
                      )}
                    </Typography>
                  </Box>
                  <Button
                    size="small"
                    startIcon={<AddOutlined />}
                    onClick={() =>
                      onChangeDraft({
                        ...draft,
                        quota_windows: [
                          ...draft.quota_windows,
                          {
                            key: `window-${Date.now()}`,
                            label: '',
                            scope: '',
                            remaining_percent: '',
                            resets_at: '',
                            editing: true,
                          },
                        ],
                      })
                    }
                  >
                    {t('Thêm cửa sổ', 'Add window')}
                  </Button>
                </Stack>
                <Stack spacing={1.5}>
                  {draft.quota_windows.map((window, index) => (
                    <Card key={window.key} variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                      <Stack spacing={1}>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Typography fontWeight={700} variant="body2" noWrap>
                              {window.label.trim() || t(`Cửa sổ ${index + 1}`, `Window ${index + 1}`)}
                              {window.scope.trim() ? ` · ${window.scope.trim()}` : ''}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" noWrap>
                              {window.remaining_percent === ''
                                ? t('Quota chưa rõ', 'Quota unknown')
                                : formatPercent(Number(window.remaining_percent), lang)}
                              {window.resets_at ? ` · ${formatReset(window.resets_at)}` : ''}
                            </Typography>
                          </Box>
                          <Button
                            size="small"
                            startIcon={window.editing ? <CheckOutlined /> : <EditOutlined />}
                            onClick={() =>
                              onChangeDraft({
                                ...draft,
                                quota_windows: draft.quota_windows.map((item) =>
                                  item.key === window.key
                                    ? { ...item, editing: !item.editing }
                                    : item
                                ),
                              })
                            }
                          >
                            {window.editing ? t('Xong', 'Done') : t('Sửa', 'Edit')}
                          </Button>
                          <IconButton
                            size="small"
                            aria-label={t('Xóa cửa sổ quota', 'Remove quota window')}
                            onClick={() =>
                              onChangeDraft({
                                ...draft,
                                quota_windows: draft.quota_windows.filter(
                                  (item) => item.key !== window.key
                                ),
                              })
                            }
                          >
                            <DeleteOutline fontSize="small" />
                          </IconButton>
                        </Stack>
                        <Collapse in={window.editing}>
                          <Box
                            sx={{
                              display: 'grid',
                              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                              gap: 1.5,
                              pt: 1,
                            }}
                          >
                            <TextField
                              fullWidth
                              required
                              label={t('Tên cửa sổ / chu kỳ', 'Window / period name')}
                              value={window.label}
                              placeholder={t('5 giờ, hàng tuần', 'Example: 5-hour, weekly')}
                              onChange={(event) =>
                                onChangeDraft({
                                  ...draft,
                                  quota_windows: draft.quota_windows.map((item) =>
                                    item.key === window.key
                                      ? { ...item, label: event.target.value }
                                      : item
                                  ),
                                })
                              }
                            />
                            <TextField
                              fullWidth
                              label={t('Nhóm model (tuỳ chọn)', 'Model group (optional)')}
                              value={window.scope}
                              placeholder={t('Gemini, Claude + GPT', 'Example: Gemini, Claude + GPT')}
                              onChange={(event) =>
                                onChangeDraft({
                                  ...draft,
                                  quota_windows: draft.quota_windows.map((item) =>
                                    item.key === window.key
                                      ? { ...item, scope: event.target.value }
                                      : item
                                  ),
                                })
                              }
                            />
                            <TextField
                              fullWidth
                              type="number"
                              label={t('Quota còn lại (%)', 'Quota remaining (%)')}
                              value={window.remaining_percent}
                              inputProps={{ min: 0, max: 100, step: 0.1 }}
                              onChange={(event) =>
                                onChangeDraft({
                                  ...draft,
                                  quota_windows: draft.quota_windows.map((item) =>
                                    item.key === window.key
                                      ? {
                                          ...item,
                                          remaining_percent:
                                            event.target.value === ''
                                              ? ''
                                              : String(
                                                  Math.min(
                                                    100,
                                                    Math.max(0, Number(event.target.value))
                                                  )
                                                ),
                                        }
                                      : item
                                  ),
                                })
                              }
                            />
                            <TextField
                              fullWidth
                              label={t('Reset cửa sổ này (24h)', 'This window resets at (24h)')}
                              type="datetime-local"
                              value={window.resets_at}
                              onChange={(event) =>
                                onChangeDraft({
                                  ...draft,
                                  quota_windows: draft.quota_windows.map((item) =>
                                    item.key === window.key
                                      ? { ...item, resets_at: event.target.value }
                                      : item
                                  ),
                                })
                              }
                              InputLabelProps={{ shrink: true }}
                              helperText={
                                window.resets_at
                                  ? `📅 24h: ${format24hReset(window.resets_at)}`
                                  : undefined
                              }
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

          {saveError && (
            <Alert severity="error">
              {t('Không thể lưu quota. Vui lòng thử lại.', 'Failed to save quota. Please try again.')}
            </Alert>
          )}
        </Stack>
      )}
    </ResponsiveDialog>
  );
}
