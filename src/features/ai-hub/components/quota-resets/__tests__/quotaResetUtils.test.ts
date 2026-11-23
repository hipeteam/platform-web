import { describe, expect, it } from 'vitest';
import type { UserQuotaRecord } from '../../../types';
import {
  buildMatrixRows,
  buildUserQuotaPayload,
  canSubmitQuotaDraft,
  computeQuotaMetrics,
  createNewQuotaDraft,
  filterAndSortQuotas,
} from '../quotaResetUtils';

function makeRecord(overrides: Partial<UserQuotaRecord> = {}): UserQuotaRecord {
  return {
    id: 1,
    platform_key: 'codex',
    account_name: 'Alice',
    user_email: 'alice@example.com',
    plan_tier: 'Free',
    quota_remaining: 80,
    quota_limit: 100,
    quota_unit: '%',
    reset_at: '2026-12-01T00:00:00.000Z',
    status: 'ACTIVE',
    note: null,
    source: 'MANUAL',
    agent_paired: false,
    agent_last_seen_at: null,
    quota_windows: [],
    telemetry_json: null,
    updated_at: '2026-11-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('quotaResetUtils', () => {
  it('groups records into account matrix rows and applies platform/search filters', () => {
    const records = [
      makeRecord({ id: 1, account_name: 'Alice', platform_key: 'codex', plan_tier: 'Free' }),
      makeRecord({ id: 2, account_name: 'Alice', platform_key: 'copilot', plan_tier: 'Pro' }),
      makeRecord({ id: 3, account_name: 'Bob', user_email: 'bob@corp.io', platform_key: 'codex' }),
    ];

    const allRows = buildMatrixRows(records, 'all', '', 'account', 'asc');
    expect(allRows).toHaveLength(2);
    expect(allRows[0].account_name).toBe('Alice');
    expect(allRows[0].plan_tier).toBe('Pro');
    expect(Object.keys(allRows[0].providers)).toEqual(['codex', 'copilot']);

    const copilotOnly = buildMatrixRows(records, 'copilot', '', 'account', 'asc');
    expect(copilotOnly).toHaveLength(1);
    expect(copilotOnly[0].account_name).toBe('Alice');

    const byEmail = buildMatrixRows(records, 'all', 'bob@corp', 'account', 'asc');
    expect(byEmail).toHaveLength(1);
    expect(byEmail[0].account_name).toBe('Bob');
  });

  it('filters and sorts flat user quota records', () => {
    const records = [
      makeRecord({ id: 1, account_name: 'Zed', platform_key: 'codex' }),
      makeRecord({ id: 2, account_name: 'Amy', platform_key: 'codex' }),
      makeRecord({ id: 3, account_name: 'Ben', platform_key: 'cursor' }),
    ];

    const filtered = filterAndSortQuotas(records, 'codex', '', 'account', 'asc');
    expect(filtered.map((r) => r.account_name)).toEqual(['Amy', 'Zed']);
  });

  it('computes tightest window percent, exhaustion, and passive-sync staleness', () => {
    const now = Date.parse('2026-11-23T12:00:00.000Z');
    const staleRecord = makeRecord({
      source: 'PASSIVE_SYNC',
      telemetry_json: {
        provider: 'codex',
        account_email: 'alice@example.com',
        collector_version: '1.0.0',
        observed_at: '2026-11-23T11:30:00.000Z',
      },
      quota_windows: [
        { label: '5h', remaining_percent: 45, usage_known: true },
        { label: 'weekly', remaining_percent: 12, usage_known: true },
      ],
    });
    const metrics = computeQuotaMetrics(staleRecord, now);
    expect(metrics.percentRemaining).toBe(12);
    expect(metrics.isExhausted).toBe(false);
    expect(metrics.isSnapshotStale).toBe(true);

    const exhaustedRecord = makeRecord({
      quota_remaining: 0,
      status: 'EXHAUSTED',
    });
    expect(computeQuotaMetrics(exhaustedRecord, now).isExhausted).toBe(true);
  });

  it('validates drafts and builds API payload for simple and multi-window modes', () => {
    const draft = createNewQuotaDraft(1000);
    expect(canSubmitQuotaDraft(draft)).toBe(false); // missing account_name

    draft.account_name = 'Dev Account';
    expect(canSubmitQuotaDraft(draft)).toBe(true);

    const simplePayload = buildUserQuotaPayload(draft);
    expect(simplePayload.account_name).toBe('Dev Account');
    expect(simplePayload.quota_remaining).toBe(100);
    expect(simplePayload.quota_windows).toHaveLength(1);

    draft.show_advanced = true;
    draft.quota_windows = [
      { key: '1', label: '5h', scope: 'GPT', remaining_percent: '60', resets_at: '2026-12-02T10:00', editing: false },
      { key: '2', label: 'Weekly', scope: 'All', remaining_percent: '25', resets_at: '2026-12-01T10:00', editing: false },
    ];
    expect(canSubmitQuotaDraft(draft)).toBe(true);
    const advPayload = buildUserQuotaPayload(draft);
    expect(advPayload.quota_remaining).toBe(25);
    expect(advPayload.quota_windows).toHaveLength(2);
  });
});
