/** @format */

import { api as client } from '@/services/api'
import type {
  AssetsDeleteRequest,
  AssetsDeleteResponse,
  AssetsListQuery,
  AssetsListResponse,
  AssetsStatsResponse,
  AssetsUploadRequest,
  AssetsUploadResponse,
} from './types'

export async function getAssetsStats(): Promise<AssetsStatsResponse> {
  const { data } = await client.get<AssetsStatsResponse>('/admin/assets/stats')
  return data
}

export async function getAssetsList(query: AssetsListQuery = {}): Promise<AssetsListResponse> {
  const { data } = await client.get<AssetsListResponse>('/admin/assets', {
    params: query,
    paramsSerializer: (idx) => {
      const params = new URLSearchParams()
      for (const [key, value] of Object.entries(idx)) {
        if (value === undefined || value === null) continue
        params.append(key, String(value))
      }
      return params.toString()
    },
  })
  return data
}

export async function presignAssetsUpload(
  payload: AssetsUploadRequest,
): Promise<AssetsUploadResponse> {
  const { data } = await client.post<AssetsUploadResponse>('/admin/assets/upload', payload)
  return data
}

export async function deleteAssets(payload: AssetsDeleteRequest): Promise<AssetsDeleteResponse> {
  const { data } = await client.delete<AssetsDeleteResponse>('/admin/assets', {
    data: payload,
  })
  return data
}
