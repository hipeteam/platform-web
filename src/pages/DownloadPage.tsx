import { useQuery } from '@tanstack/react-query'
import { useState, useEffect } from 'react'
import { compareVersion, fetchLatest } from '../services/api'
import { colors, gradients, shadows, borderRadius, spacing, transitions, commonStyles, animations } from '../styles/theme'

export function DownloadPage() {
  const [currentVersion, setCurrentVersion] = useState('')

  useEffect(() => {
    const checkStoredVersion = () => {
      const stored = localStorage.getItem('extensionVersion')
      if (stored) {
        setCurrentVersion(stored)
        return true
      }
      return false
    }

    if (!checkStoredVersion()) {
      const handleMessage = (event: MessageEvent) => {
        if (event.data?.type === 'EXTENSION_VERSION' && event.data?.version) {
          setCurrentVersion(event.data.version)
          localStorage.setItem('extensionVersion', event.data.version)
          window.removeEventListener('message', handleMessage)
        }
      }

      window.addEventListener('message', handleMessage)

      const timeout = setTimeout(() => {
        window.removeEventListener('message', handleMessage)
      }, 3000)

      return () => {
        window.removeEventListener('message', handleMessage)
        clearTimeout(timeout)
      }
    }
  }, [])

  const latestQuery = useQuery({
    queryKey: ['latest-version'],
    queryFn: fetchLatest,
  })

  const compareQuery = useQuery({
    queryKey: ['compare-version', currentVersion],
    queryFn: () => compareVersion(currentVersion),
    enabled: currentVersion.trim().length > 0,
  })

  const styles = {
    container: {
      display: 'grid',
      gap: spacing.xl,
      animation: 'slideUp 0.5s ease-out',
    } as React.CSSProperties,
    card: {
      background: '#fff',
      borderRadius: borderRadius.xl,
      padding: spacing['2xl'],
      boxShadow: shadows.lg,
      transition: `transform ${transitions.normal}, box-shadow ${transitions.normal}`,
      border: `1px solid ${colors.slate[100]}`,
    } as React.CSSProperties,
    badge: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: '6px',
      padding: `${spacing.xs} ${spacing.md}`,
      borderRadius: borderRadius.full,
      fontSize: '12px',
      fontWeight: 700,
      background: gradients.primary,
      color: '#fff',
      marginBottom: spacing.md,
      boxShadow: shadows.glow,
      textTransform: 'uppercase' as const,
      letterSpacing: '0.5px',
    } as React.CSSProperties,
    button: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: spacing.sm,
      padding: `${spacing.lg} ${spacing.xl}`,
      background: gradients.primary,
      color: '#fff',
      borderRadius: borderRadius.lg,
      textDecoration: 'none',
      fontWeight: 700,
      fontSize: '15px',
      boxShadow: '0 8px 24px rgba(99, 102, 241, 0.4)',
      transition: `all ${transitions.normal}`,
      border: 'none',
      cursor: 'pointer',
      letterSpacing: '-0.2px',
    } as React.CSSProperties,
    input: {
      width: 320,
      padding: `${spacing.md} ${spacing.lg}`,
      borderRadius: borderRadius.lg,
      border: `2px solid ${colors.slate[200]}`,
      fontSize: '14px',
      outline: 'none',
      transition: `all ${transitions.fast}`,
      background: '#fff',
      boxShadow: shadows.sm,
    } as React.CSSProperties,
    statusBadge: (isUpToDate: boolean) => ({
      display: 'inline-flex',
      alignItems: 'center',
      gap: '6px',
      padding: `${spacing.sm} ${spacing.md}`,
      borderRadius: borderRadius.full,
      fontSize: '13px',
      fontWeight: 700,
      background: isUpToDate ? colors.success.light : colors.warning.light,
      color: isUpToDate ? colors.success.dark : colors.warning.dark,
      boxShadow: isUpToDate ? 'inset 0 2px 4px rgba(34, 197, 94, 0.1)' : 'inset 0 2px 4px rgba(245, 158, 11, 0.1)',
    } as React.CSSProperties),
    versionInfo: {
      background: `linear-gradient(135deg, ${colors.slate[50]} 0%, ${colors.slate[100]} 100%)`,
      borderRadius: borderRadius.lg,
      padding: spacing.xl,
      border: `1px solid ${colors.slate[200]}`,
    } as React.CSSProperties,
    changelogItem: {
      display: 'flex',
      alignItems: 'flex-start',
      gap: spacing.sm,
      padding: `${spacing.sm} 0`,
      color: colors.slate[600],
      lineHeight: 1.6,
      animation: 'fadeInLeft 0.4s ease-out',
      animationFillMode: 'both',
    } as React.CSSProperties,
  }

  if (latestQuery.isLoading) {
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
          <p style={{ color: colors.slate[500], fontSize: 16, fontWeight: 500 }}>Loading version info...</p>
        </div>
      </div>
    )
  }

  if (latestQuery.isError) {
    return (
      <div style={{ 
        background: colors.error.light, 
        border: `1px solid ${colors.error.light}`, 
        borderRadius: borderRadius.xl, 
        padding: spacing.xl, 
        textAlign: 'center',
        animation: 'shake 0.5s ease-out',
      }}>
        <div style={{ fontSize: 48, marginBottom: spacing.md }}>⚠️</div>
        <p style={{ color: colors.error.dark, fontSize: 16, margin: 0, fontWeight: 600 }}>Failed to load version info</p>
        <p style={{ color: colors.slate[500], fontSize: 14, marginTop: spacing.sm }}>{latestQuery.error?.message}</p>
      </div>
    )
  }

  if (!latestQuery.data) {
    return (
      <div style={{ 
        background: colors.warning.light, 
        border: `1px solid ${colors.warning.light}`, 
        borderRadius: borderRadius.xl, 
        padding: spacing.xl, 
        textAlign: 'center' 
      }}>
        <div style={{ fontSize: 48, marginBottom: spacing.md }}>📦</div>
        <p style={{ color: colors.warning.dark, fontSize: 16, margin: 0, fontWeight: 600 }}>No version data available</p>
      </div>
    )
  }

  const latest = latestQuery.data
  const compare = compareQuery.data

  return (
    <div style={styles.container}>
      {/* Latest Version Card */}
      <section 
        style={styles.card}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'translateY(-4px)'
          e.currentTarget.style.boxShadow = '0 12px 32px rgba(0,0,0,0.12)'
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'translateY(0)'
          e.currentTarget.style.boxShadow = shadows.lg
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.xl, flexWrap: 'wrap', gap: spacing.md }}>
          <div>
            <span style={styles.badge}>🚀 Latest Version</span>
            <h2 style={{ 
              margin: `${spacing.sm} 0 ${spacing.sm}`, 
              fontSize: 36, 
              color: colors.slate[800],
              fontWeight: 800,
              letterSpacing: '-1px',
              background: gradients.primary,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}>{latest.version_number}</h2>
            <p style={{ margin: 0, color: colors.slate[500], fontSize: 16, lineHeight: 1.6 }}>
              {latest.description || 'No description available'}
            </p>
          </div>
           <a
             href={latest.download_url || "#"}
             style={styles.button}
             onMouseEnter={(e) => {
               e.currentTarget.style.transform = 'translateY(-4px) scale(1.02)'
               e.currentTarget.style.boxShadow = '0 12px 32px rgba(99, 102, 241, 0.5)'
             }}
             onMouseLeave={(e) => {
               e.currentTarget.style.transform = 'translateY(0) scale(1)'
               e.currentTarget.style.boxShadow = '0 8px 24px rgba(99, 102, 241, 0.4)'
             }}
           >
             <span style={{ fontSize: 18 }}>⬇️</span>
             <span>Download Now</span>
           </a>
        </div>

        {latest.changelog && latest.changelog.length > 0 && (
          <div style={{ 
            marginTop: spacing.xl, 
            paddingTop: spacing.xl, 
            borderTop: `1px solid ${colors.slate[200]}` 
          }}>
            <h3 style={{ 
              margin: `0 0 ${spacing.md}`, 
              fontSize: 16, 
              color: colors.slate[700], 
              display: 'flex', 
              alignItems: 'center', 
              gap: spacing.sm,
              fontWeight: 700,
            }}>
              <span>📝</span>
              What's New
            </h3>
            <ul style={{ margin: 0, paddingLeft: spacing.xl, listStyle: 'none' }}>
              {latest.changelog.map((item, index) => (
                <li 
                  key={index} 
                  style={{
                    ...styles.changelogItem,
                    animationDelay: `${index * 0.1}s`,
                  }}
                >
                  <span style={{ 
                    color: '#6366f1', 
                    fontWeight: 700,
                    minWidth: '20px',
                  }}>•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Version Checker Card */}
      <section 
        style={styles.card}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'translateY(-4px)'
          e.currentTarget.style.boxShadow = '0 12px 32px rgba(0,0,0,0.12)'
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'translateY(0)'
          e.currentTarget.style.boxShadow = shadows.lg
        }}
      >
        <h2 style={{ 
          margin: `0 0 ${spacing.xl}`, 
          fontSize: 22, 
          color: colors.slate[800], 
          display: 'flex', 
          alignItems: 'center', 
          gap: spacing.sm,
          fontWeight: 700,
          letterSpacing: '-0.5px',
        }}>
          <span>🔍</span>
          Check Your Version
        </h2>
        <div style={{ display: 'flex', gap: spacing.md, marginBottom: spacing.xl, flexWrap: 'wrap' }}>
          <input
            value={currentVersion}
            onChange={(e) => setCurrentVersion(e.target.value)}
            placeholder="Enter your current version (e.g., 1.0.0)"
            style={styles.input}
            onFocus={(e) => {
              e.target.style.borderColor = '#6366f1'
              e.target.style.boxShadow = '0 0 0 4px rgba(99, 102, 241, 0.1)'
            }}
            onBlur={(e) => {
              e.target.style.borderColor = colors.slate[200]
              e.target.style.boxShadow = shadows.sm
            }}
          />
        </div>

         {compareQuery.isLoading && (
           <div style={{ 
             display: 'flex', 
             alignItems: 'center', 
             gap: spacing.md, 
             color: colors.slate[500],
             padding: spacing.lg,
             background: colors.slate[50],
             borderRadius: borderRadius.lg,
             animation: 'fadeIn 0.3s ease-out',
           }}>
             <div 
               style={{ 
                 width: 24, 
                 height: 24, 
                 border: '3px solid #e2e8f0', 
                 borderTopColor: '#6366f1', 
                 borderRadius: '50%', 
                 animation: 'spin 1s linear infinite' 
               }} 
             />
             <span style={{ fontWeight: 500 }}>Checking version...</span>
           </div>
         )}

         {currentVersion && !compareQuery.isLoading && !compareQuery.isError && !compare && (
           <div style={{ 
             display: 'flex', 
             alignItems: 'center', 
             gap: spacing.md, 
             color: colors.slate[500],
             padding: spacing.lg,
             background: colors.slate[50],
             borderRadius: borderRadius.lg,
             animation: 'fadeIn 0.3s ease-out',
           }}>
             <span style={{ fontSize: 18 }}>🔍</span>
             <span>Extension version: <strong style={{ color: colors.slate[800] }}>{currentVersion}</strong></span>
           </div>
         )}

        {compareQuery.isError && (
          <div style={{ 
            background: colors.error.light, 
            border: `1px solid ${colors.error.light}`, 
            borderRadius: borderRadius.lg, 
            padding: spacing.lg,
            animation: 'fadeIn 0.3s ease-out',
          }}>
            <p style={{ color: colors.error.dark, margin: 0, fontSize: 14, fontWeight: 600 }}>
              ⚠️ Error checking version. Please try again.
            </p>
          </div>
        )}

        {compare && (
          <div style={styles.versionInfo}>
            <div style={{ display: 'grid', gap: spacing.md }}>
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center',
                padding: spacing.md,
                background: '#fff',
                borderRadius: borderRadius.md,
                boxShadow: shadows.sm,
              }}>
                <span style={{ color: colors.slate[500], fontSize: 14, fontWeight: 500 }}>Your Version</span>
                <span style={{ 
                  fontWeight: 700, 
                  color: colors.slate[800], 
                  fontSize: 18,
                  fontFamily: 'monospace',
                  background: gradients.primary,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                }}>{compare.current_version}</span>
              </div>
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center',
                padding: spacing.md,
                background: '#fff',
                borderRadius: borderRadius.md,
                boxShadow: shadows.sm,
              }}>
                <span style={{ color: colors.slate[500], fontSize: 14, fontWeight: 500 }}>Latest Version</span>
                <span style={{ 
                  fontWeight: 700, 
                  color: colors.slate[800], 
                  fontSize: 18,
                  fontFamily: 'monospace',
                  background: gradients.primary,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                }}>{compare.latest_version}</span>
              </div>
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center',
                paddingTop: spacing.lg,
                borderTop: `1px solid ${colors.slate[200]}`,
              }}>
                <span style={{ color: colors.slate[500], fontSize: 14, fontWeight: 500 }}>Status</span>
                <span style={styles.statusBadge(compare.is_up_to_date)}>
                  <span style={{ fontSize: 16 }}>{compare.is_up_to_date ? '✅' : '⚠️'}</span>
                  <span>{compare.is_up_to_date ? 'Up to date' : 'Update available'}</span>
                </span>
              </div>
            </div>

            {!compare.is_up_to_date && compare.changes_count > 0 && (
              <div style={{ 
                marginTop: spacing.lg, 
                paddingTop: spacing.lg, 
                borderTop: `1px solid ${colors.slate[200]}` 
              }}>
                <h4 style={{ 
                  margin: `0 0 ${spacing.md}`, 
                  fontSize: 14, 
                  color: colors.slate[700],
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: spacing.sm,
                }}>
                  <span>🎯</span>
                  Available Updates ({compare.changes_count})
                </h4>
                <ul style={{ margin: 0, paddingLeft: spacing.xl }}>
                  {compare.changes.map((change, index) => (
                    <li 
                      key={index} 
                      style={{ 
                        color: colors.slate[600], 
                        marginBottom: spacing.sm, 
                        fontSize: 14,
                        animation: 'fadeInLeft 0.4s ease-out',
                        animationDelay: `${index * 0.1}s`,
                        animationFillMode: 'both',
                      }}
                    >
                      {change}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>

      <style>{`
        ${animations.slideUp}
        ${animations.fadeIn}
        ${animations.fadeInLeft}
        ${animations.spin}
        ${animations.scaleIn}
        
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-10px); }
          75% { transform: translateX(10px); }
        }
      `}</style>
    </div>
  )
}
