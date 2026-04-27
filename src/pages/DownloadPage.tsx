import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { compareVersion, fetchLatest } from '../services/api'

export function DownloadPage() {
  const [currentVersion, setCurrentVersion] = useState('1.0.0')

  const latestQuery = useQuery({
    queryKey: ['latest-version'],
    queryFn: fetchLatest,
  })

  const compareQuery = useQuery({
    queryKey: ['compare-version', currentVersion],
    queryFn: () => compareVersion(currentVersion),
    enabled: currentVersion.trim().length > 0,
  })

  if (latestQuery.isLoading) return <div>Loading version info...</div>
  if (latestQuery.isError) return <div>Failed to load version info: {latestQuery.error?.message}</div>
  if (!latestQuery.data) return <div>No version data available</div>

  const latest = latestQuery.data
  const compare = compareQuery.data

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <section style={{ background: '#fff', borderRadius: 12, padding: 20, boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}>
        <h2 style={{ marginTop: 0 }}>Download Latest Version</h2>
        <p><strong>Latest:</strong> {latest.version_number}</p>
        <p>{latest.description || 'No description'}</p>
        <a
          href="#"
          style={{ display: 'inline-block', padding: '10px 16px', background: '#2563eb', color: '#fff', borderRadius: 8, textDecoration: 'none' }}
        >
          Download
        </a>
        <div style={{ marginTop: 16 }}>
          <h3>Release Notes</h3>
          {latest.changelog && latest.changelog.length > 0 ? (
            <ul>
              {latest.changelog.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          ) : (
            <div>No release notes available.</div>
          )}
        </div>
      </section>

      <section style={{ background: '#fff', borderRadius: 12, padding: 20, boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}>
        <h2 style={{ marginTop: 0 }}>Check Your Version</h2>
        <input
          value={currentVersion}
          onChange={(e) => setCurrentVersion(e.target.value)}
          placeholder="Enter current version"
          style={{ width: 240, padding: 10, borderRadius: 8, border: '1px solid #d1d5db' }}
        />
        {compareQuery.isLoading && <p>Checking...</p>}
        {compareQuery.isError && <p style={{color: 'red'}}>Error checking version</p>}
        {compare && (
          <div style={{ marginTop: 16 }}>
            <p><strong>Current:</strong> {compare.current_version}</p>
            <p><strong>Latest:</strong> {compare.latest_version}</p>
            <p>
              <strong>Status:</strong> {compare.is_up_to_date ? 'Up to date' : 'Update available'}
            </p>
            {!compare.is_up_to_date && compare.changes_count > 0 && (
              <ul>
                {compare.changes.map((change, index) => (
                  <li key={index}>{change}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      <Link to="/versions">Go to version management</Link>
    </div>
  )
}
