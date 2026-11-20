/** @format */

export interface R2Object {
  key: string
  size: number
  last_modified: string
  etag: string
  content_type: string
}

export interface AssetsStatsResponse {
  total_size_bytes: number
  total_size_gb: number
  object_count: number
  quota_total_gb: number
  quota_warn_gb: number
  percent_used: number
  over_warn: boolean
}

export interface AssetsListResponse {
  objects: R2Object[]
  is_truncated: boolean
  next_cursor: string | null
}

export interface AssetsListQuery {
  prefix?: string
  search?: string
  cursor?: string
  max_keys?: number
}

export interface AssetsUploadRequest {
  key: string
  content_type?: string
}

export interface AssetsUploadResponse {
  key: string
  upload_url: string
  method: string
  expires_in: number
}

export interface AssetsDeleteRequest {
  keys: string[]
}

export interface AssetsDeleteResponse {
  deleted: string[]
}

export type AssetKind = 'all' | 'model' | 'image' | 'video' | 'audio' | 'other'

export function assetKindFromKey(key: string): AssetKind {
  const ext = key.slice(key.lastIndexOf('.')).toLowerCase()
  switch (ext) {
    case '.glb':
    case '.gltf':
    case '.fbx':
    case '.blend':
    case '.blend1':
      return 'model'
    case '.png':
    case '.jpg':
    case '.jpeg':
    case '.webp':
    case '.avif':
      return 'image'
    case '.mp4':
    case '.webm':
      return 'video'
    case '.mp3':
    case '.wav':
    case '.ogg':
      return 'audio'
    default:
      return 'other'
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GB`
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(2)} MB`
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(2)} KB`
  return `${bytes} B`
}
