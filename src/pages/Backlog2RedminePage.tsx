import { useQuery } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  Button,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  CircularProgress,
  Alert,
  Fade,
  LinearProgress,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import {
  Download as DownloadIcon,
  Update as UpdateIcon,
  CheckCircle as CheckCircleIcon,
  Warning as WarningIcon,
  History as HistoryIcon,
  RocketLaunch as RocketLaunchIcon,
  Description as DescriptionIcon,
} from '@mui/icons-material';
import { getVersions, compareVersion } from '../services/api';
import type { VersionItem, VersionCompareResult } from '../types/version';

function getVersionTimestamp(version: VersionItem): number {
  const releaseTime = version.release_date ? new Date(version.release_date).getTime() : 0;
  return Number.isNaN(releaseTime) ? 0 : releaseTime;
}

function parseChangelogItem(item: unknown) {
  if (typeof item !== 'string') {
    return { displayText: '', indentLevel: 0, isSectionHeader: false, isSubItem: false, marker: '' };
  }
  const trimmedLine = item.trim();
  const indentLevel = (item.match(/^(\s*)/) || ['', ''])[1].length / 2;
  const markerMatch = trimmedLine.match(/^([\p{Emoji_Presentation}\p{Extended_Pictographic}]|[A-Z][A-Z0-9 ]+):\s*/u);
  const marker = markerMatch?.[1] ?? '';
  const isSectionHeader = Boolean(markerMatch);
  const isSubItem = indentLevel > 0 || /^[-*▸]/.test(trimmedLine);
  const displayText = trimmedLine
    .replace(/^[-*▸]\s*/, '')
    .replace(/^([\p{Emoji_Presentation}\p{Extended_Pictographic}]|[A-Z][A-Z0-9 ]+):\s*/u, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .trim();

  return {
    displayText,
    indentLevel,
    isSectionHeader,
    isSubItem,
    marker,
  };
}

export function Backlog2RedminePage() {
  const [currentVersion, setCurrentVersion] = useState('');
  const [expandedVersions, setExpandedVersions] = useState<number[]>([]);

  const { data: versions = [], isLoading, isError } = useQuery<VersionItem[]>({
    queryKey: ['versions'],
    queryFn: getVersions,
  });

  useEffect(() => {
    const checkStoredVersion = () => {
      const stored = localStorage.getItem('extensionVersion');
      if (stored) {
        setCurrentVersion(stored);
        return true;
      }
      return false;
    };

    if (!checkStoredVersion()) {
      const handleMessage = (event: MessageEvent) => {
        if (event.data?.type === 'EXTENSION_VERSION' && event.data?.version) {
          setCurrentVersion(event.data.version);
          localStorage.setItem('extensionVersion', event.data.version);
          window.removeEventListener('message', handleMessage);
        }
      };

      window.addEventListener('message', handleMessage);
      const timeout = setTimeout(() => {
        window.removeEventListener('message', handleMessage);
      }, 3000);

      return () => {
        window.removeEventListener('message', handleMessage);
        clearTimeout(timeout);
      };
    }
  }, []);

  const compareQuery = useQuery<VersionCompareResult>({
    queryKey: ['compare-version', currentVersion],
    queryFn: () => compareVersion(currentVersion),
    enabled: String(currentVersion).trim().length > 0,
  });

  const sortedVersions = [...versions].sort((a, b) => getVersionTimestamp(b) - getVersionTimestamp(a));
  const latestVersion = sortedVersions.find((v) => v.is_latest) || sortedVersions[0];
  const historyVersions = sortedVersions.filter((v) => v.id !== latestVersion?.id);
  const historyCount = historyVersions.length;

  const toggleVersionExpand = (versionId: number) => {
    setExpandedVersions((prev) =>
      prev.includes(versionId) ? prev.filter((id) => id !== versionId) : [...prev, versionId]
    );
  };

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        <Box sx={{ textAlign: 'center' }}>
          <CircularProgress size={56} thickness={4} sx={{ mb: 3 }} />
          <Typography color="text.secondary" variant="body1" fontWeight={500}>
            Loading versions...
          </Typography>
        </Box>
      </Box>
    );
  }

  if (isError) {
    return (
      <Alert severity="error" sx={{ mt: 2 }}>
        <Typography variant="h6">Failed to load versions</Typography>
        <Typography variant="body2">Please try again later</Typography>
      </Alert>
    );
  }

  return (
    <Box sx={{ display: 'grid', gap: 4 }}>
      {latestVersion && (
        <Fade in={true} timeout={500}>
          <Card>
            <CardContent>
              <Box sx={{ width: '100%' }}>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                    <Box
                      sx={{
                        width: 48,
                        height: 48,
                        borderRadius: 2,
                        background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #a855f7 100%)',
                        color: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 20,
                        fontWeight: 700,
                        boxShadow: '0 8px 24px rgba(99, 102, 241, 0.4)',
                      }}
                    >
                      B2R
                    </Box>
                    <Box>
                      <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: '-0.5px' }}>
                        Backlog2Redmine
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Ecosystem Management
                      </Typography>
                    </Box>
                  </Box>
                  <Chip
                    icon={<RocketLaunchIcon sx={{ fontSize: '16px !important' }} />}
                    label="Latest Version"
                    color="primary"
                    sx={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', mb: 2 }}
                  />
                  <Typography
                    variant="h2"
                    sx={{
                      fontWeight: 800,
                      letterSpacing: '-1px',
                      background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #a855f7 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text',
                      mb: 1,
                    }}
                  >
                    {latestVersion.version_number}
                  </Typography>
                  <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.6, mb: 3 }}>
                    {latestVersion.description || 'No description available'}
                  </Typography>
                  {latestVersion.download_url && (
                    <Button
                      variant="contained"
                      size="large"
                      startIcon={<DownloadIcon />}
                      href={latestVersion.download_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      sx={{
                        px: 4,
                        py: 1.5,
                        fontSize: '1rem',
                        background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #a855f7 100%)',
                        '&:hover': {
                          background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 50%, #9333ea 100%)',
                        },
                      }}
                    >
                      Download Now
                    </Button>
                  )}
                </Box>

                {latestVersion.changelog_grouped && Object.keys(latestVersion.changelog_grouped).length > 0 && (
                <Box sx={{ mt: 4, pt: 4, borderTop: 1, borderColor: 'divider' }}>
                  <Typography
                    variant="subtitle1"
                    sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 700, mb: 2 }}
                  >
                    <DescriptionIcon fontSize="small" color="primary" />
                    What's New
                  </Typography>
                  <Box>
                    {(() => {
                      const entries = Object.entries(latestVersion.changelog_grouped);
                      const singleGroup = entries.length === 1;
                      return entries.map(([type, group]) => (
                        <Box key={type} sx={{ mb: 2 }}>
                          {!singleGroup && type !== 'General' && (
                             <Typography component="div" variant="body2" color="primary" sx={{ fontWeight: 700, mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                              <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'primary.main' }} />
                              {type}
                            </Typography>
                          )}
                          {(group as any).items.map((item: any, index: number) => {
                            const text = typeof item === 'object' && item !== null ? item.text : item;
                            const level = typeof item === 'object' && item !== null ? (item.level || 0) : 0;
                            return (
                              <Box
                                key={index}
                                sx={{
                                  display: 'flex',
                                  alignItems: 'flex-start',
                                  gap: 1.5,
                                  mb: 0.7,
                                  pl: (!singleGroup && type !== 'General' ? 2.5 : 0) + (level * 2),
                                }}
                              >
                                <Typography variant="body2" sx={{ color: 'text.secondary', opacity: 0.6, minWidth: 16 }}>
                                  {level > 0 ? '◦' : '•'}
                                </Typography>
                                <Typography
                                  component="span"
                                  variant="body2"
                                  sx={{
                                    fontWeight: level > 0 ? 500 : 600,
                                    color: 'grey.800',
                                    lineHeight: 1.6,
                                  }}
                                >
                                  {text}
                                </Typography>
                              </Box>
                            );
                          })}
                        </Box>
                      ));
                    })()}
                  </Box>
                </Box>
              )}
            </Box>
            </CardContent>
          </Card>
        </Fade>
      )}

      {currentVersion && (
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 700, mb: 3 }}>
              <UpdateIcon color="primary" />
              Your Version Status
            </Typography>

            {compareQuery.isLoading && <LinearProgress sx={{ mb: 2, borderRadius: 1 }} />}

            {compareQuery.data && (
              <Box sx={{ p: 3, bgcolor: 'grey.50', borderRadius: 2, border: 1, borderColor: 'divider' }}>
                <Grid container spacing={3}>
                  <Grid item xs={12} sm={4}>
                    <Box sx={{ p: 2, bgcolor: 'background.paper', borderRadius: 1, boxShadow: 1, textAlign: 'center' }}>
                      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, textTransform: 'uppercase' }}>
                        Your Version
                      </Typography>
                      <Typography variant="h5" sx={{ fontWeight: 700, fontFamily: 'monospace', mt: 0.5 }}>
                        {compareQuery.data.current_version}
                      </Typography>
                    </Box>
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <Box sx={{ p: 2, bgcolor: 'background.paper', borderRadius: 1, boxShadow: 1, textAlign: 'center' }}>
                      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, textTransform: 'uppercase' }}>
                        Latest Version
                      </Typography>
                      <Typography variant="h5" sx={{ fontWeight: 700, fontFamily: 'monospace', mt: 0.5 }}>
                        {compareQuery.data.latest_version}
                      </Typography>
                    </Box>
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <Box sx={{ p: 2, bgcolor: 'background.paper', borderRadius: 1, boxShadow: 1, textAlign: 'center', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, textTransform: 'uppercase', mb: 1 }}>
                        Status
                      </Typography>
                      <Chip
                        icon={compareQuery.data.is_up_to_date ? <CheckCircleIcon /> : <WarningIcon />}
                        label={compareQuery.data.is_up_to_date ? 'Up to date' : 'Update available'}
                        color={compareQuery.data.is_up_to_date ? 'success' : 'warning'}
                        variant="outlined"
                        sx={{ fontWeight: 700 }}
                      />
                    </Box>
                  </Grid>
                </Grid>

                {!compareQuery.data.is_up_to_date && compareQuery.data.changes_count > 0 && (
                  <Box sx={{ mt: 3, pt: 3, borderTop: 1, borderColor: 'divider' }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
                      🎯 Available Updates ({compareQuery.data.changes_count})
                    </Typography>
                    <List dense>
                      {compareQuery.data.changes.map((change, index) => (
                        <ListItem key={index} sx={{ px: 0 }}>
                          <ListItemIcon sx={{ minWidth: 28, color: 'primary.main' }}>•</ListItemIcon>
                          <ListItemText 
                            primary={change} 
                            slotProps={{ typography: { variant: 'body2', color: 'text.secondary' } }} 
                          />
                        </ListItem>
                      ))}
                    </List>
                  </Box>
                )}
              </Box>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 1 }}>
                <HistoryIcon color="primary" />
                Version History
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Track and manage all released versions
              </Typography>
            </Box>
            <Chip
              label={`${historyCount} historical versions`}
              sx={{ fontWeight: 600, bgcolor: 'grey.100', color: 'text.secondary' }}
            />
          </Box>

          {historyVersions.length > 0 ? (
            <TableContainer component={Paper} elevation={0} sx={{ border: 1, borderColor: 'divider', overflow: 'hidden' }}>
              <Table>
                <TableHead>
                  <TableRow sx={{ 
                    bgcolor: 'primary.main',
                    '&:hover': { bgcolor: 'primary.dark' },
                    transition: 'background-color 0.15s ease'
                  }}>
                    <TableCell sx={{ color: 'white', fontWeight: 700, borderBottom: 'none' }}>Version</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 700, borderBottom: 'none' }}>Changes</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 700, borderBottom: 'none' }}>Date</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {historyVersions.map((item) => {
                    const isExpanded = expandedVersions.includes(item.id);
                    const hasChangelog = item.changelog_grouped && Object.keys(item.changelog_grouped).length > 0;
                    return (
                      <TableRow 
                        key={item.id} 
                        hover 
                        onClick={() => hasChangelog && toggleVersionExpand(item.id)}
                        sx={{ 
                          cursor: hasChangelog ? 'pointer' : 'default',
                          '&:last-child td': { border: 0 }
                        }}
                      >
                        <TableCell sx={{ verticalAlign: 'top', pt: 2, width: 180 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                            <Chip
                              label={item.version_number}
                              size="small"
                              component={item.download_url ? 'a' : 'div'}
                              href={item.download_url || undefined}
                              target={item.download_url ? '_blank' : undefined}
                              rel={item.download_url ? 'noopener noreferrer' : undefined}
                              onClick={(e: React.MouseEvent) => e.stopPropagation()}
                              icon={item.download_url ? <DownloadIcon sx={{ fontSize: '14px !important' }} /> : undefined}
                              clickable={!!item.download_url}
                              sx={{
                                fontFamily: 'monospace',
                                fontWeight: 700,
                                bgcolor: item.download_url ? 'primary.main' : 'background.paper',
                                color: item.download_url ? 'white' : 'text.primary',
                                border: item.download_url ? 'none' : '1px solid',
                                borderColor: 'divider',
                                '&:hover': item.download_url ? { bgcolor: 'primary.dark' } : {},
                              }}
                            />
                            {item.is_latest && (
                              <Chip
                                label="Latest"
                                size="small"
                                color="success"
                                sx={{ fontWeight: 700, fontSize: '0.65rem', height: 20 }}
                              />
                            )}
                          </Box>
                        </TableCell>
                        <TableCell sx={{ verticalAlign: 'top', pt: 2.5 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                            <Typography variant="body2" color="text.primary" sx={{ fontWeight: 600 }}>
                              {item.description || 'No description'}
                            </Typography>
                            {hasChangelog && (
                              <Chip 
                                label={isExpanded ? 'Hide' : 'Show Changes'} 
                                size="small" 
                                variant="soft"
                                color="primary"
                                sx={{ height: 18, fontSize: '0.65rem', cursor: 'pointer' }}
                              />
                            )}
                          </Box>
{isExpanded && item.changelog_grouped && (
                              <Box 
                                sx={{ 
                                  mt: 1.5, 
                                  p: 2, 
                                  bgcolor: 'grey.50', 
                                  borderRadius: 2, 
                                  border: '1px dashed', 
                                  borderColor: 'divider',
                                  animation: 'fadeIn 0.2s ease-out'
                                }}
                              >
                                {(() => {
                                    const entries = Object.entries(item.changelog_grouped);
                                    const singleGroup = entries.length === 1;
                                    return entries.map(([type, group]) => (
                                      <Box key={type} sx={{ mb: 2 }}>
                                        {!singleGroup && type !== 'General' && (
                                          <Typography component="div" variant="caption" sx={{ fontWeight: 700, color: 'primary.main', mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                                            {type}
                                          </Typography>
                                        )}
                                        {(group as any).items.map((change: any, i: number) => {
                                          const text = typeof change === 'object' && change !== null ? change.text : change;
                                          const level = typeof change === 'object' && change !== null ? (change.level || 0) : 0;
                                          return (
                                            <Box
                                              key={i}
                                              sx={{
                                                mb: 0.6,
                                                display: 'flex',
                                                alignItems: 'flex-start',
                                                gap: 1,
                                                pl: (!singleGroup && type !== 'General' ? 2 : 0) + (level * 2),
                                              }}
                                            >
                                              <Typography variant="caption" sx={{ color: 'text.secondary', opacity: 0.7, minWidth: 16 }}>
                                                {level > 0 ? '◦' : '•'}
                                              </Typography>
                                              <Typography
                                                variant="caption"
                                                sx={{
                                                  color: 'grey.800',
                                                  fontWeight: level > 0 ? 500 : 600,
                                                  lineHeight: 1.55,
                                                  whiteSpace: 'pre-wrap',
                                                }}
                                              >
                                                {text}
                                              </Typography>
                                            </Box>
                                          );
                                        })}
                                      </Box>
                                    ));
                                  })()}
                              </Box>
                            )}
                        </TableCell>
                        <TableCell sx={{ fontSize: '0.8125rem', verticalAlign: 'top', pt: 2.5, color: 'text.secondary', fontWeight: 500 }}>
                          {item.release_date
                            ? new Date(item.release_date).toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                              })
                            : '—'}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          ) : (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <Typography variant="h1" sx={{ fontSize: 64, mb: 2 }}>
                📦
              </Typography>
              <Typography variant="h6" fontWeight={700}>
                No versions yet
              </Typography>
              <Typography color="text.secondary">Start by creating your first version</Typography>
            </Box>
          )}
        </CardContent>
      </Card>

      <style>{`
        @keyframes fadeInLeft {
          from { opacity: 0; transform: translateX(-20px); }
          to { opacity: 1; transform: translateX(0); }
        }
      `}</style>
    </Box>
  );
}
