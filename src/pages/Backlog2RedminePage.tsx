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
  CircularProgress,
  Alert,
  Fade,
  LinearProgress,
  Collapse,
  Skeleton,
  IconButton,
  Divider,
  TextField,
  InputAdornment,
} from '@mui/material';
import {
  Download as DownloadIcon,
  Update as UpdateIcon,
  CheckCircle as CheckCircleIcon,
  Warning as WarningIcon,
  History as HistoryIcon,
  RocketLaunch as RocketLaunchIcon,
  Description as DescriptionIcon,
  Add as AddIcon,
  Sync as ChangedIcon,
  Construction as RefactorIcon,
  BugReport as FixedIcon,
  ExpandMore as ExpandMoreIcon,
  Search as SearchIcon,
} from '@mui/icons-material';
import { getVersions, compareVersion } from '../services/api';
import type { VersionItem, VersionCompareResult } from '../types/version';

function getVersionTimestamp(version: VersionItem): number {
  const releaseTime = version.release_date ? new Date(version.release_date).getTime() : 0;
  return Number.isNaN(releaseTime) ? 0 : releaseTime;
}

function formatReleaseDate(value?: string | null): string {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function getCategoryMeta(type: string) {
  const key = type.toLowerCase();
  if (key.includes('add')) return { icon: <AddIcon fontSize="small" />, color: '#10b981', bg: 'rgba(16,185,129,0.08)', label: 'Added' };
  if (key.includes('change') || key.includes('update')) return { icon: <ChangedIcon fontSize="small" />, color: '#3b82f6', bg: 'rgba(59,130,246,0.08)', label: 'Changed' };
  if (key.includes('refactor')) return { icon: <RefactorIcon fontSize="small" />, color: '#8b5cf6', bg: 'rgba(139,92,246,0.08)', label: 'Refactored' };
  if (key.includes('fix')) return { icon: <FixedIcon fontSize="small" />, color: '#f59e0b', bg: 'rgba(245,158,11,0.08)', label: 'Fixed' };
  return { icon: <DescriptionIcon fontSize="small" />, color: '#64748b', bg: 'rgba(100,116,139,0.08)', label: type };
}

export function Backlog2RedminePage() {
  const [currentVersion, setCurrentVersion] = useState('');
  const [expandedVersions, setExpandedVersions] = useState<number[]>([]);
  const [search, setSearch] = useState('');

  const { data: versions = [], isLoading, isError } = useQuery<VersionItem[]>({ queryKey: ['versions'], queryFn: getVersions });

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
      const timeout = setTimeout(() => window.removeEventListener('message', handleMessage), 3000);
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

  const filteredHistory = historyVersions.filter((v) => {
    const target = `${v.version_number} ${v.description || ''}`.toLowerCase();
    return target.includes(search.toLowerCase());
  });

  const toggleVersionExpand = (versionId: number) => {
    setExpandedVersions((prev) => (prev.includes(versionId) ? prev.filter((id) => id !== versionId) : [...prev, versionId]));
  };

  if (isLoading) {
    return (
      <Box sx={{ display: 'grid', gap: 3 }}>
        <Card sx={{ borderRadius: 4 }}><CardContent><Skeleton variant="rounded" height={220} /></CardContent></Card>
        <Card sx={{ borderRadius: 4 }}><CardContent><Skeleton variant="rounded" height={180} /></CardContent></Card>
        <Card sx={{ borderRadius: 4 }}><CardContent><Skeleton variant="rounded" height={320} /></CardContent></Card>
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
    <Box sx={{ display: 'grid', gap: 3.5 }}>
      {latestVersion && (
        <Fade in timeout={450}>
          <Card
            sx={{
              borderRadius: 5,
              border: '1px solid rgba(255,255,255,0.8)',
              background: 'linear-gradient(160deg, rgba(99,102,241,0.08) 0%, rgba(139,92,246,0.05) 35%, rgba(255,255,255,0.85) 100%)',
              backdropFilter: 'blur(16px)',
              boxShadow: '0 8px 28px rgba(99,102,241,0.08)',
            }}
          >
            <CardContent sx={{ p: 3.5 }}>
              <Grid container spacing={3}>
                <Grid size={{ xs: 12, md: 8 }}>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.8 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexWrap: 'wrap' }}>
                      <Chip icon={<RocketLaunchIcon sx={{ fontSize: '16px !important' }} />} label="Latest Release" sx={{ fontWeight: 700, bgcolor: 'rgba(99,102,241,0.12)', color: '#4f46e5' }} />
                      <Chip label={`v${latestVersion.version_number}`} sx={{ fontWeight: 700, fontFamily: 'monospace', bgcolor: 'white' }} />
                    </Box>
                    <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: '-0.6px', color: '#0f172a' }}>Backlog2Redmine (B2R)</Typography>
                    <Typography variant="body1" sx={{ color: '#475569', lineHeight: 1.7, maxWidth: 720 }}>{latestVersion.description || 'No description available'}</Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', pt: 1 }}>
                      <Chip size="small" label={`Released ${formatReleaseDate(latestVersion.release_date)}`} sx={{ bgcolor: 'rgba(255,255,255,0.8)' }} />
                      <Chip size="small" label="Status: Stable" color="success" variant="outlined" />
                    </Box>
                  </Box>
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <Box sx={{ height: '100%', display: 'flex', justifyContent: 'center', flexDirection: 'column', gap: 1.25 }}>
                    {latestVersion.download_url && (
                      <Button
                        variant="contained"
                        size="large"
                        startIcon={<DownloadIcon />}
                        href={latestVersion.download_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        sx={{
                          px: 3,
                          py: 1.2,
                          borderRadius: '12px',
                          fontWeight: 700,
                          background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                          boxShadow: '0 8px 20px rgba(99,102,241,0.28)',
                          transition: 'all 220ms cubic-bezier(0.22,1,0.36,1)',
                          '&:hover': {
                            background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)',
                            transform: 'translateY(-2px)',
                            boxShadow: '0 10px 24px rgba(99,102,241,0.34)',
                          },
                        }}
                      >
                        Download Latest
                      </Button>
                    )}
                    <Typography variant="caption" sx={{ color: '#64748b' }}>Optimized for developer workflow automation</Typography>
                  </Box>
                </Grid>
              </Grid>

              {latestVersion.changelog_grouped && Object.keys(latestVersion.changelog_grouped).length > 0 && (
                <Box sx={{ mt: 3, pt: 2.5 }}>
                  <Typography variant="subtitle1" sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 700, mb: 2 }}>
                    <DescriptionIcon fontSize="small" color="primary" />
                    What’s New
                  </Typography>
                  <Grid container spacing={1.5}>
                    {Object.entries(latestVersion.changelog_grouped).map(([type, group]) => {
                      const meta = getCategoryMeta(type);
                      return (
                        <Grid key={type} size={{ xs: 12, md: 6 }}>
                          <Box sx={{ p: 1.75, borderRadius: 3, border: '1px solid rgba(148,163,184,0.2)', bgcolor: 'rgba(255,255,255,0.72)' }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.1 }}>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <Box sx={{ width: 24, height: 24, borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: meta.color, bgcolor: meta.bg }}>{meta.icon}</Box>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#334155' }}>{meta.label}</Typography>
                              </Box>
                              <Chip label={(group as any).items.length} size="small" sx={{ height: 22 }} />
                            </Box>
                            <Box sx={{ display: 'grid', gap: 0.6 }}>
                              {(group as any).items.slice(0, 4).map((item: any, idx: number) => {
                                const text = typeof item === 'object' && item !== null ? item.text : item;
                                return <Typography key={idx} variant="caption" sx={{ color: '#475569', lineHeight: 1.55 }}>• {text}</Typography>;
                              })}
                            </Box>
                          </Box>
                        </Grid>
                      );
                    })}
                  </Grid>
                </Box>
              )}
            </CardContent>
          </Card>
        </Fade>
      )}

      {currentVersion && (
        <Card sx={{ borderRadius: 4, border: '1px solid rgba(148,163,184,0.16)' }}>
          <CardContent sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 700, mb: 2.5 }}>
              <UpdateIcon color="primary" />
              Your Version Status
            </Typography>
            {compareQuery.isLoading && <LinearProgress sx={{ mb: 2, borderRadius: 2 }} />}
            {compareQuery.data && (
              <Box sx={{ p: 2.5, borderRadius: 3, bgcolor: 'rgba(248,250,252,0.85)', border: '1px solid rgba(148,163,184,0.2)' }}>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, md: 4 }}><Chip label={`Current: ${compareQuery.data.current_version}`} sx={{ width: '100%', justifyContent: 'flex-start', px: 1, height: 36 }} /></Grid>
                  <Grid size={{ xs: 12, md: 4 }}><Chip label={`Latest: ${compareQuery.data.latest_version}`} sx={{ width: '100%', justifyContent: 'flex-start', px: 1, height: 36 }} /></Grid>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <Chip
                      icon={compareQuery.data.is_up_to_date ? <CheckCircleIcon /> : <WarningIcon />}
                      label={compareQuery.data.is_up_to_date ? 'Up to date' : 'Update available'}
                      color={compareQuery.data.is_up_to_date ? 'success' : 'warning'}
                      sx={{ width: '100%', height: 36, fontWeight: 700 }}
                    />
                  </Grid>
                </Grid>
              </Box>
            )}
          </CardContent>
        </Card>
      )}

      <Card sx={{ borderRadius: 4, border: '1px solid rgba(148,163,184,0.16)' }}>
        <CardContent sx={{ p: 0 }}>
          <Box sx={{ position: 'sticky', top: 86, zIndex: 3, px: 3, py: 2.2, borderBottom: '1px solid rgba(148,163,184,0.16)', bgcolor: 'rgba(255,255,255,0.88)', backdropFilter: 'blur(10px)' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <HistoryIcon color="primary" /> Version History
                </Typography>
                <Typography variant="body2" sx={{ color: '#64748b' }}>{filteredHistory.length} historical releases</Typography>
              </Box>
              <TextField
                size="small"
                placeholder="Filter versions..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                sx={{ minWidth: 220 }}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon sx={{ fontSize: 18, color: '#94a3b8' }} />
                      </InputAdornment>
                    ),
                  },
                }}
              />
            </Box>
          </Box>

          <Box sx={{ p: 2.25, display: 'grid', gap: 1.5 }}>
            {filteredHistory.length === 0 && (
              <Box sx={{ textAlign: 'center', py: 6 }}>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>No matching versions</Typography>
                <Typography variant="body2" sx={{ color: '#64748b' }}>Try another search keyword</Typography>
              </Box>
            )}

            {filteredHistory.map((item) => {
              const isExpanded = expandedVersions.includes(item.id);
              const hasChangelog = item.changelog_grouped && Object.keys(item.changelog_grouped).length > 0;
              return (
                <Box key={item.id} sx={{ border: '1px solid rgba(148,163,184,0.2)', borderRadius: 3, overflow: 'hidden', bgcolor: 'rgba(255,255,255,0.82)', transition: 'all 220ms cubic-bezier(0.22,1,0.36,1)', '&:hover': { boxShadow: '0 8px 22px rgba(15,23,42,0.06)', transform: 'translateY(-1px)' } }}>
                  <Box sx={{ px: 2, py: 1.6, display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: '#6366f1', boxShadow: '0 0 0 4px rgba(99,102,241,0.12)' }} />
                    <Chip label={`v${item.version_number}`} sx={{ fontFamily: 'monospace', fontWeight: 700, bgcolor: '#eef2ff', color: '#4338ca' }} />
                    <Typography sx={{ flex: 1, fontWeight: 600, color: '#334155' }}>{item.description || 'No description'}</Typography>
                    <Typography variant="caption" sx={{ color: '#64748b', minWidth: 100 }}>{formatReleaseDate(item.release_date)}</Typography>
                    {item.download_url && (
                      <Button size="small" variant="outlined" href={item.download_url} target="_blank" rel="noopener noreferrer" startIcon={<DownloadIcon />} onClick={(e) => e.stopPropagation()} sx={{ borderRadius: 2 }}>
                        Download
                      </Button>
                    )}
                    <IconButton size="small" onClick={() => hasChangelog && toggleVersionExpand(item.id)} disabled={!hasChangelog} sx={{ transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 200ms ease' }}>
                      <ExpandMoreIcon fontSize="small" />
                    </IconButton>
                  </Box>
                  <Collapse in={isExpanded} timeout={180} unmountOnExit>
                    <Divider />
                    <Box sx={{ p: 2, bgcolor: 'rgba(248,250,252,0.8)' }}>
                      {item.changelog_grouped && Object.entries(item.changelog_grouped).map(([type, group]) => {
                        const meta = getCategoryMeta(type);
                        return (
                          <Box key={type} sx={{ mb: 1.5 }}>
                            <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, mb: 0.75, px: 1, py: 0.5, borderRadius: 2, bgcolor: meta.bg, color: meta.color }}>
                              {meta.icon}
                              <Typography variant="caption" sx={{ fontWeight: 700 }}>{meta.label}</Typography>
                            </Box>
                            <Box sx={{ display: 'grid', gap: 0.45, pl: 0.5 }}>
                              {(group as any).items.map((change: any, i: number) => {
                                const text = typeof change === 'object' && change !== null ? change.text : change;
                                return <Typography key={i} variant="caption" sx={{ color: '#475569', lineHeight: 1.55 }}>• {text}</Typography>;
                              })}
                            </Box>
                          </Box>
                        );
                      })}
                    </Box>
                  </Collapse>
                </Box>
              );
            })}
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}
