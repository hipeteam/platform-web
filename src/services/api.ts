import axios from 'axios'
import type { VersionCompareResult, VersionItem } from '../types/version'

interface ApiErrorPayload {
  detail?: unknown
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 10_000,
  headers: {
    Accept: 'application/json',
  },
  withCredentials: true,
})

export { api }

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401 && typeof window !== 'undefined') {
      window.dispatchEvent(new Event('ai-hub:unauthorized'))
    }
    return Promise.reject(error)
  },
)

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (!axios.isAxiosError<ApiErrorPayload>(error)) return fallback
  if (error.code === 'ECONNABORTED') return 'The request timed out. Please try again.'
  if (!error.response) return 'Unable to reach the API. Check your connection and try again.'
  const detail = error.response.data?.detail
  return typeof detail === 'string' && detail.trim() ? detail : fallback
}

export async function getVersions(): Promise<VersionItem[]> {
  const { data } = await api.get<VersionItem[]>('/versions')
  return data
}

export async function fetchLatest(): Promise<VersionItem | null> {
  try {
    const { data } = await api.get<VersionItem>('/versions/latest')
    return data
  } catch (error) {
    if (!axios.isAxiosError(error) || error.response?.status !== 404) throw error
    const versions = await getVersions()
    return versions.find((version) => version.is_latest) ?? versions[0] ?? null
  }
}

export async function compareVersion(currentVersion: string): Promise<VersionCompareResult> {
  const { data } = await api.post<VersionCompareResult>('/versions/compare', {
    current_version: currentVersion,
  })
  return data
}

export async function getHealth(): Promise<{ status: string; service: string }> {
  const { data } = await api.get('/health')
  return data
}
