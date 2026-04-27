import axios from 'axios'
import type { VersionCompareResult, VersionItem } from '../types/version'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
})

export async function getVersions(): Promise<VersionItem[]> {
  const { data } = await api.get<VersionItem[]>('/versions')
  return data
}

export async function fetchLatest(): Promise<VersionItem | null> {
  try {
    const { data } = await api.get<VersionItem>('/versions/latest')
    return data
  } catch {
    const versions = await getVersions()
    return versions[0] ?? null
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
