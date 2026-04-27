import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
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

  if (latestQuery.isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 300 }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 48, height: 48, border: '4px solid #e2e8f0', borderTopColor: '#667eea', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 16px' }} />
          <p style={{ color: '#64748b', fontSize: 16 }}>Loading version info...</p>
        </div>
      </div>
    )
  }

  if (latestQuery.isError) {
    return (
      <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: 24, textAlign: 'center' }}>
        <p style={{ color: '#dc2626', fontSize: 16, margin: 0 }}>Failed to load version info: {latestQuery.error?.message}</p>
      </div>
    )
  }

  if (!latestQuery.data) {
    return (
      <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 12, padding: 24, textAlign: 'center' }}>
        <p style={{ color: '#92400e', fontSize: 16, margin: 0 }}>No version data available</p>
      </div>
    )
  }

  const latest = latestQuery.data
  const compare = compareQuery.data

  const styles = {
    card: {
      background: '#fff',
      borderRadius: 16,
      padding: 28,
      boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
      transition: 'transform 0.2s ease, box-shadow 0.2s ease',
    },
    badge: {
      display: 'inline-block',
      padding: '6px 12px',
      borderRadius: 20,
      fontSize: 12,
      fontWeight: 600,
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      color: '#fff',
      marginBottom: 16,
    },
    button: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 8,
      padding: '14px 28px',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      color: '#fff',
      borderRadius: 10,
      textDecoration: 'none',
      fontWeight: 600,
      fontSize: 15,
      boxShadow: '0 4px 14px rgba(102, 126, 234, 0.4)',
      transition: 'transform 0.2s ease, box-shadow 0.2s ease',
      border: 'none',
      cursor: 'pointer',
    },
    input: {
      width: 280,
      padding: '12px 16px',
      borderRadius: 10,
      border: '2px solid #e2e8f0',
      fontSize: 14,
      outline: 'none',
      transition: 'border-color 0.2s ease',
    },
    statusBadge: (isUpToDate: boolean) => ({
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      padding: '8px 16px',
      borderRadius: 20,
      fontSize: 13,
      fontWeight: 600,
      background: isUpToDate ? '#dcfce7' : '#fef3c7',
      color: isUpToDate ? '#166534' : '#92400e',
    }),
  }

  return (
    <div style={{ display: 'grid', gap: 24 }}>
      {/* Latest Version Card */}
      <section style={styles.card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
          <div>
            <span style={styles.badge}>🚀 Latest Version</span>
            <h2 style={{ margin: '12px 0 8px', fontSize: 28, color: '#1e293b' }}>{latest.version_number}</h2>
            <p style={{ margin: 0, color: '#64748b', fontSize: 15 }}>{latest.description || 'No description available'}</p>
          </div>
          <a
            href="#"
            style={styles.button}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)'
              e.currentTarget.style.boxShadow = '0 6px 20px rgba(102, 126, 234, 0.5)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)'
              e.currentTarget.style.boxShadow = '0 4px 14px rgba(102, 126, 234, 0.4)'
            }}
          >
            ⬇️ Download Now
          </a>
        </div>

        {latest.changelog && latest.changelog.length > 0 && (
          <div style={{ marginTop: 24, paddingTop: 24, borderTop: '1px solid #e2e8f0' }}>
            <h3 style={{ margin: '0 0 16px', fontSize: 16, color: '#1e293b', display: 'flex', alignItems: 'center', gap: 8 }}>
              📝 What's New
            </h3>
            <ul style={{ margin: 0, paddingLeft: 20 }}>
              {latest.changelog.map((item, index) => (
                <li key={index} style={{ color: '#475569', marginBottom: 8, lineHeight: 1.6 }}>{item}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Version Checker Card */}
      <section style={styles.card}>
        <h2 style={{ margin: '0 0 20px', fontSize: 20, color: '#1e293b', display: 'flex', alignItems: 'center', gap: 10 }}>
          🔍 Check Your Version
        </h2>
        <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
          <input
            value={currentVersion}
            onChange={(e) => setCurrentVersion(e.target.value)}
            placeholder="Enter your current version (e.g., 1.0.0)"
            style={styles.input}
            onFocus={(e) => e.target.style.borderColor = '#667eea'}
            onBlur={(e) => e.target.style.borderColor = '#e2e8f0'}
          />
        </div>

        {compareQuery.isLoading && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#64748b' }}>
            <div style={{ width: 20, height: 20, border: '2px solid #e2e8f0', borderTopColor: '#667eea', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
            <span>Checking version...</span>
          </div>
        )}

        {compareQuery.isError && (
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: 16 }}>
            <p style={{ color: '#dc2626', margin: 0, fontSize: 14 }}>⚠️ Error checking version. Please try again.</p>
          </div>
        )}

        {compare && (
          <div style={{ background: '#f8fafc', borderRadius: 12, padding: 20 }}>
            <div style={{ display: 'grid', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: '#64748b', fontSize: 14 }}>Your Version</span>
                <span style={{ fontWeight: 600, color: '#1e293b', fontSize: 16 }}>{compare.current_version}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: '#64748b', fontSize: 14 }}>Latest Version</span>
                <span style={{ fontWeight: 600, color: '#1e293b', fontSize: 16 }}>{compare.latest_version}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTop: '1px solid #e2e8f0' }}>
                <span style={{ color: '#64748b', fontSize: 14 }}>Status</span>
                <span style={styles.statusBadge(compare.is_up_to_date)}>
                  {compare.is_up_to_date ? '✅' : '⚠️'} {compare.is_up_to_date ? 'Up to date' : 'Update available'}
                </span>
              </div>
            </div>

            {!compare.is_up_to_date && compare.changes_count > 0 && (
              <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid #e2e8f0' }}>
                <h4 style={{ margin: '0 0 12px', fontSize: 14, color: '#1e293b' }}>🎯 Available Updates:</h4>
                <ul style={{ margin: 0, paddingLeft: 20 }}>
                  {compare.changes.map((change, index) => (
                    <li key={index} style={{ color: '#475569', marginBottom: 6, fontSize: 14 }}>{change}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
