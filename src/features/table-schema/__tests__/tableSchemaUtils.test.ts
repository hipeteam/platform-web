import { describe, expect, it } from 'vitest';
import type { VersionItem } from '@/types/version';
import {
  SCENARIOS,
  computeNextGridCell,
  filterHistoryVersions,
  formatReleaseDate,
  generateLimitFixtureRows,
  getCategoryMeta,
  parseCheckedScenarioIds,
  resolveInitialTabFromHash,
  toggleItemInList,
} from '../tableSchemaUtils';

const MOCK_VERSIONS: VersionItem[] = [
  {
    id: 1,
    name: 'TableSnap 1.2.0',
    version_number: '1.2.0',
    description: 'Added grouped header export',
    release_date: '2026-09-20T00:00:00Z',
    is_latest: true,
    download_url: 'https://example.com/1.2.0.zip',
    changelog: [],
  },
  {
    id: 2,
    name: 'TableSnap 1.1.0',
    version_number: '1.1.0',
    description: 'Formula sanitization guard',
    release_date: '2026-08-10T00:00:00Z',
    is_latest: false,
    download_url: 'https://example.com/1.1.0.zip',
    changelog: [],
  },
  {
    id: 3,
    name: 'TableSnap 1.0.0',
    version_number: '1.0.0',
    description: 'Initial TableSnap release',
    release_date: '2026-07-01T00:00:00Z',
    is_latest: false,
    download_url: null,
    changelog: [],
  },
];

describe('tableSchemaUtils', () => {
  describe('resolveInitialTabFromHash', () => {
    it('maps known section hashes to tabs and defaults to all', () => {
      expect(resolveInitialTabFromHash('#store-kit')).toBe('store');
      expect(resolveInitialTabFromHash('#test-cases')).toBe('studio');
      expect(resolveInitialTabFromHash('#releases')).toBe('extension');
      expect(resolveInitialTabFromHash('')).toBe('all');
      expect(resolveInitialTabFromHash('#unknown')).toBe('all');
    });
  });

  describe('formatReleaseDate', () => {
    it('returns em dash for missing or invalid dates', () => {
      expect(formatReleaseDate(null)).toBe('—');
      expect(formatReleaseDate(undefined)).toBe('—');
      expect(formatReleaseDate('not-a-date')).toBe('—');
    });

    it('formats valid ISO dates into readable US short date', () => {
      expect(formatReleaseDate('2026-09-20T00:00:00Z')).toMatch(/Sep\s+20,\s+2026/);
    });
  });

  describe('getCategoryMeta', () => {
    it('categorizes changelog types accurately', () => {
      expect(getCategoryMeta('added').kind).toBe('added');
      expect(getCategoryMeta('Updated').kind).toBe('changed');
      expect(getCategoryMeta('Changed').kind).toBe('changed');
      expect(getCategoryMeta('Refactor').kind).toBe('refactored');
      expect(getCategoryMeta('BugFix').kind).toBe('fixed');
      expect(getCategoryMeta('Security')).toMatchObject({ kind: 'other', label: 'Security' });
    });
  });

  describe('parseCheckedScenarioIds', () => {
    it('filters only valid scenario ids and handles malformed JSON safely', () => {
      expect(parseCheckedScenarioIds(null)).toEqual([]);
      expect(parseCheckedScenarioIds('{bad json')).toEqual([]);
      expect(parseCheckedScenarioIds('"not-array"')).toEqual([]);
      expect(parseCheckedScenarioIds(JSON.stringify(['everyday', 'nonexistent', 42, 'aria']))).toEqual([
        'everyday',
        'aria',
      ]);
    });
  });

  describe('toggleItemInList', () => {
    it('adds missing items and removes existing ones without mutating input', () => {
      const original = ['a', 'b'];
      expect(toggleItemInList(original, 'c')).toEqual(['a', 'b', 'c']);
      expect(toggleItemInList(original, 'a')).toEqual(['b']);
      expect(original).toEqual(['a', 'b']);
    });
  });

  describe('generateLimitFixtureRows', () => {
    it('generates 5,001 zero-padded rows by default', () => {
      const rows = generateLimitFixtureRows();
      expect(rows).toHaveLength(5001);
      expect(rows[0]).toEqual(['000001', 'Fixture row 1']);
      expect(rows[5000]).toEqual(['005001', 'Fixture row 5001']);
    });
  });

  describe('filterHistoryVersions', () => {
    it('filters versions by version_number or description case-insensitively', () => {
      expect(filterHistoryVersions(MOCK_VERSIONS, '')).toHaveLength(3);
      expect(filterHistoryVersions(MOCK_VERSIONS, '1.1')).toEqual([MOCK_VERSIONS[1]]);
      expect(filterHistoryVersions(MOCK_VERSIONS, 'FORMULA')).toEqual([MOCK_VERSIONS[1]]);
      expect(filterHistoryVersions(MOCK_VERSIONS, 'nomatch')).toEqual([]);
    });
  });

  describe('computeNextGridCell', () => {
    it('navigates within bounds for arrow keys, Home/End, and Ctrl+Home/End', () => {
      expect(computeNextGridCell({ row: 0, column: 0 }, 'ArrowRight', false, 2, 3)).toEqual({ row: 0, column: 1 });
      expect(computeNextGridCell({ row: 0, column: 0 }, 'ArrowLeft', false, 2, 3)).toEqual({ row: 0, column: 0 });
      expect(computeNextGridCell({ row: 0, column: 1 }, 'ArrowDown', false, 2, 3)).toEqual({ row: 1, column: 1 });
      expect(computeNextGridCell({ row: 1, column: 1 }, 'Home', false, 2, 3)).toEqual({ row: 1, column: 0 });
      expect(computeNextGridCell({ row: 1, column: 1 }, 'Home', true, 2, 3)).toEqual({ row: 0, column: 0 });
      expect(computeNextGridCell({ row: 0, column: 0 }, 'End', false, 2, 3)).toEqual({ row: 0, column: 2 });
      expect(computeNextGridCell({ row: 0, column: 0 }, 'End', true, 2, 3)).toEqual({ row: 1, column: 2 });
      expect(computeNextGridCell({ row: 0, column: 0 }, 'Tab', false, 2, 3)).toBeNull();
    });

    it('contains all 6 expected scenarios', () => {
      expect(SCENARIOS.map((s) => s.id)).toEqual(['everyday', 'grouped', 'aliases', 'quality', 'aria', 'limit']);
    });
  });
});
