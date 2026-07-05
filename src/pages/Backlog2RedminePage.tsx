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
  Alert,
  Fade,
  LinearProgress,
  Collapse,
  Skeleton,
  Divider,
  TextField,
  InputAdornment,
  useTheme,
} from '@mui/material';
import { useThemeMode } from '@/lib/theme-context';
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
import { compareVersion, getApiErrorMessage, getVersions } from '../services/api';
import type { ChangelogGroup, ChangelogItem, VersionItem, VersionCompareResult } from '../types/version';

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

function getChangelogText(item: ChangelogItem | string): string {
  return typeof item === 'string' ? item : item.text;
}
const CHANGELOG_CATEGORIES = ['Added', 'Fixed', 'Changed', 'Improved', 'Refactored', 'Removed', 'Docs', 'Security'];

function getHeadingCategory(text: string): string | null {
  const normalized = text.trim().replace(/:$/, '');
  return CHANGELOG_CATEGORIES.find((category) => category.toLowerCase() === normalized.toLowerCase()) || null;
}

function getDisplayChangelogGroups(version: VersionItem): Record<string, ChangelogGroup> {
  const items = version.changelog || [];
  const hasLegacyHeadings = items.some((item) => getHeadingCategory(getChangelogText(item)) !== null);

  if (!hasLegacyHeadings && version.changelog_grouped) return version.changelog_grouped;

  const groups: Record<string, ChangelogGroup> = {};
  let currentCategory = 'Changed';
  for (const item of items) {
    const text = getChangelogText(item).trim();
    const headingCategory = getHeadingCategory(text);
    if (headingCategory) {
      currentCategory = headingCategory;
      continue;
    }

    const category = !hasLegacyHeadings && typeof item !== 'string' && item.type
      ? item.type
      : currentCategory;
    if (!groups[category]) groups[category] = { items: [], count: 0 };
    groups[category].items.push(item);
    groups[category].count += 1;
  }
  return groups;
}

function getDisplayDescription(version: VersionItem): string {
  const description = version.description?.trim() || '';
  const isGeneric = /^(added|fixed|changed|improved|refactored|removed|docs|security):?$/i.test(description)
    || /^Tổng hợp các thay đổi/i.test(description);
  if (description && !isGeneric) return description;

  const firstMeaningfulChange = (version.changelog || [])
    .map(getChangelogText)
    .find((text) => text.trim() && !getHeadingCategory(text));
  return firstMeaningfulChange || 'Cải thiện tính ổn định và trải nghiệm sử dụng Backlog2Redmine.';
}

export function Backlog2RedminePage() {
  const theme = useTheme();
  const { mode } = useThemeMode();
  const [currentVersion, setCurrentVersion] = useState('');
  const [expandedVersions, setExpandedVersions] = useState<number[]>([]);
  const [search, setSearch] = useState('');

  const {
    data: versions = [],
    error: versionsError,
    isFetching: isFetchingVersions,
    isLoading,
    isError,
    refetch: refetchVersions,
  } = useQuery<VersionItem[]>({ queryKey: ['versions'], queryFn: getVersions });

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
        const version = event.data?.version;
        const isTrustedSender = event.source === window && event.origin === window.location.origin;
        const isValidVersion = typeof version === 'string'
          && version.length <= 50
          && /^\d+(?:\.\d+){1,3}(?:[-+][0-9A-Za-z.-]+)?$/.test(version);

        if (isTrustedSender && event.data?.type === 'EXTENSION_VERSION' && isValidVersion) {
          setCurrentVersion(version);
          localStorage.setItem('extensionVersion', version);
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
  const latestChangelogGroups = latestVersion ? getDisplayChangelogGroups(latestVersion) : {};

  const filteredHistory = historyVersions.filter((v) => {
    const target = `${v.version_number} ${getDisplayDescription(v)}`.toLowerCase();
    return target.includes(search.toLowerCase());
  });

  const toggleVersionExpand = (versionId: number) => {
    setExpandedVersions((prev) => (prev.includes(versionId) ? prev.filter((id) => id !== versionId) : [...prev, versionId]));
  };

  if (isLoading) {
    return (
      <Box sx={{ display: 'grid', gap: 3 }}>
        <Card sx={{ borderRadius: 2 }}><CardContent><Skeleton variant="rounded" height={220} /></CardContent></Card>
        <Card sx={{ borderRadius: 2 }}><CardContent><Skeleton variant="rounded" height={180} /></CardContent></Card>
        <Card sx={{ borderRadius: 2 }}><CardContent><Skeleton variant="rounded" height={320} /></CardContent></Card>
      </Box>
    );
  }

  if (isError) {
    return (
      <Alert
        severity="error"
        sx={{ mt: 2 }}
        action={(
          <Button
            color="inherit"
            size="small"
            disabled={isFetchingVersions}
            onClick={() => void refetchVersions()}
          >
            Retry
          </Button>
        )}
      >
        <Typography variant="h6">Failed to load versions</Typography>
        <Typography variant="body2">{getApiErrorMessage(versionsError, 'Please try again later.')}</Typography>
      </Alert>
    );
  }

  return (
    <Box sx={{ display: 'grid', gap: 3.5 }}>
      {latestVersion && (
        <Fade in timeout={450}>
          <Card
            sx={{
              borderRadius: 1,
              border: `1px solid ${theme.palette.divider}`,
              bgcolor: theme.palette.background.paper,
              boxShadow: mode === 'light' ? '0 1px 2px 0 rgba(0, 0, 0, 0.05)' : 'none',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <CardContent sx={{ p: '0 !important' }}>
              <Box sx={{ px: { xs: 2.5, sm: 3.5, md: 4.5 }, py: { xs: 3, sm: 4, md: 4.5 } }}>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) minmax(280px, 360px)' }, gap: { xs: 3, md: 5 }, alignItems: 'center' }}>
                <Box>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
                      <Chip 
                        icon={<RocketLaunchIcon sx={{ fontSize: '14px !important' }} />} 
                        label="Latest Release" 
                        color="primary"
                        size="small"
                      />
                      <Typography sx={{ fontWeight: 600, color: '#4f46e5', fontSize: '0.9rem' }}>
                        v{latestVersion.version_number}
                      </Typography>
                    </Box>
                    <Typography variant="h4" sx={{ fontWeight: 700, color: theme.palette.text.primary, letterSpacing: '-0.025em' }}>
                      Backlog2Redmine
                    </Typography>
                    <Typography variant="body1" sx={{ color: theme.palette.text.secondary, lineHeight: 1.6, maxWidth: 600 }}>
                      {getDisplayDescription(latestVersion)}
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', pt: 0.5 }}>
                      <Chip size="small" label={`Released ${formatReleaseDate(latestVersion.release_date)}`} variant="outlined" sx={{ borderColor: theme.palette.divider, color: theme.palette.text.secondary }} />
                      <Chip size="small" label="Status: Stable" color="success" />
                    </Box>
                  </Box>
                </Box>
                <Box>
                  <Box sx={{ height: '100%', display: 'flex', justifyContent: 'center', alignItems: { xs: 'stretch', md: 'flex-start' }, flexDirection: 'column', gap: 1.25 }}>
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
                </Box>
              </Box>

              {Object.keys(latestChangelogGroups).length > 0 && (
                <Box sx={{ mt: { xs: 3, md: 4 }, pt: { xs: 2.5, md: 3 }, borderTop: `1px solid ${theme.palette.divider}` }}>
                  <Typography variant="subtitle1" sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 700, mb: 2 }}>
                    <DescriptionIcon fontSize="small" color="primary" />
                    What’s New
                  </Typography>
                  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, minmax(0, 1fr))' }, gap: 1.5 }}>
                    {Object.entries(latestChangelogGroups).map(([type, group]) => {
                      const meta = getCategoryMeta(type);
                      return (
                        <Box key={type}>
                          <Box sx={{ p: 1.75, borderRadius: 1.5, border: `1px solid ${theme.palette.divider}`, bgcolor: mode === 'light' ? '#f8fafc' : 'rgba(255,255,255,0.02)' }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.1 }}>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <Box sx={{ width: 24, height: 24, borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: meta.color, bgcolor: meta.bg }}>{meta.icon}</Box>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: theme.palette.text.primary }}>{meta.label}</Typography>
                              </Box>
                              <Chip label={group.items.length} size="small" sx={{ height: 22 }} />
                            </Box>
                            <Box sx={{ display: 'grid', gap: 0.6 }}>
                              {group.items.slice(0, 4).map((item, idx) => {
                                const text = getChangelogText(item);
                                return <Typography key={idx} variant="caption" sx={{ color: theme.palette.text.secondary, lineHeight: 1.65 }}>• {text}</Typography>;
                              })}
                            </Box>
                          </Box>
                        </Box>
                      );
                    })}
                  </Box>
                </Box>
              )}
              </Box>
            </CardContent>
          </Card>
        </Fade>
      )}

      {currentVersion && (
        <Card sx={{ borderRadius: 1, border: `1px solid ${theme.palette.divider}`, bgcolor: theme.palette.background.paper }}>
          <CardContent sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 700, mb: 2.5, color: theme.palette.text.primary }}>
              <UpdateIcon color="primary" />
              Your Version Status
            </Typography>
            {compareQuery.isLoading && <LinearProgress sx={{ mb: 2, borderRadius: 2 }} />}
            {compareQuery.isError && (
              <Alert
                severity="error"
                sx={{ mb: 2 }}
                action={(
                  <Button
                    color="inherit"
                    size="small"
                    disabled={compareQuery.isFetching}
                    onClick={() => void compareQuery.refetch()}
                  >
                    Retry
                  </Button>
                )}
              >
                {getApiErrorMessage(compareQuery.error, 'Failed to compare versions.')}
              </Alert>
            )}
            {compareQuery.data && (
              <Box sx={{ p: 2.5, borderRadius: 1.5, bgcolor: mode === 'light' ? '#f8fafc' : 'rgba(255,255,255,0.02)', border: `1px solid ${theme.palette.divider}` }}>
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

      <Card sx={{ borderRadius: 1, border: `1px solid ${theme.palette.divider}`, bgcolor: theme.palette.background.paper, boxShadow: mode === 'light' ? '0 1px 3px 0 rgba(0, 0, 0, 0.05)' : 'none' }}>
        <CardContent sx={{ p: 0 }}>
          <Box sx={{ px: { xs: 2, sm: 2.5 }, py: { xs: 1.75, sm: 2 }, borderBottom: `1px solid ${theme.palette.divider}`, bgcolor: theme.palette.background.paper }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1, color: theme.palette.text.primary }}>
                  <HistoryIcon color="primary" /> Version History
                </Typography>
                <Typography variant="body2" sx={{ color: theme.palette.text.secondary }}>{filteredHistory.length} historical releases</Typography>
              </Box>
              <TextField
                size="small"
                placeholder="Filter versions..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                sx={{ 
                  minWidth: 220,
                  '& .MuiOutlinedInput-root': {
                    bgcolor: mode === 'light' ? 'transparent' : 'rgba(255,255,255,0.02)',
                    '& fieldset': { borderColor: theme.palette.divider }
                  }
                }}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon sx={{ fontSize: 18, color: theme.palette.text.secondary }} />
                      </InputAdornment>
                    ),
                  },
                }}
              />
            </Box>
          </Box>

          <Box sx={{ p: { xs: 1.5, sm: 2 }, display: 'grid', gap: 1.5 }}>
            {filteredHistory.length === 0 && (
              <Box sx={{ textAlign: 'center', py: 6 }}>
                <Typography variant="h6" sx={{ fontWeight: 700, color: theme.palette.text.primary }}>No matching versions</Typography>
                <Typography variant="body2" sx={{ color: theme.palette.text.secondary }}>Try another search keyword</Typography>
              </Box>
            )}

            {filteredHistory.map((item) => {
              const isExpanded = expandedVersions.includes(item.id);
              const changelogGroups = getDisplayChangelogGroups(item);
              const hasChangelog = Object.keys(changelogGroups).length > 0;
              return (
                <Box key={item.id} sx={{ border: `1px solid ${theme.palette.divider}`, borderRadius: 1.5, overflow: 'hidden', bgcolor: mode === 'light' ? 'white' : 'rgba(255,255,255,0.01)', transition: 'all 0.2s ease', '&:hover': { bgcolor: mode === 'light' ? '#f9fafb' : 'rgba(255,255,255,0.03)' } }}>
                  <Box 
                    component="button"
                    onClick={() => hasChangelog && toggleVersionExpand(item.id)}
                    disabled={!hasChangelog}
                    sx={{ 
                      width: '100%', 
                      px: 2, 
                      py: 1.6, 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: 1.5, 
                      border: 'none', 
                      bgcolor: 'transparent', 
                      cursor: hasChangelog ? 'pointer' : 'default',
                      textAlign: 'left',
                      font: 'inherit',
                      color: 'inherit',
                    }}
                  >
                    <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: theme.palette.primary.main, opacity: 0.8 }} />
                    <Chip label={`v${item.version_number}`} size="small" color="primary" variant="outlined" sx={{ fontWeight: 600 }} />
                    <Typography sx={{ flex: 1, fontWeight: 600, color: theme.palette.text.primary }}>{getDisplayDescription(item)}</Typography>
                    <Typography variant="body2" sx={{ color: theme.palette.text.secondary, minWidth: 100 }}>{formatReleaseDate(item.release_date)}</Typography>
                    {item.download_url && (
                      <Button size="small" variant="outlined" href={item.download_url} target="_blank" rel="noopener noreferrer" startIcon={<DownloadIcon />} onClick={(e) => e.stopPropagation()} sx={{ borderRadius: 1.5, borderColor: theme.palette.divider, color: theme.palette.text.secondary }}>
                        Download
                      </Button>
                    )}
                    <Box sx={{ transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s ease', color: theme.palette.text.secondary, opacity: hasChangelog ? 1 : 0 }}>
                      <ExpandMoreIcon fontSize="small" />
                    </Box>
                  </Box>
                  <Collapse in={isExpanded} timeout={180} unmountOnExit>
                    <Divider sx={{ borderColor: theme.palette.divider }} />
                    <Box sx={{ p: 2, bgcolor: mode === 'light' ? 'rgba(248,250,252,0.6)' : 'rgba(0,0,0,0.1)' }}>
                      {Object.entries(changelogGroups).map(([type, group]) => {
                        const meta = getCategoryMeta(type);
                        return (
                          <Box key={type} sx={{ mb: 1.5 }}>
                            <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, mb: 0.75, px: 1, py: 0.5, borderRadius: 1.5, bgcolor: meta.bg, color: meta.color }}>
                              {meta.icon}
                              <Typography variant="caption" sx={{ fontWeight: 700 }}>{meta.label}</Typography>
                            </Box>
                            <Box sx={{ display: 'grid', gap: 0.45, pl: 0.5 }}>
                              {group.items.map((change, i) => {
                                const text = getChangelogText(change);
                                return <Typography key={i} variant="caption" sx={{ color: theme.palette.text.secondary, lineHeight: 1.55 }}>• {text}</Typography>;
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
