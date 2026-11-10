import axios from 'axios'
import type { VersionCompareResult, VersionItem } from '../types/version'

interface ApiErrorPayload {
  detail?: unknown
}

const api = axios.create({
  baseURL: import.meta.env.DEV ? '/api' : import.meta.env.VITE_API_URL || '/api',
  timeout: 10_000,
  headers: {
    Accept: 'application/json',
  },
  withCredentials: true,
})

export { api }

interface QueueItem {
  resolve: (token: string) => void
  reject: (err: unknown) => void
}

let isRefreshingAiHub = false
const aiHubQueue: QueueItem[] = []

let isRefreshingPlayer = false
const playerQueue: QueueItem[] = []

function drainQueue(queue: QueueItem[], error: unknown, token: string | null = null) {
  queue.forEach((item) => {
    if (error) {
      item.reject(error)
    } else if (token) {
      item.resolve(token)
    }
  })
  queue.length = 0
}

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error) || error.response?.status !== 401 || typeof window === 'undefined') {
      return Promise.reject(error)
    }

    const originalRequest = error.config as (typeof error.config & { _retry?: boolean }) | undefined
    if (!originalRequest) return Promise.reject(error)

    const url = originalRequest.url ?? ''

    // 1. AI HUB ADMIN REQUESTS: Auto silent refresh with queue
    if (url.includes('/ai-hub/')) {
      const isAuthEndpoint =
        url.includes('/ai-hub/auth/login') ||
        url.includes('/ai-hub/auth/refresh') ||
        url.includes('/ai-hub/auth/logout')

      if (isAuthEndpoint || originalRequest._retry) {
        window.dispatchEvent(new Event('ai-hub:unauthorized'))
        return Promise.reject(error)
      }

      const currentToken = localStorage.getItem('ai_hub_admin_token')
      if (!currentToken) {
        window.dispatchEvent(new Event('ai-hub:unauthorized'))
        return Promise.reject(error)
      }

      originalRequest._retry = true

      if (isRefreshingAiHub) {
        return new Promise((resolve, reject) => {
          aiHubQueue.push({
            resolve: (newToken: string) => {
              originalRequest.headers = originalRequest.headers || {}
              originalRequest.headers.Authorization = `Bearer ${newToken}`
              resolve(api(originalRequest))
            },
            reject: (err) => reject(err),
          })
        })
      }

      isRefreshingAiHub = true

      try {
        const { data } = await axios.post<{ access_token: string; expires_in: number }>(
          `${api.defaults.baseURL || '/api'}/ai-hub/auth/refresh`,
          {},
          {
            withCredentials: true,
            headers: { Authorization: `Bearer ${currentToken}` },
          },
        )
        const newToken = data.access_token
        localStorage.setItem('ai_hub_admin_token', newToken)
        if (data.expires_in) {
          localStorage.setItem('ai_hub_admin_token_expires_at', String(Date.now() + data.expires_in * 1000))
        }
        window.dispatchEvent(new CustomEvent('ai-hub:token-refreshed', { detail: { token: newToken } }))

        drainQueue(aiHubQueue, null, newToken)

        originalRequest.headers = originalRequest.headers || {}
        originalRequest.headers.Authorization = `Bearer ${newToken}`
        return await api(originalRequest)
      } catch (refreshErr) {
        drainQueue(aiHubQueue, refreshErr, null)
        window.dispatchEvent(new Event('ai-hub:unauthorized'))
        return Promise.reject(refreshErr)
      } finally {
        isRefreshingAiHub = false
      }
    }

    // 2. GAME / PLAYER REQUESTS: Auto silent refresh with queue
    if (url.includes('/accounts/') || url.includes('/anima/accounts/')) {
      const isPlayerAuthEndpoint =
        url.includes('/login') ||
        url.includes('/register') ||
        url.includes('/refresh')

      if (isPlayerAuthEndpoint || originalRequest._retry) {
        return Promise.reject(error)
      }

      const currentToken = localStorage.getItem('anima_cloud_token')
      if (!currentToken) {
        return Promise.reject(error)
      }

      originalRequest._retry = true

      if (isRefreshingPlayer) {
        return new Promise((resolve, reject) => {
          playerQueue.push({
            resolve: (newToken: string) => {
              originalRequest.headers = originalRequest.headers || {}
              originalRequest.headers.Authorization = `Bearer ${newToken}`
              resolve(api(originalRequest))
            },
            reject: (err) => reject(err),
          })
        })
      }

      isRefreshingPlayer = true

      try {
        const { data } = await axios.post<{ token: string }>(
          `${api.defaults.baseURL || '/api'}/anima/accounts/refresh`,
          {},
          {
            headers: { Authorization: `Bearer ${currentToken}` },
          },
        )
        const newToken = data.token
        localStorage.setItem('anima_cloud_token', newToken)
        window.dispatchEvent(new CustomEvent('anima:token-refreshed', { detail: { token: newToken } }))

        drainQueue(playerQueue, null, newToken)

        originalRequest.headers = originalRequest.headers || {}
        originalRequest.headers.Authorization = `Bearer ${newToken}`
        return await api(originalRequest)
      } catch (refreshErr) {
        drainQueue(playerQueue, refreshErr, null)
        return Promise.reject(refreshErr)
      } finally {
        isRefreshingPlayer = false
      }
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

export async function getVersions(product?: string): Promise<VersionItem[]> {
  const url = product ? `/versions?product=${encodeURIComponent(product)}` : '/versions'
  const { data } = await api.get<VersionItem[]>(url)
  return data
}

export async function fetchLatest(product?: string): Promise<VersionItem | null> {
  try {
    const url = product ? `/versions/latest?product=${encodeURIComponent(product)}` : '/versions/latest'
    const { data } = await api.get<VersionItem>(url)
    return data
  } catch (error) {
    if (!axios.isAxiosError(error) || error.response?.status !== 404) throw error
    const versions = await getVersions(product)
    return versions.find((version) => version.is_latest) ?? versions[0] ?? null
  }
}

export async function compareVersion(currentVersion: string, product?: string): Promise<VersionCompareResult> {
  const { data } = await api.post<VersionCompareResult>('/versions/compare', {
    current_version: currentVersion,
    product_slug: product || 'backlog2redmine',
  })
  return data
}

export async function getHealth(): Promise<{ status: string; service: string }> {
  const { data } = await api.get('/health')
  return data
}
