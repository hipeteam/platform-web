import type { UserQuotaWindow } from '../../types'
import { format24hReset, toLocalInput } from '../../quota-utils'

export const knownPlatforms = [
  { key: 'codex', name: 'OpenAI Codex', mark: '✳', color: '#10a37f' },
  { key: 'antigravity', name: 'Google Antigravity', mark: '✦', color: '#4285f4' },
  { key: 'cursor', name: 'Cursor', mark: '⌘', color: '#8b5cf6' },
  { key: 'copilot', name: 'GitHub Copilot', mark: '⚡', color: '#6e40c9' },
]

export type QuotaWindowDraft = {
  key: string
  label: string
  scope: string
  remaining_percent: string
  resets_at: string
  editing: boolean
}

export type UserQuotaDraft = {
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

export function formatReset(iso: string | null, _locale?: string) {
  return format24hReset(iso)
}

export function getQuotaPercent(remaining: number | null, limit: number | null) {
  if (remaining === null || limit === null || limit <= 0) return null
  return Math.min(100, Math.max(0, Math.round((remaining / limit) * 100)))
}

export function formatPercent(value: number, locale: string) {
  return `${new Intl.NumberFormat(locale === 'vi' ? 'vi-VN' : 'en-US', { maximumFractionDigits: 1 }).format(value)}%`
}

export function toWindowDraft(window: UserQuotaWindow, index: number): QuotaWindowDraft {
  return {
    key: `${window.limit_id ?? 'window'}-${index}-${Date.now()}`,
    label: window.label,
    scope: window.scope ?? '',
    remaining_percent:
      window.usage_known !== false && window.remaining_percent != null
        ? String(window.remaining_percent)
        : '',
    resets_at: toLocalInput(window.resets_at ?? null),
    editing: false,
  }
}
