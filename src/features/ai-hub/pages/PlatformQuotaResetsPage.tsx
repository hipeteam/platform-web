import { useMemo, useState } from 'react';
import {
  Alert,
  Button,
  IconButton,
  Snackbar,
  Stack,
  Tooltip,
} from '@mui/material';
import {
  AddOutlined,
  RefreshOutlined,
  ScheduleOutlined,
} from '@mui/icons-material';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ConfirmDialog, PageHeader, QueryState } from '@/components/ui';
import { useLanguage } from '@/lib/language-context';
import {
  createUserQuota,
  createUserQuotaAgentToken,
  deleteUserQuota,
  revokeUserQuotaAgentToken,
  rolloverUserQuotaResets,
  updateUserQuota,
  usePlatformQuotaResets,
  useUserQuotas,
} from '../api';
import type { UserQuotaRecord } from '../types';
import { knownPlatforms, type UserQuotaDraft } from './quota-resets/helpers';
import {
  buildMatrixRows,
  buildUserQuotaPayload,
  computeRecommendedResetDate,
  createEditQuotaDraft,
  createNewQuotaDraft,
  filterAndSortQuotas,
  getRecommendedResetPeriod,
  type PlatformMeta,
  type QuotaSortField,
  type QuotaSortOrder,
} from '../components/quota-resets/quotaResetUtils';
import { QuotaControlsBar } from '../components/quota-resets/QuotaControlsBar';
import { QuotaMatrixTable } from '../components/quota-resets/QuotaMatrixTable';
import { QuotaCardsGrid } from '../components/quota-resets/QuotaCardsGrid';
import { UserQuotaFormDialog } from '../components/quota-resets/UserQuotaFormDialog';
import { AgentPairingDialog } from '../components/quota-resets/AgentPairingDialog';

export { computeRecommendedResetDate, getRecommendedResetPeriod };

export function PlatformQuotaResetsPage() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();

  const [platformFilter, setPlatformFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'matrix' | 'cards'>('matrix');
  const [sortField, setSortField] = useState<QuotaSortField>('account');
  const [sortOrder, setSortOrder] = useState<QuotaSortOrder>('asc');

  const [userQuotaDialogOpen, setUserQuotaDialogOpen] = useState(false);
  const [userQuotaDraft, setUserQuotaDraft] = useState<UserQuotaDraft | null>(null);
  const [showOptionalDetails, setShowOptionalDetails] = useState(false);
  const [quickAddSourceAccount, setQuickAddSourceAccount] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserQuotaRecord | null>(null);
  const [agentDialogOpen, setAgentDialogOpen] = useState(false);
  const [agentTarget, setAgentTarget] = useState<UserQuotaRecord | null>(null);
  const [agentToken, setAgentToken] = useState<string | null>(null);
  const [agentCopied, setAgentCopied] = useState(false);
  const [rolloverNotice, setRolloverNotice] = useState<string | null>(null);

  const platformQuery = usePlatformQuotaResets();
  const userQuotasQuery = useUserQuotas();

  const handleRequestSort = (field: QuotaSortField) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const createAgentTokenMutation = useMutation({
    mutationFn: createUserQuotaAgentToken,
    onSuccess: async (result) => {
      setAgentToken(result.pairing_token);
      setAgentTarget((current) =>
        current ? { ...current, agent_paired: true, agent_last_seen_at: null } : current
      );
      await queryClient.invalidateQueries({ queryKey: ['ai-hub', 'user-quotas'] });
    },
  });

  const revokeAgentTokenMutation = useMutation({
    mutationFn: revokeUserQuotaAgentToken,
    onSuccess: async () => {
      setAgentToken(null);
      setAgentTarget((current) =>
        current ? { ...current, agent_paired: false, agent_last_seen_at: null } : current
      );
      await queryClient.invalidateQueries({ queryKey: ['ai-hub', 'user-quotas'] });
    },
  });

  const saveUserQuotaMutation = useMutation({
    mutationFn: async (draft: UserQuotaDraft) => {
      const payload = buildUserQuotaPayload(draft);
      return draft.id ? updateUserQuota(draft.id, payload) : createUserQuota(payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['ai-hub', 'user-quotas'] });
      setUserQuotaDialogOpen(false);
      setQuickAddSourceAccount(null);
    },
  });

  const deleteUserQuotaMutation = useMutation({
    mutationFn: deleteUserQuota,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['ai-hub', 'user-quotas'] });
      setDeleteTarget(null);
    },
  });

  const rolloverMutation = useMutation({
    mutationFn: rolloverUserQuotaResets,
    onSuccess: async (res) => {
      await queryClient.invalidateQueries({ queryKey: ['ai-hub', 'user-quotas'] });
      setRolloverNotice(
        t(
          `Đã tự động tính chu kỳ reset mới cho ${res.updated_count} tài khoản.`,
          `Updated reset cycles for ${res.updated_count} accounts.`
        )
      );
    },
  });

  const platforms = useMemo<PlatformMeta[]>(
    () => [
      ...knownPlatforms,
      ...(platformQuery.data ?? [])
        .filter((item) => !knownPlatforms.some((known) => known.key === item.platform_key))
        .map((item) => ({
          key: item.platform_key,
          name: item.platform_name,
          mark: 'AI',
          color: '#94a3b8',
        })),
    ],
    [platformQuery.data]
  );

  const filteredUserQuotas = useMemo(
    () =>
      filterAndSortQuotas(
        userQuotasQuery.data ?? [],
        platformFilter,
        searchQuery,
        sortField,
        sortOrder
      ),
    [userQuotasQuery.data, platformFilter, searchQuery, sortField, sortOrder]
  );

  const matrixRows = useMemo(
    () =>
      buildMatrixRows(
        userQuotasQuery.data ?? [],
        platformFilter,
        searchQuery,
        sortField,
        sortOrder
      ),
    [userQuotasQuery.data, platformFilter, searchQuery, sortField, sortOrder]
  );

  const openQuickAddForAccount = (
    source: { account_name: string; user_email?: string | null; plan_tier: string },
    targetPlatformKey?: string
  ) => {
    const existingKeys = (userQuotasQuery.data ?? [])
      .filter((q) => q.account_name === source.account_name)
      .map((q) => q.platform_key);
    const availablePlatforms = platforms.filter((p) => !existingKeys.includes(p.key));
    const selectedPlatform =
      targetPlatformKey && availablePlatforms.some((p) => p.key === targetPlatformKey)
        ? targetPlatformKey
        : availablePlatforms[0]?.key ?? 'codex';
    const recReset = computeRecommendedResetDate(selectedPlatform, source.plan_tier);
    setQuickAddSourceAccount(source.account_name);
    setShowOptionalDetails(Boolean(source.user_email));
    setUserQuotaDraft({
      platform_key: selectedPlatform,
      account_name: source.account_name,
      user_email: source.user_email ?? '',
      plan_tier: source.plan_tier,
      status: 'ACTIVE',
      note: '',
      remaining_percent: '100',
      reset_at: recReset,
      show_advanced: false,
      quota_windows: [
        {
          key: `new-${Date.now()}`,
          label: 'Mặc định',
          scope: '',
          remaining_percent: '100',
          resets_at: recReset,
          editing: false,
        },
      ],
    });
    setUserQuotaDialogOpen(true);
  };

  const openUserQuotaEditor = (quota?: UserQuotaRecord) => {
    setQuickAddSourceAccount(null);
    if (quota) {
      setShowOptionalDetails(Boolean(quota.user_email || quota.note));
      setUserQuotaDraft(createEditQuotaDraft(quota));
    } else {
      setShowOptionalDetails(false);
      setUserQuotaDraft(createNewQuotaDraft());
    }
    setUserQuotaDialogOpen(true);
  };

  const openAgentDialog = (quota: UserQuotaRecord) => {
    setAgentTarget(quota);
    setAgentToken(null);
    setAgentCopied(false);
    setAgentDialogOpen(true);
  };

  return (
    <Stack spacing={1.5}>
      <PageHeader
        title={t('Quản lý AI Agent & Hạn mức Quota', 'AI Agent & Quota Management')}
        actions={
          <>
            <Tooltip
              title={t(
                'Tự động tính và gia hạn ngày reset chu kỳ tiếp theo theo cơ chế từng hãng',
                'Auto-advance expired reset cycles according to platform policy'
              )}
            >
              <Button
                variant="outlined"
                size="small"
                startIcon={<ScheduleOutlined />}
                disabled={rolloverMutation.isPending}
                onClick={() => rolloverMutation.mutate()}
                sx={{ fontWeight: 700, borderRadius: '10px', textTransform: 'none' }}
              >
                {rolloverMutation.isPending
                  ? t('Đang tính…', 'Calculating…')
                  : t('Tự động tính ngày reset', 'Auto-advance reset')}
              </Button>
            </Tooltip>
            <Tooltip title={t('Làm mới dữ liệu', 'Refresh data')}>
              <IconButton
                size="small"
                aria-label={t('Làm mới dữ liệu', 'Refresh data')}
                onClick={() => queryClient.invalidateQueries({ queryKey: ['ai-hub', 'user-quotas'] })}
                sx={{ borderRadius: '10px', border: 1, borderColor: 'divider', p: 0.7 }}
              >
                <RefreshOutlined fontSize="small" />
              </IconButton>
            </Tooltip>
            <Button
              variant="contained"
              size="small"
              startIcon={<AddOutlined />}
              onClick={() => openUserQuotaEditor()}
              sx={{ fontWeight: 700, borderRadius: '10px', textTransform: 'none' }}
            >
              {t('Thêm AI Agent & Quota', 'Add AI Agent & Quota')}
            </Button>
          </>
        }
      />

      <Alert
        severity="info"
        icon={<ScheduleOutlined fontSize="small" />}
        sx={{ py: 0.5, px: 1.5, borderRadius: 2.5, fontSize: '0.82rem', alignItems: 'center' }}
      >
        {t(
          'GitHub Copilot Free: reset ngày 1 hằng tháng · Pro: mỗi tuần. Codex/Cursor Free: mỗi 30 ngày · Pro: mỗi tuần. Google Antigravity: mỗi tuần.',
          'GitHub Copilot Free: resets on the 1st of each month · Pro: weekly. Codex/Cursor Free: every 30 days · Pro: weekly. Google Antigravity: weekly.'
        )}
      </Alert>

      {(rolloverMutation.isError || deleteUserQuotaMutation.isError) && (
        <Alert severity="error">
          {t(
            'Thao tác cập nhật/xóa quota thất bại. Vui lòng thử lại.',
            'Quota rollover or deletion failed. Please try again.'
          )}
        </Alert>
      )}

      <QuotaControlsBar
        searchQuery={searchQuery}
        platformFilter={platformFilter}
        platforms={platforms}
        sortField={sortField}
        sortOrder={sortOrder}
        viewMode={viewMode}
        onSearchChange={setSearchQuery}
        onPlatformFilterChange={setPlatformFilter}
        onSortChange={(field, order) => {
          setSortField(field);
          setSortOrder(order);
        }}
        onViewModeChange={setViewMode}
      />

      {userQuotasQuery.isLoading ? (
        <QueryState status="loading" message={t('Đang tải quota…', 'Loading quotas…')} />
      ) : userQuotasQuery.isError ? (
        <QueryState
          status="error"
          message={t('Không thể tải danh sách quota tài khoản.', 'Unable to load account quotas.')}
          onRetry={() => userQuotasQuery.refetch()}
        />
      ) : filteredUserQuotas.length === 0 ? (
        <QueryState
          status="empty"
          message={t('Chưa có quota. Thêm tài khoản để bắt đầu.', 'No quotas yet. Add an account to get started.')}
          actionLabel={t('Thêm AI Agent & Quota', 'Add AI Agent & Quota')}
          onAction={() => openUserQuotaEditor()}
        />
      ) : viewMode === 'matrix' ? (
        <QuotaMatrixTable
          rows={matrixRows}
          platforms={platforms}
          sortField={sortField}
          sortOrder={sortOrder}
          onRequestSort={handleRequestSort}
          onQuickAddForAccount={openQuickAddForAccount}
          onEditQuota={openUserQuotaEditor}
        />
      ) : (
        <QuotaCardsGrid
          quotas={filteredUserQuotas}
          allQuotas={userQuotasQuery.data ?? []}
          platforms={platforms}
          onQuickAddForAccount={openQuickAddForAccount}
          onEditQuota={openUserQuotaEditor}
          onDeleteQuota={setDeleteTarget}
          onOpenAgentDialog={openAgentDialog}
        />
      )}

      <UserQuotaFormDialog
        open={userQuotaDialogOpen}
        draft={userQuotaDraft}
        quickAddSourceAccount={quickAddSourceAccount}
        showOptionalDetails={showOptionalDetails}
        platforms={platforms}
        allQuotas={userQuotasQuery.data ?? []}
        saving={saveUserQuotaMutation.isPending}
        saveError={saveUserQuotaMutation.isError}
        onChangeDraft={setUserQuotaDraft}
        onToggleOptionalDetails={() => setShowOptionalDetails((open) => !open)}
        onClose={() => {
          setUserQuotaDialogOpen(false);
          setQuickAddSourceAccount(null);
        }}
        onSubmit={(draft) => saveUserQuotaMutation.mutate(draft)}
      />

      <AgentPairingDialog
        open={agentDialogOpen}
        target={agentTarget}
        token={agentToken}
        copied={agentCopied}
        creating={createAgentTokenMutation.isPending}
        revoking={revokeAgentTokenMutation.isPending}
        createError={createAgentTokenMutation.isError}
        revokeError={revokeAgentTokenMutation.isError}
        onClose={() => setAgentDialogOpen(false)}
        onCopy={() => setAgentCopied(true)}
        onCreateToken={(id) => createAgentTokenMutation.mutate(id)}
        onRevokeToken={(id) => revokeAgentTokenMutation.mutate(id)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={t('Xóa quota tài khoản?', 'Delete account quota?')}
        description={t(
          `Bạn có chắc muốn xoá quota của "${deleteTarget?.account_name ?? ''}"?`,
          `Delete quota for "${deleteTarget?.account_name ?? ''}"?`
        )}
        confirmLabel={t('Xóa', 'Delete')}
        destructive
        loading={deleteUserQuotaMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteUserQuotaMutation.mutate(deleteTarget.id);
        }}
        onClose={() => setDeleteTarget(null)}
      />

      <Snackbar
        open={Boolean(rolloverNotice)}
        autoHideDuration={4000}
        onClose={() => setRolloverNotice(null)}
        message={rolloverNotice ?? ''}
      />
    </Stack>
  );
}
