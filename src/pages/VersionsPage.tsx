import { useQuery } from '@tanstack/react-query'
import { getVersions } from '../services/api'

export function VersionsPage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['versions'],
    queryFn: getVersions,
  })

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 300 }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 48, height: 48, border: '4px solid #e2e8f0', borderTopColor: '#667eea', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 16px' }} />
          <p style={{ color: '#64748b', fontSize: 16 }}>Loading versions...</p>
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: 24, textAlign: 'center' }}>
        <p style={{ color: '#dc2626', fontSize: 16, margin: 0 }}>⚠️ Failed to load versions. Please try again.</p>
      </div>
    )
  }

  const styles = {
    card: {
      background: '#fff',
      borderRadius: 16,
      padding: 28,
      boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
    },
    table: {
      width: '100%',
      borderCollapse: 'collapse',
      fontSize: 14,
    },
    th: {
      textAlign: 'left',
      padding: '16px',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      color: '#fff',
      fontWeight: 600,
      fontSize: 13,
      textTransform: 'uppercase',
      letterSpacing: '0.5px',
    },
    td: {
      padding: '16px',
      borderTop: '1px solid #e2e8f0',
      color: '#475569',
      verticalAlign: 'middle',
    },
    badge: (isLatest: boolean) => ({
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      padding: '6px 12px',
      borderRadius: 20,
      fontSize: 12,
      fontWeight: 600,
      background: isLatest ? '#dcfce7' : '#f1f5f9',
      color: isLatest ? '#166534' : '#64748b',
    }),
    versionBadge: {
      display: 'inline-block',
      padding: '6px 12px',
      borderRadius: 8,
      background: '#f1f5f9',
      color: '#475569',
      fontWeight: 600,
      fontSize: 13,
      fontFamily: 'monospace',
    },
  }

  return (
    <div style={styles.card}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h2 style={{ margin: '0 0 8px', fontSize: 24, color: '#1e293b' }}>📋 Version History</h2>
          <p style={{ margin: 0, color: '#64748b', fontSize: 14 }}>Track and manage all released versions</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 13, color: '#64748b' }}>{data?.length || 0} versions</span>
        </div>
      </div>

      {data && data.length > 0 ? (
        <div style={{ overflowX: 'auto' }}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Name</th>
                <th style={styles.th}>Version</th>
                <th style={styles.th}>Description</th>
                <th style={styles.th}>Release Date</th>
                <th style={styles.th}>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.map((item, index) => (
                <tr
                  key={item.id}
                  style={{
                    background: index % 2 === 0 ? '#fff' : '#f8fafc',
                    transition: 'background 0.2s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#f1f5f9')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = index % 2 === 0 ? '#fff' : '#f8fafc')}
                >
                  <td style={{ ...styles.td, fontWeight: 600, color: '#1e293b' }}>{item.name}</td>
                  <td style={styles.td}>
                    <span style={styles.versionBadge}>{item.version_number}</span>
                  </td>
                  <td style={{ ...styles.td, maxWidth: 400 }}>
                    <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.description || <span style={{ color: '#94a3b8' }}>No description</span>}
                    </span>
                  </td>
                  <td style={styles.td}>
                    {item.release_date ? (
                      <span style={{ color: '#64748b', fontSize: 13 }}>
                        {new Date(item.release_date).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    ) : (
                      <span style={{ color: '#94a3b8' }}>—</span>
                    )}
                  </td>
                  <td style={styles.td}>
                    <span style={styles.badge(item.is_latest)}>
                      {item.is_latest ? '⭐' : '○'} {item.is_latest ? 'Latest' : 'Stable'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '60px 20px' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>📦</div>
          <h3 style={{ margin: '0 0 8px', color: '#1e293b', fontSize: 18 }}>No versions yet</h3>
          <p style={{ margin: 0, color: '#64748b', fontSize: 14 }}>Start by creating your first version</p>
        </div>
      )}
    </div>
  )
}
