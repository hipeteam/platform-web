import { useQuery } from '@tanstack/react-query'
import { useState, useEffect, Fragment } from 'react'
import { getVersions, compareVersion } from '../services/api'
import type { VersionItem, VersionCompareResult } from '../types/version'
import { colors, gradients, shadows, borderRadius, spacing, transitions, animations } from '../styles/theme'

function getVersionTimestamp(version: VersionItem): number {
  const releaseTime = version.release_date ? new Date(version.release_date).getTime() : 0
  return Number.isNaN(releaseTime) ? 0 : releaseTime
}

function parseChangelogItem(item: string) {
  const trimmedLine = item.trim()
  const indentLevel = (item.match(/^(\s*)/) || ['', ''])[1].length / 2
  const markerMatch = trimmedLine.match(/^([\p{Emoji_Presentation}\p{Extended_Pictographic}]|[A-Z][A-Z0-9 ]+):\s*/u)
  const marker = markerMatch?.[1] ?? ''
  const isSectionHeader = Boolean(markerMatch)
  const isSubItem = indentLevel > 0 || /^[-*▸]/.test(trimmedLine)
  const displayText = trimmedLine
    .replace(/^[-*▸]\s*/, '')
    .replace(/^([\p{Emoji_Presentation}\p{Extended_Pictographic}]|[A-Z][A-Z0-9 ]+):\s*/u, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .trim()

  return {
    displayText,
    indentLevel,
    isSectionHeader,
    isSubItem,
    marker,
  }
}

function getUserVersionBadgeStyle(isUpToDate: boolean): React.CSSProperties {
  return {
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
  }
}

export function Backlog2RedminePage() {
  const [currentVersion, setCurrentVersion] = useState('')
  const [expandedVersions, setExpandedVersions] = useState<number[]>([])

  const { data: versions = [], isLoading, isError } = useQuery<VersionItem[]>(({
    queryKey: ['versions'],
    queryFn: getVersions,
  }))

  // Auto-detect current version from localStorage (sent by extension)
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

  // Compare current version with latest
  const compareQuery = useQuery<VersionCompareResult>({
    queryKey: ['compare-version', currentVersion],
    queryFn: () => compareVersion(currentVersion),
    enabled: currentVersion.trim().length > 0,
  })

  const sortedVersions = [...versions].sort((a, b) => {
    const timeA = getVersionTimestamp(a)
    const timeB = getVersionTimestamp(b)
    if (timeA !== timeB) {
      return timeB - timeA
    }
    return b.id - a.id // Fallback sort for stability
  })

  const latestVersion = sortedVersions.find(v => v.is_latest) || sortedVersions[0]
  const historyVersions = sortedVersions.filter(v => v.id !== latestVersion?.id)
  const totalHistoryVersionsCount = historyVersions.length

  const toggleVersionExpand = (versionId: number) => {
    setExpandedVersions(prev => 
      prev.includes(versionId) 
        ? prev.filter(id => id !== versionId)
        : [...prev, versionId]
    )
  }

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
      border: `1px solid ${colors.slate[100]}`,
      transition: `transform ${transitions.normal}, box-shadow ${transitions.normal}`,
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
    downloadButton: {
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
    statusBadge: (isLatest: boolean) => ({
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
    }) as React.CSSProperties,
    userVersionBadge: getUserVersionBadgeStyle,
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
    expandButton: {
      background: 'none',
      border: 'none',
      cursor: 'pointer',
      padding: spacing.xs,
      color: colors.slate[500],
      transition: `all ${transitions.fast}`,
      fontSize: '12px',
    } as React.CSSProperties,
    versionInfo: {
      background: `linear-gradient(135deg, ${colors.slate[50]} 0%, ${colors.slate[100]} 100%)`,
      borderRadius: borderRadius.lg,
      padding: spacing.xl,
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
    <div style={styles.container}>
      {/* Latest Version Card with Download */}
      {latestVersion && (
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
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xl, flexWrap: 'wrap', gap: spacing.md }}>
            <div style={{ flex: '1 1 320px', minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md }}>
                <span style={{ 
                  width: 48, 
                  height: 48, 
                  borderRadius: borderRadius.xl,
                  background: gradients.primary,
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 24,
                  fontWeight: 700,
                  boxShadow: shadows.glow,
                }}>B2R</span>
                <div>
                  <h1 style={{ 
                    margin: 0, 
                    fontSize: 32, 
                    color: colors.slate[800],
                    fontWeight: 800,
                    letterSpacing: '-0.5px',
                  }}>Backlog2Redmine</h1>
                  <p style={{ 
                    margin: 0, 
                    color: colors.slate[500], 
                    fontSize: 14,
                  }}>Ecosystem Management</p>
                </div>
              </div>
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
              }}>{latestVersion.version_number}</h2>
              <p style={{ margin: 0, color: colors.slate[500], fontSize: 16, lineHeight: 1.6 }}>
                {latestVersion.description || 'No description available'}
              </p>
            </div>
            {latestVersion.download_url && (
              <a
                href={latestVersion.download_url}
                target="_blank"
                rel="noopener noreferrer"
                style={{ ...styles.downloadButton, alignSelf: 'center', flexShrink: 0 }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-4px) scale(1.02)'
                  e.currentTarget.style.boxShadow = '0 12px 32px rgba(99, 102, 241, 0.5)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0) scale(1)'
                  e.currentTarget.style.boxShadow = '0 8px 24px rgba(99, 102, 241, 0.4)'
                }}
              >
                <span style={{ fontSize: 18, lineHeight: 1 }}>⬇</span>
                <span>Download Now</span>
              </a>
            )}
          </div>

           {latestVersion.changelog && latestVersion.changelog.length > 0 && (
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
               <ul style={{ margin: 0, paddingLeft: 0, listStyle: 'none' }}>
                 {latestVersion.changelog.map((item, index) => {
                   const { displayText, indentLevel, isSectionHeader, isSubItem, marker } = parseChangelogItem(item);

                   if (isSectionHeader) {
                     return (
                       <li key={index} style={{
                         paddingTop: index > 0 ? spacing.lg : 0,
                         marginBottom: spacing.sm,
                         animation: 'fadeInLeft 0.3s ease-out',
                         animationDelay: `${index * 0.03}s`,
                         animationFillMode: 'both',
                         paddingLeft: `${indentLevel * 24}px`,
                       }}>
                         <div style={{ display: 'flex', alignItems: 'center', gap: spacing.sm }}>
                           <span style={{ fontSize: '16px', color: colors.slate[800] }}>{marker}</span>
                           <h4 style={{
                             margin: 0,
                             fontWeight: 700,
                             color: colors.slate[800],
                             fontSize: '14px',
                           }}>{displayText}</h4>
                         </div>
                       </li>
                     );
                   }

                   return (
                     <li
                       key={index}
                       style={{
                         display: 'flex',
                         alignItems: 'flex-start',
                         gap: spacing.md,
                         paddingLeft: `${indentLevel * 24}px`,
                         animation: 'fadeInLeft 0.3s ease-out',
                         animationDelay: `${index * 0.03}s`,
                         animationFillMode: 'both',
                         marginBottom: spacing.sm,
                         lineHeight: 1.6,
                       }}
                     >
                       <span style={{ color: '#6366f1', fontWeight: 'bold', paddingTop: '1px' }}>
                         {isSubItem ? '▸' : '•'}
                       </span>
                       <span style={{
                         fontWeight: 500,
                         color: colors.slate[600],
                         fontSize: '13px',
                         flex: 1
                       }}>
                         {displayText}
                       </span>
                     </li>
                   );
                 })}
               </ul>
             </div>
           )}
        </section>
      )}

      {/* Version Checker Card */}
      {currentVersion && (
        <section style={styles.card}>
          <h2 style={{ 
            margin: `0 0 ${spacing.xl}`, 
            fontSize: 22, 
            color: colors.slate[800], 
            display: 'flex', 
            alignItems: 'center', 
            gap: spacing.sm,
            fontWeight: 700,
          }}>
            <span>🔍</span>
            Your Version Status
          </h2>
          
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
              <div style={{ width: 24, height: 24, border: '3px solid #e2e8f0', borderTopColor: '#6366f1', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
              <span style={{ fontWeight: 500 }}>Checking version...</span>
            </div>
          )}

          {compareQuery.data && (
            <div style={styles.versionInfo}>
              <div style={{ display: 'grid', gap: spacing.md }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: spacing.md, background: '#fff', borderRadius: borderRadius.md, boxShadow: shadows.sm }}>
                  <span style={{ color: colors.slate[500], fontSize: 14, fontWeight: 500 }}>Your Version</span>
                  <span style={{ fontWeight: 700, color: colors.slate[800], fontSize: 18, fontFamily: 'monospace' }}>{compareQuery.data.current_version}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: spacing.md, background: '#fff', borderRadius: borderRadius.md, boxShadow: shadows.sm }}>
                  <span style={{ color: colors.slate[500], fontSize: 14, fontWeight: 500 }}>Latest Version</span>
                  <span style={{ fontWeight: 700, color: colors.slate[800], fontSize: 18, fontFamily: 'monospace' }}>{compareQuery.data.latest_version}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: spacing.lg, borderTop: `1px solid ${colors.slate[200]}` }}>
                  <span style={{ color: colors.slate[500], fontSize: 14, fontWeight: 500 }}>Status</span>
                  <span style={styles.userVersionBadge(compareQuery.data.is_up_to_date)}>
                    <span style={{ fontSize: 16 }}>{compareQuery.data.is_up_to_date ? '✅' : '⚠️'}</span>
                    <span>{compareQuery.data.is_up_to_date ? 'Up to date' : 'Update available'}</span>
                  </span>
                </div>
              </div>

              {!compareQuery.data.is_up_to_date && compareQuery.data.changes_count > 0 && (
                <div style={{ marginTop: spacing.lg, paddingTop: spacing.lg, borderTop: `1px solid ${colors.slate[200]}` }}>
                  <h4 style={{ margin: `0 0 ${spacing.md}`, fontSize: 14, color: colors.slate[700], fontWeight: 700 }}>
                    🎯 Available Updates ({compareQuery.data.changes_count})
                  </h4>
                  <ul style={{ margin: 0, paddingLeft: spacing.xl }}>
                    {compareQuery.data.changes.map((change, index) => (
                      <li key={index} style={{ color: colors.slate[600], marginBottom: spacing.sm, fontSize: 14 }}>
                        {change}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Version History Table */}
      <section style={styles.card}>
        <div style={styles.header}>
          <div>
            <h2 style={{ margin: `0 0 ${spacing.sm}`, fontSize: 28, color: colors.slate[800], fontWeight: 800 }}>
              📋 Version History
            </h2>
            <p style={{ margin: 0, color: colors.slate[500], fontSize: 14 }}>
              Track and manage all released versions
            </p>
          </div>
          <div style={styles.countBadge}>
              <span style={{ width: 24, height: 24, borderRadius: '50%', background: gradients.primary, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700 }}>
                {totalHistoryVersionsCount}
              </span>

            <span>total versions</span>
          </div>
        </div>

        {historyVersions.length > 0 ? (
          <div style={{ overflowX: 'auto', borderRadius: borderRadius.lg, border: `1px solid ${colors.slate[200]}` }}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Version</th>
                  <th style={styles.th}>Description</th>
                  <th style={styles.th}>Release Date</th>
                  <th style={styles.th}>Status</th>
                  <th style={styles.th}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {historyVersions.map((item, index) => {
                  const isExpanded = expandedVersions.includes(item.id)
                  const hasChangelog = item.changelog && item.changelog.length > 0
                  
                  return (
                    <Fragment key={item.id}>
                      <tr
                        style={{
                          background: index % 2 === 0 ? '#fff' : colors.slate[50],
                          transition: `all ${transitions.normal}`,
                          animation: 'fadeInUp 0.4s ease-out',
                          animationDelay: `${index * 0.05}s`,
                          animationFillMode: 'both',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = colors.slate[100]
                          e.currentTarget.style.transform = 'scale(1.01)'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = index % 2 === 0 ? '#fff' : colors.slate[50]
                          e.currentTarget.style.transform = 'scale(1)'
                        }}
                      >
                        <td style={{ ...styles.td, fontWeight: 700, color: colors.slate[800], fontSize: '15px' }}>
                          <span style={styles.versionBadge}>{item.version_number}</span>
                        </td>
                        <td style={{ ...styles.td, maxWidth: 400, color: colors.slate[600], lineHeight: 1.5 }}>
                          <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {item.description || <span style={{ color: colors.slate[400], fontStyle: 'italic' }}>No description</span>}
                          </span>
                        </td>
                        <td style={{ ...styles.td, fontSize: '13px', fontWeight: 500 }}>
                          {item.release_date ? new Date(item.release_date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}
                        </td>
                        <td style={styles.td}>
                          <span style={styles.statusBadge(item.is_latest)}>
                            <span style={{ fontSize: 14 }}>{item.is_latest ? '⭐' : '○'}</span>
                            <span>{item.is_latest ? 'Latest' : 'Stable'}</span>
                          </span>
                        </td>
                        <td style={styles.td}>
                          <div style={{ display: 'flex', gap: spacing.sm, alignItems: 'center' }}>
                            {item.download_url && (
                              <a
                                href={item.download_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ 
                                  padding: `${spacing.xs} ${spacing.sm}`, 
                                  background: gradients.primary, 
                                  color: '#fff', 
                                  borderRadius: borderRadius.md, 
                                  textDecoration: 'none',
                                  fontSize: '13px',
                                  fontWeight: 600,
                                }}
                                >
                                  ⬇ Download
                                </a>

                            )}
                            {hasChangelog && (
                              <button
                                onClick={() => toggleVersionExpand(item.id)}
                                style={styles.expandButton}
                                onMouseEnter={(e) => e.currentTarget.style.color = '#6366f1'}
                                onMouseLeave={(e) => e.currentTarget.style.color = colors.slate[500]}
                              >
                                {isExpanded ? '▲ Hide' : '▼ Changelog'} ({item.changelog?.length})
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                      {isExpanded && hasChangelog && (
                        <tr key={`${item.id}-changelog`}>
                          <td colSpan={5} style={{ padding: `${spacing.lg} ${spacing['2xl']}`, background: colors.slate[50] }}>
                            <ul style={{ margin: 0, paddingLeft: 0, listStyle: 'none' }}>
                              {item.changelog!.map((change, idx) => {
                                  const { displayText, indentLevel, isSectionHeader, isSubItem, marker } = parseChangelogItem(change);
                                  if (isSectionHeader) {
                                      return (
                                          <li key={idx} style={{
                                            paddingTop: idx > 0 ? spacing.md : 0,
                                            marginBottom: spacing.sm,
                                            paddingLeft: `${indentLevel * 24}px`,
                                          }}>
                                              <div style={{ display: 'flex', alignItems: 'center', gap: spacing.sm }}>
                                                  <span style={{ fontSize: '16px', color: colors.slate[800] }}>{marker}</span>
                                                  <h4 style={{
                                                      margin: 0,
                                                      fontWeight: 700,
                                                      color: colors.slate[800],
                                                      fontSize: '14px',
                                                  }}>{displayText}</h4>
                                              </div>
                                          </li>
                                      );
                                  }
                                  return (
                                      <li key={idx} style={{
                                        display: 'flex',
                                        alignItems: 'flex-start',
                                        gap: spacing.md,
                                        paddingLeft: `${indentLevel * 24}px`,
                                        marginBottom: spacing.sm,
                                        lineHeight: 1.6,
                                      }}>
                                          <span style={{ color: '#6366f1', fontWeight: 'bold', paddingTop: '1px' }}>
                                            {isSubItem ? '▸' : '•'}
                                          </span>
                                          <span style={{
                                              fontWeight: 500,
                                              color: colors.slate[600],
                                              fontSize: '13px',
                                              flex: 1
                                          }}>
                                            {displayText}
                                          </span>
                                      </li>
                                  );
                              })}
                            </ul>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: `${spacing['3xl']} ${spacing.xl}`, animation: 'fadeIn 0.5s ease-out' }}>
            <div style={{ fontSize: 64, marginBottom: spacing.xl }}>📦</div>
            <h3 style={{ margin: `0 0 ${spacing.md}`, color: colors.slate[800], fontSize: 20, fontWeight: 700 }}>
              No versions yet
            </h3>
            <p style={{ margin: 0, color: colors.slate[500], fontSize: 14 }}>
              Start by creating your first version
            </p>
          </div>
        )}
      </section>

      <style>{`
        ${animations.slideUp}
        ${animations.fadeIn}
        ${animations.fadeInUp}
        ${animations.spin}
        ${animations.scaleIn}
        ${animations.fadeInLeft}
        
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-10px); }
          75% { transform: translateX(10px); }
        }
      `}</style>
    </div>
  )
}
