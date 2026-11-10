import { describe, expect, it } from 'vitest'
import {
  compareQuotaAccounts,
  computeRecommendedResetDate,
  format24hReset,
  formatCompactReset,
  getRecommendedResetPeriod,
  getResetUrgency,
} from './quota-utils'

describe('Platform Quota Reset Policy', () => {
  it('applies 7-day rule for Google Antigravity regardless of plan', () => {
    expect(getRecommendedResetPeriod('antigravity', 'Free')).toMatchObject({ kind: 'interval', days: 7 })
    expect(getRecommendedResetPeriod('antigravity', 'Pro')).toMatchObject({ kind: 'interval', days: 7 })
  })

  it('applies 30-day Free and 7-day Pro rules for Codex and Cursor', () => {
    for (const platform of ['codex', 'cursor']) {
      expect(getRecommendedResetPeriod(platform, 'Free')).toMatchObject({ kind: 'interval', days: 30 })
      expect(getRecommendedResetPeriod(platform, 'Pro')).toMatchObject({ kind: 'interval', days: 7 })
      expect(getRecommendedResetPeriod(platform, 'Ultra')).toMatchObject({ kind: 'interval', days: 7 })
      expect(getRecommendedResetPeriod(platform, 'Team')).toMatchObject({ kind: 'interval', days: 7 })
    }
    expect(getRecommendedResetPeriod('copilot', 'Pro')).toMatchObject({ kind: 'interval', days: 7 })
    expect(getRecommendedResetPeriod('copilot', 'Ultra')).toMatchObject({ kind: 'interval', days: 7 })
    expect(getRecommendedResetPeriod('copilot', 'Team')).toMatchObject({ kind: 'interval', days: 7 })
  })

  it('recommends the next first-of-month reset for GitHub Copilot Free', () => {
    expect(getRecommendedResetPeriod('copilot', 'Free')).toMatchObject({ kind: 'monthly', dayOfMonth: 1 })
    expect(computeRecommendedResetDate('copilot', 'Free', new Date(2026, 10, 30, 12))).toMatch(
      /^2026-12-01T/
    )
    expect(computeRecommendedResetDate('copilot', 'Free', new Date(2026, 11, 15, 12))).toMatch(
      /^2027-01-01T/
    )
  })

  it('computes correct ISO datetime string in the future', () => {
    const fixedNow = new Date('2026-11-09T12:00:00Z')
    const result = computeRecommendedResetDate('codex', 'Free', fixedNow)
    expect(result).toBeTruthy()
    expect(result.startsWith('2026-12')).toBe(true)
  })

  it('formats compact DD/MM reset dates properly', () => {
    expect(formatCompactReset(null)).toBe('—')
    expect(formatCompactReset('2026-11-20T10:00:00Z')).toBe('20/11')
    expect(formatCompactReset('2026-12-06T00:00:00Z')).toBe('06/12')
  })

  it('formats 24-hour reset timestamps properly without AM/PM', () => {
    expect(format24hReset(null)).toBe('—')
    const formatted = format24hReset('2026-11-20T14:35:00Z')
    expect(formatted).not.toContain('AM')
    expect(formatted).not.toContain('PM')
    expect(formatted).toContain('/11/2026')
  })

  it('evaluates reset urgency correctly', () => {
    const now = new Date('2026-11-10T12:00:00Z').getTime()
    // Past
    expect(getResetUrgency('2026-11-09T00:00:00Z', now).status).toBe('EXPIRED')
    // Today
    expect(getResetUrgency('2026-11-10T18:00:00Z', now).status).toBe('URGENT')
    // Within 2 days
    expect(getResetUrgency('2026-11-12T00:00:00Z', now).status).toBe('URGENT')
    // In 10 days
    expect(getResetUrgency('2026-11-20T00:00:00Z', now).status).toBe('NORMAL')
  })

  describe('compareQuotaAccounts (Default & Custom Sorting)', () => {
    it('sorts by account/email in ascending order by default', () => {
      const items = [
        { account_name: 'Charlie', user_email: 'charlie@test.com' },
        { account_name: 'Alice', user_email: 'alice@test.com' },
        { account_name: 'Bob', user_email: 'bob@test.com' },
      ]
      items.sort((a, b) => compareQuotaAccounts(a, b))
      expect(items.map((i) => i.account_name)).toEqual(['Alice', 'Bob', 'Charlie'])
    })

    it('supports natural numerical sorting (Account-2 before Account-10)', () => {
      const items = [
        { account_name: 'Bot-10', user_email: null },
        { account_name: 'Bot-2', user_email: null },
        { account_name: 'Bot-1', user_email: null },
      ]
      items.sort((a, b) => compareQuotaAccounts(a, b, 'account', 'asc'))
      expect(items.map((i) => i.account_name)).toEqual(['Bot-1', 'Bot-2', 'Bot-10'])
    })

    it('falls back to user_email when account_names are identical or empty', () => {
      const items = [
        { account_name: '', user_email: 'zack@test.com' },
        { account_name: '', user_email: 'adam@test.com' },
      ]
      items.sort((a, b) => compareQuotaAccounts(a, b, 'account', 'asc'))
      expect(items.map((i) => i.user_email)).toEqual(['adam@test.com', 'zack@test.com'])
    })

    it('sorts by descending order when requested', () => {
      const items = [
        { account_name: 'Alice', user_email: null },
        { account_name: 'Charlie', user_email: null },
        { account_name: 'Bob', user_email: null },
      ]
      items.sort((a, b) => compareQuotaAccounts(a, b, 'account', 'desc'))
      expect(items.map((i) => i.account_name)).toEqual(['Charlie', 'Bob', 'Alice'])
    })

    it('sorts by plan tier and breaks ties with account name', () => {
      const items = [
        { account_name: 'Bravo', plan_tier: 'Pro' },
        { account_name: 'Alpha', plan_tier: 'Free' },
        { account_name: 'Charlie', plan_tier: 'Pro' },
      ]
      items.sort((a, b) => compareQuotaAccounts(a, b, 'plan', 'asc'))
      expect(items.map((i) => `${i.plan_tier}:${i.account_name}`)).toEqual([
        'Free:Alpha',
        'Pro:Bravo',
        'Pro:Charlie',
      ])
    })
  })
})
