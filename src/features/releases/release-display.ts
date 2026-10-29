import type { ChangelogGroup, ChangelogItem, VersionItem } from '../../types/version';

export const CHANGELOG_CATEGORIES = [
  'Added',
  'Fixed',
  'Changed',
  'Improved',
  'Refactored',
  'Removed',
  'Docs',
  'Security',
] as const;

export function getChangelogText(item: ChangelogItem | string): string {
  return typeof item === 'string' ? item : item.text;
}

export function getHeadingCategory(text: string): string | null {
  const normalized = text.trim().replace(/:$/, '');
  return CHANGELOG_CATEGORIES.find(
    (category) => category.toLowerCase() === normalized.toLowerCase(),
  ) ?? null;
}

export function getDisplayChangelogGroups(version: VersionItem): Record<string, ChangelogGroup> {
  const items = version.changelog ?? [];
  const hasLegacyHeadings = items.some(
    (item) => getHeadingCategory(getChangelogText(item)) !== null,
  );

  if (!hasLegacyHeadings && version.changelog_grouped) return version.changelog_grouped;

  const groups: Record<string, ChangelogGroup> = Object.create(null);
  let currentCategory = 'Changed';

  for (const item of items) {
    const text = getChangelogText(item).trim();
    const headingCategory = getHeadingCategory(text);
    if (headingCategory) {
      currentCategory = headingCategory;
      continue;
    }

    const category = !hasLegacyHeadings && typeof item !== 'string' && item.type
      ? item.type
      : currentCategory;
    if (!groups[category]) groups[category] = { items: [], count: 0 };
    groups[category].items.push(item);
    groups[category].count += 1;
  }

  return groups;
}

export function getDisplayDescription(version: VersionItem, fallbackTitle?: string): string {
  const description = version.description?.trim() ?? '';
  const isGeneric = /^(added|fixed|changed|improved|refactored|removed|docs|security):?$/i.test(description)
    || /^Tổng hợp các thay đổi/i.test(description);
  if (description && !isGeneric) return description;

  const firstMeaningfulChange = (version.changelog ?? [])
    .map(getChangelogText)
    .find((text) => text.trim() && !getHeadingCategory(text));

  return firstMeaningfulChange
    ?? fallbackTitle
    ?? 'Cải thiện tính ổn định và trải nghiệm sử dụng.';
}