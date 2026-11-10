import { describe, expect, it } from 'vitest'
import {
  computeRecommendedResetDate,
  format24hReset,
  formatCompactReset,
  getRecommendedResetPeriod,
  getResetUrgency,
} from './quota-utils'

describe('Platform Quota Reset Policy', () => {
  it('applies 7-day rule for Google Antigravity regardless of plan', () => {
    expect(getRecommendedResetPeriod('antigravity', 'Free').days).toBe(7)
    expect(getRecommendedResetPeriod('antigravity', 'Pro').days).toBe(7)
  })

  it('applies 30-day Free rule and 7-day Pro rule for Codex, Cursor, and Copilot', () => {
    for (const platform of ['codex', 'cursor', 'copilot']) {
      expect(getRecommendedResetPeriod(platform, 'Free').days).toBe(30)
      expect(getRecommendedResetPeriod(platform, 'Pro').days).toBe(7)
      expect(getRecommendedResetPeriod(platform, 'Ultra').days).toBe(7)
      expect(getRecommendedResetPeriod(platform, 'Team').days).toBe(7)
    }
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
})
