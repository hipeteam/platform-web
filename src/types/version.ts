export type VersionItem = {
  id: number
  name: string
  version_number: string
  description?: string | null
  is_latest: boolean
  release_date?: string | null
  changelog?: string[] | null
  download_url?: string | null
}

export type VersionCompareResult = {
  current_version: string
  latest_version: string
  is_up_to_date: boolean
  changes: string[]
  changes_count: number
}
