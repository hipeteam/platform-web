export type ChangelogItem = {
  text: string
  level: number
  type?: string | null
}

export type ChangelogGroup = {
  items: (ChangelogItem | string)[]
  count: number
}

export type VersionItem = {
  id: number
  product_slug?: string
  name: string
  version_number: string
  description?: string | null
  is_latest: boolean
  release_date?: string | null
  changelog?: (ChangelogItem | string)[] | null
  changelog_grouped?: Record<string, ChangelogGroup> | null
  download_url?: string | null
}

export type VersionCompareResult = {
  current_version: string
  latest_version: string
  is_up_to_date: boolean
  changes: (ChangelogItem | string)[]
  changes_count: number
  changes_grouped?: Record<string, ChangelogGroup> | null
}
