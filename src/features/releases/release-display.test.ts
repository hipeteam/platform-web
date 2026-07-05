import { describe, expect, it } from 'vitest';
import type { VersionItem } from '../../types/version';
import { getDisplayChangelogGroups, getDisplayDescription } from './release-display';

function version(overrides: Partial<VersionItem> = {}): VersionItem {
  return {
    id: 1,
    name: 'Backlog2Redmine v1.8.09',
    version_number: '1.8.09',
    is_latest: true,
    ...overrides,
  };
}

describe('getDisplayDescription', () => {
  it.each(['Added:', 'Fixed', 'Tổng hợp các thay đổi từ ngày 2026-07-04 đến 2026-07-05.'])(
    'replaces generic description %s with the first meaningful change',
    (description) => {
      expect(getDisplayDescription(version({ description, changelog: ['Added:', 'Hỗ trợ Redmine domain tùy chỉnh.'] })))
        .toBe('Hỗ trợ Redmine domain tùy chỉnh.');
    },
  );

  it('keeps a meaningful release description', () => {
    expect(getDisplayDescription(version({ description: 'Tăng độ ổn định khi kết nối Redmine.' })))
      .toBe('Tăng độ ổn định khi kết nối Redmine.');
  });
});

describe('getDisplayChangelogGroups', () => {
  it('splits legacy heading items and hides the headings', () => {
    const groups = getDisplayChangelogGroups(version({
      changelog: ['Added:', 'Tính năng mới', 'Fixed:', 'Sửa lỗi kết nối'],
    }));

    expect(groups.Added.items).toEqual(['Tính năng mới']);
    expect(groups.Fixed.items).toEqual(['Sửa lỗi kết nối']);
    expect(groups.Added.count).toBe(1);
    expect(groups.Fixed.count).toBe(1);
  });

  it('preserves normalized grouped changelog data', () => {
    const grouped = { Improved: { items: ['Nhanh hơn'], count: 1 } };
    expect(getDisplayChangelogGroups(version({ changelog_grouped: grouped }))).toBe(grouped);
  });
});