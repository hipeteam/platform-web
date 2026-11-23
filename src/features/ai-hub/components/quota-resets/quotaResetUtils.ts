import {
  compareQuotaAccounts,
  computeRecommendedResetDate,
  format24hReset,
  formatCompactReset,
  getRecommendedResetPeriod,
  getResetUrgency,
  toLocalInput,
  type QuotaSortField,
  type QuotaSortOrder,
} from '../../quota-utils';
import {
  getQuotaPercent,
  toWindowDraft,
  type UserQuotaDraft,
} from '../../pages/quota-resets/helpers';
import type { UserQuotaRecord } from '../../types';

export {
  compareQuotaAccounts,
  computeRecommendedResetDate,
  format24hReset,
  formatCompactReset,
  getRecommendedResetPeriod,
  getResetUrgency,
  toLocalInput,
  type QuotaSortField,
  type QuotaSortOrder,
};

export interface PlatformMeta {
  key: string;
  name: string;
  mark: string;
  color: string;
}

export interface AccountMatrixRow {
  account_name: string;
  user_email: string | null;
  plan_tier: string;
  providers: Record<string, UserQuotaRecord>;
}

export interface QuotaSummaryMetrics {
  percentRemaining: number | null;
  isExhausted: boolean;
  isCooldown: boolean;
  isQuotaUnknown: boolean;
  isSnapshotStale: boolean;
  lastObservedAt: string | null;
}

export function buildMatrixRows(
  records: readonly UserQuotaRecord[],
  platformFilter: string,
  searchQuery: string,
  sortField: QuotaSortField,
  sortOrder: QuotaSortOrder
): AccountMatrixRow[] {
  const map = new Map<string, AccountMatrixRow>();

  for (const item of records) {
    let row = map.get(item.account_name);
    if (!row) {
      row = {
        account_name: item.account_name,
        user_email: item.user_email,
        plan_tier: item.plan_tier,
        providers: {},
      };
      map.set(item.account_name, row);
    }
    if (!row.user_email && item.user_email) row.user_email = item.user_email;
    if (item.plan_tier && item.plan_tier.toLowerCase() === 'pro') {
      row.plan_tier = item.plan_tier;
    }
    row.providers[item.platform_key] = item;
  }

  let rows = Array.from(map.values());
  if (platformFilter !== 'all') {
    rows = rows.filter((r) => Boolean(r.providers[platformFilter]));
  }
  const q = searchQuery.trim().toLowerCase();
  if (q) {
    rows = rows.filter(
      (r) =>
        r.account_name.toLowerCase().includes(q) ||
        Boolean(r.user_email && r.user_email.toLowerCase().includes(q))
    );
  }

  rows.sort((a, b) => compareQuotaAccounts(a, b, sortField, sortOrder));
  return rows;
}

export function filterAndSortQuotas(
  records: readonly UserQuotaRecord[],
  platformFilter: string,
  searchQuery: string,
  sortField: QuotaSortField,
  sortOrder: QuotaSortOrder
): UserQuotaRecord[] {
  let list = [...records];
  if (platformFilter !== 'all') {
    list = list.filter((item) => item.platform_key === platformFilter);
  }
  const q = searchQuery.trim().toLowerCase();
  if (q) {
    list = list.filter(
      (item) =>
        item.account_name.toLowerCase().includes(q) ||
        Boolean(item.user_email && item.user_email.toLowerCase().includes(q))
    );
  }
  return list.sort((a, b) => compareQuotaAccounts(a, b, sortField, sortOrder));
}

export function computeQuotaMetrics(
  quota: UserQuotaRecord,
  nowMs: number = Date.now()
): QuotaSummaryMetrics {
  const quotaWindows = quota.quota_windows ?? [];
  const knownWindows = quotaWindows.filter(
    (window) => window.usage_known !== false && window.remaining_percent != null
  );
  const percentRemaining = knownWindows.length
    ? Math.min(...knownWindows.map((window) => window.remaining_percent as number))
    : quotaWindows.length
      ? null
      : getQuotaPercent(quota.quota_remaining, quota.quota_limit);
  const isExhausted =
    percentRemaining === 0 || (!quotaWindows.length && quota.status === 'EXHAUSTED');
  const isCooldown = quota.status === 'COOLDOWN';
  const isQuotaUnknown = quotaWindows.length > 0 && !knownWindows.length;
  const lastObservedAt = quota.telemetry_json?.observed_at ?? null;
  const isSnapshotStale =
    quota.source === 'PASSIVE_SYNC' &&
    (!lastObservedAt || nowMs - Date.parse(lastObservedAt) > 15 * 60 * 1000);

  return {
    percentRemaining,
    isExhausted,
    isCooldown,
    isQuotaUnknown,
    isSnapshotStale,
    lastObservedAt,
  };
}

export function isValidPercentInput(value: string): boolean {
  if (value === '') return true;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= 100;
}

export function canSubmitQuotaDraft(draft: UserQuotaDraft): boolean {
  if (!draft.account_name.trim()) return false;
  if (!isValidPercentInput(draft.remaining_percent)) return false;
  if (draft.show_advanced) {
    if (draft.quota_windows.length === 0) return false;
    if (draft.quota_windows.some((w) => !w.label.trim())) return false;
    if (draft.quota_windows.some((w) => !isValidPercentInput(w.remaining_percent))) {
      return false;
    }
  }
  return true;
}

export function buildUserQuotaPayload(draft: UserQuotaDraft) {
  let quotaRemaining: number | null = null;
  let resetAtIso: string | undefined;
  let windowsPayload: Array<{
    label: string;
    scope?: string;
    remaining_percent?: number;
    usage_known: boolean;
    resets_at?: string;
  }> = [];

  if (draft.show_advanced && draft.quota_windows.length > 0) {
    const knownRemaining = draft.quota_windows
      .filter((window) => window.remaining_percent !== '')
      .map((window) => Number(window.remaining_percent));
    const resetTimes = draft.quota_windows
      .filter((window) => window.resets_at !== '')
      .map((window) => new Date(window.resets_at).toISOString());
    quotaRemaining = knownRemaining.length
      ? Math.round(Math.min(...knownRemaining))
      : null;
    resetAtIso = resetTimes.length ? resetTimes.sort()[0] : undefined;
    windowsPayload = draft.quota_windows.map((window) => ({
      label: window.label.trim() || 'Mặc định',
      scope: window.scope.trim() || undefined,
      remaining_percent:
        window.remaining_percent === ''
          ? undefined
          : Number(window.remaining_percent),
      usage_known: window.remaining_percent !== '',
      resets_at: window.resets_at
        ? new Date(window.resets_at).toISOString()
        : undefined,
    }));
  } else {
    quotaRemaining =
      draft.remaining_percent !== '' ? Number(draft.remaining_percent) : null;
    resetAtIso = draft.reset_at
      ? new Date(draft.reset_at).toISOString()
      : undefined;
    windowsPayload = [
      {
        label: 'Mặc định',
        remaining_percent:
          draft.remaining_percent === ''
            ? undefined
            : Number(draft.remaining_percent),
        usage_known: draft.remaining_percent !== '',
        resets_at: resetAtIso,
      },
    ];
  }

  return {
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
  };
}

export function createNewQuotaDraft(nowMs: number = Date.now()): UserQuotaDraft {
  const defaultPlatform = 'codex';
  const defaultPlan = 'Free';
  const recReset = computeRecommendedResetDate(defaultPlatform, defaultPlan);
  return {
    platform_key: defaultPlatform,
    account_name: '',
    user_email: '',
    plan_tier: defaultPlan,
    status: 'ACTIVE',
    note: '',
    remaining_percent: '100',
    reset_at: recReset,
    show_advanced: false,
    quota_windows: [
      {
        key: `new-${nowMs}`,
        label: 'Mặc định',
        scope: '',
        remaining_percent: '100',
        resets_at: recReset,
        editing: false,
      },
    ],
  };
}

export function createEditQuotaDraft(quota: UserQuotaRecord): UserQuotaDraft {
  const existingWindows = quota.quota_windows ?? [];
  const windows = existingWindows.length ? existingWindows.map(toWindowDraft) : [];
  const pct =
    quota.quota_remaining !== null
      ? String(getQuotaPercent(quota.quota_remaining, quota.quota_limit) ?? '')
      : '';
  const reset = toLocalInput(quota.reset_at);
  return {
    id: quota.id,
    platform_key: quota.platform_key,
    account_name: quota.account_name,
    user_email: quota.user_email ?? '',
    plan_tier: quota.plan_tier,
    status: quota.status,
    note: quota.note ?? '',
    remaining_percent:
      pct ||
      (existingWindows[0]?.remaining_percent != null
        ? String(existingWindows[0].remaining_percent)
        : '100'),
    reset_at:
      reset ||
      (existingWindows[0]?.resets_at
        ? toLocalInput(existingWindows[0].resets_at)
        : ''),
    show_advanced: existingWindows.length > 1,
    quota_windows: windows.length
      ? windows
      : [
          {
            key: `w-${quota.id}`,
            label: 'Mặc định',
            scope: '',
            remaining_percent: pct || '100',
            resets_at: reset,
            editing: false,
          },
        ],
  };
}
