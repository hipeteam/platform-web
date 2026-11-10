export function toLocalInput(iso: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (isNaN(date.getTime())) return ''
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

export function formatCompactReset(iso: string | null): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (isNaN(date.getTime())) return '—'
  const d = String(date.getDate()).padStart(2, '0')
  const m = String(date.getMonth() + 1).padStart(2, '0')
  return `${d}/${m}`
}

/** Formats ISO timestamp to 24h format: DD/MM/YYYY HH:mm */
export function format24hReset(iso: string | null): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (isNaN(date.getTime())) return '—'
  const d = String(date.getDate()).padStart(2, '0')
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const y = date.getFullYear()
  const hours = String(date.getHours()).padStart(2, '0')
  const mins = String(date.getMinutes()).padStart(2, '0')
  return `${d}/${m}/${y} ${hours}:${mins}`
}

export type ResetUrgency = {
  status: 'EXPIRED' | 'URGENT' | 'NORMAL' | 'NONE'
  labelVi: string
  labelEn: string
  color: 'error' | 'warning' | 'success' | 'default'
}

/** Determines urgency status (expired or <= 3 days left) */
export function getResetUrgency(iso: string | null, nowMs = Date.now()): ResetUrgency {
  if (!iso) return { status: 'NONE', labelVi: 'Chưa có', labelEn: 'None', color: 'default' }
  const target = new Date(iso).getTime()
  if (isNaN(target)) return { status: 'NONE', labelVi: '—', labelEn: '—', color: 'default' }
  const diffMs = target - nowMs

  if (diffMs < 0) {
    return { status: 'EXPIRED', labelVi: 'Quá hạn', labelEn: 'Expired', color: 'error' }
  }
  const diffHours = diffMs / (3600 * 1000)
  if (diffHours <= 24) {
    return { status: 'URGENT', labelVi: 'Hôm nay', labelEn: 'Today', color: 'warning' }
  }
  const diffDays = Math.ceil(diffMs / (24 * 3600 * 1000))
  if (diffDays <= 3) {
    return { status: 'URGENT', labelVi: `Còn ${diffDays} ngày`, labelEn: `${diffDays}d left`, color: 'warning' }
  }
  return { status: 'NORMAL', labelVi: `Còn ${diffDays} ngày`, labelEn: `${diffDays}d left`, color: 'success' }
}

export type RecommendedResetPeriod =
  | { kind: 'interval'; days: number; labelVi: string; labelEn: string }
  | { kind: 'monthly'; dayOfMonth: number; labelVi: string; labelEn: string }

export function getRecommendedResetPeriod(platformKey: string, planTier: string): RecommendedResetPeriod {
  const p = (platformKey || '').trim().toLowerCase()
  const tier = (planTier || '').trim().toLowerCase()
  const isPro = tier.includes('pro') || tier.includes('ultra') || tier.includes('plus') || tier.includes('paid') || tier.includes('team')

  if (p === 'antigravity') {
    return { kind: 'interval', days: 7, labelVi: '1 tuần / lần', labelEn: 'Weekly (7 days)' }
  }
  if (['codex', 'cursor', 'copilot'].includes(p)) {
    if (isPro) {
      return { kind: 'interval', days: 7, labelVi: 'Pro: 1 tuần', labelEn: 'Pro: 1 week' }
    }
    if (p === 'copilot') {
      return { kind: 'monthly', dayOfMonth: 1, labelVi: 'Free: ngày 1 hằng tháng', labelEn: 'Free: on the 1st of each month' }
    }
    return { kind: 'interval', days: 30, labelVi: 'Free: 1 tháng', labelEn: 'Free: 1 month' }
  }
  return { kind: 'interval', days: 7, labelVi: '1 tuần', labelEn: '1 week' }
}

export function computeRecommendedResetDate(platformKey: string, planTier: string, fromDate = new Date()): string {
  const period = getRecommendedResetPeriod(platformKey, planTier)
  if (period.kind === 'monthly') {
    const target = new Date(
      fromDate.getFullYear(),
      fromDate.getMonth() + 1,
      period.dayOfMonth
    )
    return toLocalInput(target.toISOString())
  }
  const target = new Date(fromDate.getTime() + period.days * 24 * 60 * 60 * 1000)
  return toLocalInput(target.toISOString())
}

export type QuotaSortField = 'account' | 'plan'
export type QuotaSortOrder = 'asc' | 'desc'

export function compareQuotaAccounts<T extends { account_name: string; user_email?: string | null; plan_tier?: string; platform_key?: string }>(
  a: T,
  b: T,
  sortField: QuotaSortField = 'account',
  sortOrder: QuotaSortOrder = 'asc'
): number {
  let result = 0
  if (sortField === 'account') {
    const valA = (a.account_name || a.user_email || '').toLowerCase()
    const valB = (b.account_name || b.user_email || '').toLowerCase()
    result = valA.localeCompare(valB, undefined, { numeric: true, sensitivity: 'base' })
    if (result === 0) {
      const emailA = (a.user_email || '').toLowerCase()
      const emailB = (b.user_email || '').toLowerCase()
      result = emailA.localeCompare(emailB, undefined, { numeric: true, sensitivity: 'base' })
    }
    if (result === 0 && a.platform_key && b.platform_key) {
      result = a.platform_key.localeCompare(b.platform_key)
    }
  } else if (sortField === 'plan') {
    result = (a.plan_tier || '').localeCompare(b.plan_tier || '', undefined, { sensitivity: 'base' })
    if (result === 0) {
      const valA = (a.account_name || a.user_email || '').toLowerCase()
      const valB = (b.account_name || b.user_email || '').toLowerCase()
      result = valA.localeCompare(valB, undefined, { numeric: true, sensitivity: 'base' })
    }
  }
  return sortOrder === 'asc' ? result : -result
}

