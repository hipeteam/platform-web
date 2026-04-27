import { useQuery } from '@tanstack/react-query'
import { getVersions } from '../services/api'
import { colors, gradients, shadows, borderRadius, spacing, transitions, animations } from '../styles/theme'

interface Version {
  id: number
  name: string
  version_number: string
  description: string
  release_date: string
  is_latest: boolean
}

export function VersionsPage() {
  const { data, isLoading, isError } = useQuery<Version[]>({
    queryKey: ['versions'],
    queryFn: getVersions,
  })

  const styles = {
    container: {
      animation: 'slideUp 0.5s ease-out',
    } as React.CSSProperties,
    card: {
      background: '#fff',
      borderRadius: borderRadius.xl,
      padding: spacing['2xl'],
      boxShadow: shadows.lg,
      border: `1px solid ${colors.slate[100]}`,
    } as React.CSSProperties,
    table: {
      width: '100%',
      borderCollapse: 'collapse',
      fontSize: '14px',
    } as React.CSSProperties,
    th: {
      textAlign: 'left' as const,
      padding: `${spacing.lg} ${spacing.xl}`,
      background: gradients.primary,
      color: '#fff',
      fontWeight: 700,
      fontSize: '12px',
      textTransform: 'uppercase' as const,
      letterSpacing: '0.8px',
      borderBottom: 'none',
    } as React.CSSProperties,
    td: {
      padding: `${spacing.lg} ${spacing.xl}`,
      borderTop: `1px solid ${colors.slate[200]}`,
      color: colors.slate[600],
      verticalAlign: 'middle' as const,
      transition: `background ${transitions.fast}`,
    } as React.CSSProperties,
    badge: (isLatest: boolean) => ({
      display: 'inline-flex',
      alignItems: 'center',
      gap: '6px',
      padding: `${spacing.xs} ${spacing.md}`,
      borderRadius: borderRadius.full,
      fontSize: '12px',
      fontWeight: 700,
      background: isLatest ? colors.success.light : colors.slate[100],
      color: isLatest ? colors.success.dark : colors.slate[600],
      boxShadow: isLatest ? 'inset 0 2px 4px rgba(34, 197, 94, 0.15)' : 'none',
      transition: `transform ${transitions.fast}`,
    } as React.CSSProperties),
    versionBadge: {
      display: 'inline-block',
      padding: `${spacing.xs} ${spacing.sm}`,
      borderRadius: borderRadius.md,
      background: `linear-gradient(135deg, ${colors.slate[100]} 0%, ${colors.slate[200]} 100%)`,
      color: colors.slate[700],
      fontWeight: 700,
      fontSize: '13px',
      fontFamily: 'monospace',
      border: `1px solid ${colors.slate[200]}`,
      boxShadow: shadows.sm,
    } as React.CSSProperties,
    header: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.xl,
      flexWrap: 'wrap' as const,
      gap: spacing.md,
    } as React.CSSProperties,
    countBadge: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: spacing.sm,
      padding: `${spacing.sm} ${spacing.md}`,
      background: `linear-gradient(135deg, ${colors.slate[100]} 0%, ${colors.slate[200]} 100%)`,
      borderRadius: borderRadius.full,
      fontSize: '13px',
      fontWeight: 600,
      color: colors.slate[600],
      border: `1px solid ${colors.slate[200]}`,
    } as React.CSSProperties,
  }

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        <div style={{ textAlign: 'center', animation: 'scaleIn 0.5s ease-out' }}>
          <div 
            style={{ 
              width: 56, 
              height: 56, 
              border: '4px solid #e2e8f0', 
              borderTopColor: '#6366f1', 
              borderRadius: '50%', 
              animation: 'spin 1s linear infinite',
              margin: '0 auto 24px',
              boxShadow: '0 0 20px rgba(99, 102, 241, 0.3)',
            }} 
          />
          <p style={{ color: colors.slate[500], fontSize: 16, fontWeight: 500 }}>Loading versions...</p>
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div style={{ 
        background: colors.error.light, 
        border: `1px solid ${colors.error.light}`, 
        borderRadius: borderRadius.xl, 
        padding: spacing.xl, 
        textAlign: 'center',
        animation: 'fadeIn 0.3s ease-out',
      }}>
        <div style={{ fontSize: 48, marginBottom: spacing.md }}>⚠️</div>
        <p style={{ color: colors.error.dark, fontSize: 16, margin: 0, fontWeight: 600 }}>Failed to load versions</p>
        <p style={{ color: colors.slate[500], fontSize: 14, marginTop: spacing.sm }}>Please try again later</p>
      </div>
    )
  }

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <div>
          <h2 style={{ 
            margin: `0 0 ${spacing.sm}`, 
            fontSize: 28, 
            color: colors.slate[800],
            fontWeight: 800,
            letterSpacing: '-0.5px',
          }}>
            📋 Version History
          </h2>
          <p style={{ 
            margin: 0, 
            color: colors.slate[500], 
            fontSize: 14,
            fontWeight: 400,
          }}>
            Track and manage all released versions
          </p>
        </div>
        <div style={styles.countBadge}>
          <span style={{ 
            width: 24, 
            height: 24, 
            borderRadius: '50%', 
            background: gradients.primary,
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 12,
            fontWeight: 700,
          }}>{data?.length || 0}</span>
          <span>total versions</span>
        </div>
      </div>

      {data && data.length > 0 ? (
        <div style={{ overflowX: 'auto', borderRadius: borderRadius.lg, border: `1px solid ${colors.slate[200]}` }}>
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
                    background: index % 2 === 0 ? '#fff' : colors.slate[50],
                    transition: `all ${transitions.normal}`,
                    animation: 'fadeInUp 0.4s ease-out',
                    animationDelay: `${index * 0.05}s`,
                    animationFillMode: 'both',
                  }}
                  onMouseEnter={(e) => {
                    Object.assign(e.currentTarget.style, {
                      background: colors.slate[50],
                      transform: 'scale(1.01)',
                    })
                  }}
                  onMouseLeave={(e) => {
                    Object.assign(e.currentTarget.style, {
                      background: index % 2 === 0 ? '#fff' : colors.slate[50],
                      transform: 'scale(1)',
                    })
                  }}
                >
                  <td style={{ 
                    ...styles.td, 
                    fontWeight: 700, 
                    color: colors.slate[800],
                    fontSize: '15px',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: spacing.sm }}>
                      <span style={{ 
                        width: 32, 
                        height: 32, 
                        borderRadius: borderRadius.md,
                        background: gradients.primary,
                        color: '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 14,
                        fontWeight: 700,
                      }}>
                        {item.name.charAt(0)}
                      </span>
                      {item.name}
                    </div>
                  </td>
                  <td style={styles.td}>
                    <span style={styles.versionBadge}>{item.version_number}</span>
                  </td>
                  <td style={{ 
                    ...styles.td, 
                    maxWidth: 400,
                    color: colors.slate[600],
                    lineHeight: 1.5,
                  }}>
                    <span style={{ 
                      display: 'block', 
                      overflow: 'hidden', 
                      textOverflow: 'ellipsis', 
                      whiteSpace: 'nowrap',
                      title: item.description || 'No description',
                    }}>
                      {item.description || <span style={{ color: colors.slate[400], fontStyle: 'italic' }}>No description</span>}
                    </span>
                  </td>
                  <td style={{ ...styles.td, fontSize: '13px', fontWeight: 500 }}>
                    {item.release_date ? (
                      <span style={{ color: colors.slate[600] }}>
                        {new Date(item.release_date).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    ) : (
                      <span style={{ color: colors.slate[400] }}>—</span>
                    )}
                  </td>
                  <td style={styles.td}>
                    <span 
                      style={styles.badge(item.is_latest)}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'scale(1.05)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'scale(1)'
                      }}
                    >
                      <span style={{ fontSize: 14 }}>{item.is_latest ? '⭐' : '○'}</span>
                      <span>{item.is_latest ? 'Latest' : 'Stable'}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ 
          textAlign: 'center', 
          padding: `${spacing['3xl']} ${spacing.xl}`,
          animation: 'fadeIn 0.5s ease-out',
        }}>
          <div style={{ fontSize: 64, marginBottom: spacing.xl }}>📦</div>
          <h3 style={{ 
            margin: `0 0 ${spacing.md}`, 
            color: colors.slate[800], 
            fontSize: 20,
            fontWeight: 700,
          }}>
            No versions yet
          </h3>
          <p style={{ 
            margin: 0, 
            color: colors.slate[500], 
            fontSize: 14,
            fontWeight: 400,
          }}>
            Start by creating your first version
          </p>
        </div>
      )}

      <style>{`
        ${animations.slideUp}
        ${animations.fadeIn}
        ${animations.fadeInUp}
        ${animations.spin}
        ${animations.scaleIn}
      `}</style>
    </div>
  )
}
