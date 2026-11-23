import { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Collapse,
  Divider,
  Fade,
  InputAdornment,
  LinearProgress,
  Paper,
  Skeleton,
  Stack,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';
import {
  Add as AddIcon,
  BugReport as FixedIcon,
  CheckCircle as CheckCircleIcon,
  Construction as RefactorIcon,
  Description as DescriptionIcon,
  Download as DownloadIcon,
  ExpandMore as ExpandMoreIcon,
  History as HistoryIcon,
  RocketLaunch as RocketLaunchIcon,
  Search as SearchIcon,
  Sync as ChangedIcon,
  Update as UpdateIcon,
  Warning as WarningIcon,
} from '@mui/icons-material';
import { useThemeMode } from '@/lib/theme-context';
import { useLanguage } from '@/lib/language-context';
import { getApiErrorMessage } from '@/services/api';
import type { VersionCompareResult, VersionItem } from '@/types/version';
import {
  getChangelogText,
  getDisplayChangelogGroups,
  getDisplayDescription,
} from '@/features/releases/release-display';
import {
  type CategoryKind,
  filterHistoryVersions,
  formatReleaseDate,
  getCategoryMeta,
  toggleItemInList,
} from '../tableSchemaUtils';

function renderCategoryIcon(kind: CategoryKind) {
  switch (kind) {
    case 'added':
      return <AddIcon fontSize="small" />;
    case 'changed':
      return <ChangedIcon fontSize="small" />;
    case 'refactored':
      return <RefactorIcon fontSize="small" />;
    case 'fixed':
      return <FixedIcon fontSize="small" />;
    default:
      return <DescriptionIcon fontSize="small" />;
  }
}

export interface TableSchemaReleasesSectionProps {
  versionsError: unknown;
  isLoadingVersions: boolean;
  isFetchingVersions: boolean;
  isErrorVersions: boolean;
  refetchVersions: () => Promise<unknown>;
  latestVersion: VersionItem | null;
  historyVersions: VersionItem[];
  currentVersion: string;
  onCurrentVersionChange: (value: string) => void;
  compareData?: VersionCompareResult;
  isCompareLoading: boolean;
  isCompareError: boolean;
  isCompareFetching: boolean;
  refetchCompare: () => Promise<unknown>;
}

export function TableSchemaReleasesSection({
  versionsError,
  isLoadingVersions,
  isFetchingVersions,
  isErrorVersions,
  refetchVersions,
  latestVersion,
  historyVersions,
  currentVersion,
  onCurrentVersionChange,
  compareData,
  isCompareLoading,
  isCompareError,
  isCompareFetching,
  refetchCompare,
}: TableSchemaReleasesSectionProps) {
  const theme = useTheme();
  const { mode } = useThemeMode();
  const { t, lang } = useLanguage();
  const isVi = lang === 'vi';

  const [expandedVersions, setExpandedVersions] = useState<number[]>([]);
  const [search, setSearch] = useState('');

  const latestChangelogGroups = useMemo(
    () => (latestVersion ? getDisplayChangelogGroups(latestVersion) : {}),
    [latestVersion],
  );

  const filteredHistory = useMemo(
    () => filterHistoryVersions(historyVersions, search),
    [historyVersions, search],
  );

  const toggleVersionExpand = (versionId: number) => {
    setExpandedVersions((prev) => toggleItemInList(prev, versionId));
  };

  return (
    <Box id="releases" sx={{ scrollMarginTop: 20 }}>
      {isLoadingVersions ? (
        <Box sx={{ display: 'grid', gap: 3 }}>
          <Card><CardContent><Skeleton variant="rounded" height={180} /></CardContent></Card>
          <Card><CardContent><Skeleton variant="rounded" height={140} /></CardContent></Card>
        </Box>
      ) : isErrorVersions ? (
        <Alert
          severity="warning"
          action={
            <Button color="inherit" size="small" disabled={isFetchingVersions} onClick={() => void refetchVersions()}>
              {t('Thử lại', 'Retry')}
            </Button>
          }
        >
          <Typography variant="subtitle2">{t('Không thể kết nối đến máy chủ phiên bản', 'Could not reach release service')}</Typography>
          <Typography variant="body2">
            {getApiErrorMessage(versionsError, isVi ? 'Vui lòng kiểm tra kết nối mạng.' : 'Please check your connection.')}
          </Typography>
        </Alert>
      ) : (
        <Stack spacing={3.5}>
          {/* Latest Release Card */}
          {latestVersion ? (
            <Fade in timeout={450}>
              <Card
                sx={{
                  borderRadius: 1,
                  border: `1px solid ${theme.palette.divider}`,
                  bgcolor: theme.palette.background.paper,
                  boxShadow: mode === 'light' ? '0 1px 2px 0 rgba(0, 0, 0, 0.05)' : 'none',
                  overflow: 'hidden',
                }}
              >
                <CardContent sx={{ p: { xs: 2.5, sm: 3.5, md: 4 } }}>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.25 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
                      <Chip
                        icon={<RocketLaunchIcon sx={{ fontSize: '14px !important' }} />}
                        label={t('Bản mới nhất', 'Latest Release')}
                        color="primary"
                        size="small"
                      />
                      <Typography sx={{ fontWeight: 600, color: theme.palette.secondary.main, fontSize: '0.9rem' }}>
                        v{latestVersion.version_number}
                      </Typography>
                    </Box>
                    <Typography variant="h4" sx={{ fontWeight: 700, color: theme.palette.text.primary }}>
                      TableSnap
                    </Typography>
                    <Typography variant="body1" sx={{ color: theme.palette.text.secondary, lineHeight: 1.7 }}>
                      {isVi
                        ? 'Biến các bảng dữ liệu web định kỳ thành báo cáo chuẩn hóa với xác thực schema và xuất file CSV sạch sẽ.'
                        : getDisplayDescription(latestVersion, 'Turn recurring web tables into reliable reports with schema validation and clean CSV exports.')}
                    </Typography>

                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexWrap: 'wrap', pt: 0.5 }}>
                      <Chip
                        size="small"
                        label={`${t('Phát hành', 'Released')} ${formatReleaseDate(latestVersion.release_date)}`}
                        variant="outlined"
                        sx={{ borderColor: theme.palette.divider, color: theme.palette.text.secondary }}
                      />
                      <Chip size="small" label={`${t('Trạng thái', 'Status')}: ${t('Đang hoạt động', 'Active')}`} color="success" />
                      {latestVersion.download_url && (
                        <Button
                          variant="contained"
                          startIcon={<DownloadIcon />}
                          href={latestVersion.download_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          sx={{
                            px: 2.5,
                            py: 0.85,
                            borderRadius: '10px',
                            fontWeight: 700,
                            background: 'linear-gradient(135deg, #0D9488 0%, #0F766E 100%)',
                            boxShadow: '0 6px 16px rgba(13, 148, 136, 0.25)',
                            '&:hover': {
                              background: 'linear-gradient(135deg, #14B8A6 0%, #0D9488 100%)',
                              transform: 'translateY(-1px)',
                              boxShadow: '0 8px 20px rgba(13, 148, 136, 0.35)',
                            },
                          }}
                        >
                          {t('Tải ZIP mới nhất', 'Download Latest ZIP')}
                        </Button>
                      )}
                    </Box>
                  </Box>

                  {Object.keys(latestChangelogGroups).length > 0 && (
                    <Box sx={{ mt: { xs: 3, md: 4 }, pt: { xs: 2.5, md: 3 }, borderTop: `1px solid ${theme.palette.divider}` }}>
                      <Typography variant="subtitle1" sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 700, mb: 2 }}>
                        <DescriptionIcon fontSize="small" color="primary" />
                        {t('Có gì mới trong bản', 'What’s New in')} v{latestVersion.version_number}
                      </Typography>
                      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, minmax(0, 1fr))' }, gap: 1.5 }}>
                        {Object.entries(latestChangelogGroups).map(([type, group]) => {
                          const meta = getCategoryMeta(type);
                          return (
                            <Box
                              key={type}
                              sx={{
                                p: 1.75,
                                borderRadius: 1.5,
                                border: `1px solid ${theme.palette.divider}`,
                                bgcolor: mode === 'light' ? '#f8fafc' : 'rgba(255,255,255,0.02)',
                              }}
                            >
                              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.1 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                  <Box sx={{ width: 24, height: 24, borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: meta.color, bgcolor: meta.bg }}>
                                    {renderCategoryIcon(meta.kind)}
                                  </Box>
                                  <Typography variant="body2" sx={{ fontWeight: 700, color: theme.palette.text.primary }}>
                                    {meta.label}
                                  </Typography>
                                </Box>
                                <Chip label={group.items.length} size="small" sx={{ height: 22 }} />
                              </Box>
                              <Stack spacing={0.75}>
                                {group.items.map((item, idx) => (
                                  <Typography key={idx} variant="body2" sx={{ color: theme.palette.text.secondary, fontSize: '0.875rem' }}>
                                    • {getChangelogText(item)}
                                  </Typography>
                                ))}
                              </Stack>
                            </Box>
                          );
                        })}
                      </Box>
                    </Box>
                  )}
                </CardContent>
              </Card>
            </Fade>
          ) : (
            <Alert severity="info">No version released yet for TableSnap. Registered versions will appear here.</Alert>
          )}

          {/* Version Comparison Card */}
          <Card variant="outlined">
            <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5, display: 'flex', alignItems: 'center', gap: 1 }}>
                <UpdateIcon color="primary" /> {t('Kiểm tra tiện ích đã cài đặt', 'Check Installed Extension')}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {t(
                  'Nhập số phiên bản đang cài (1.0.1) để kiểm tra xem có bản cập nhật mới hay chưa.',
                  'Enter your currently installed version (e.g. 1.0.1) to check if an update is available.',
                )}
              </Typography>

              <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', maxWidth: 460 }}>
                <TextField
                  size="small"
                  label={t('Phiên bản hiện tại', 'Current Version')}
                  placeholder="e.g. 1.0.1"
                  value={currentVersion}
                  onChange={(e) => onCurrentVersionChange(e.target.value.trim())}
                  fullWidth
                />
              </Box>

              {isCompareLoading && <LinearProgress sx={{ mt: 2, borderRadius: 1 }} />}

              {isCompareError && (
                <Alert
                  severity="error"
                  sx={{ mt: 2 }}
                  action={
                    <Button color="inherit" size="small" disabled={isCompareFetching} onClick={() => void refetchCompare()}>
                      {t('Thử lại', 'Retry')}
                    </Button>
                  }
                >
                  {t('Không thể kiểm tra phiên bản mới.', 'Failed to compare extension versions.')}
                </Alert>
              )}

              {compareData && (
                <Fade in timeout={300}>
                  <Box sx={{ mt: 2.5 }}>
                    {compareData.is_up_to_date ? (
                      <Alert icon={<CheckCircleIcon />} severity="success">
                        {isVi
                          ? `Tiện ích của bạn (v${compareData.current_version}) đã là phiên bản mới nhất!`
                          : `Your extension (v${compareData.current_version}) is up to date!`}
                      </Alert>
                    ) : (
                      <Alert icon={<WarningIcon />} severity="warning">
                        {isVi
                          ? `Đã có bản cập nhật mới! Bản mới nhất là v${compareData.latest_version} (bản hiện tại: v${compareData.current_version}).`
                          : `An update is available! Latest is v${compareData.latest_version} (current: v${compareData.current_version}).`}
                        {latestVersion?.download_url && (
                          <Button
                            size="small"
                            variant="contained"
                            href={latestVersion.download_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            sx={{ ml: 2 }}
                          >
                            {t('Tải bản cập nhật', 'Download Update')}
                          </Button>
                        )}
                      </Alert>
                    )}
                  </Box>
                </Fade>
              )}
            </CardContent>
          </Card>

          {/* Version History Accordion */}
          {historyVersions.length > 0 && (
            <Card variant="outlined">
              <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2, mb: 2.5 }}>
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
                      <HistoryIcon color="primary" /> {t('Các bản phát hành trước', 'Previous Releases')} ({historyVersions.length})
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {t('Xem chi tiết các thay đổi và tải các phiên bản cũ.', 'Inspect changes and download past versions.')}
                    </Typography>
                  </Box>
                  <TextField
                    size="small"
                    placeholder={t('Tìm kiếm phiên bản...', 'Search versions...')}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    inputProps={{ 'aria-label': t('Tìm kiếm phiên bản', 'Search versions') }}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <SearchIcon fontSize="small" />
                        </InputAdornment>
                      ),
                    }}
                    sx={{ minWidth: { xs: 0, sm: 220 }, width: { xs: '100%', sm: 'auto' } }}
                  />
                </Box>

                <Stack spacing={1.5}>
                  {filteredHistory.map((item) => {
                    const isExpanded = expandedVersions.includes(item.id);
                    const groups = getDisplayChangelogGroups(item);
                    return (
                      <Paper
                        key={item.id}
                        variant="outlined"
                        sx={{
                          p: 2,
                          borderRadius: 1.5,
                          transition: 'all 0.2s ease',
                          '&:hover': { borderColor: theme.palette.primary.main },
                        }}
                      >
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1.5 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                            <Typography sx={{ fontWeight: 700, color: theme.palette.secondary.main }}>
                              v{item.version_number}
                            </Typography>
                            <Chip size="small" label={formatReleaseDate(item.release_date)} variant="outlined" />
                            <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'none', md: 'block' } }}>
                              {getDisplayDescription(item, 'TableSnap release.')}
                            </Typography>
                          </Box>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            {item.download_url && (
                              <Button
                                size="small"
                                variant="outlined"
                                startIcon={<DownloadIcon />}
                                href={item.download_url}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                ZIP
                              </Button>
                            )}
                            {Object.keys(groups).length > 0 && (
                              <Button
                                size="small"
                                color="inherit"
                                onClick={() => toggleVersionExpand(item.id)}
                                endIcon={
                                  <ExpandMoreIcon
                                    sx={{
                                      transform: isExpanded ? 'rotate(180deg)' : 'none',
                                      transition: 'transform 0.2s',
                                    }}
                                  />
                                }
                              >
                                {isExpanded ? 'Hide Changes' : 'Show Changes'}
                              </Button>
                            )}
                          </Box>
                        </Box>

                        <Collapse in={isExpanded} timeout="auto" unmountOnExit>
                          <Divider sx={{ my: 1.5 }} />
                          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' }, gap: 1.5, pt: 0.5 }}>
                            {Object.entries(groups).map(([type, group]) => {
                              const meta = getCategoryMeta(type);
                              return (
                                <Box key={type} sx={{ p: 1.25, borderRadius: 1, bgcolor: mode === 'light' ? '#f8fafc' : 'rgba(255,255,255,0.02)' }}>
                                  <Typography variant="caption" sx={{ fontWeight: 700, color: meta.color, display: 'block', mb: 0.5 }}>
                                    {meta.label} ({group.items.length})
                                  </Typography>
                                  {group.items.map((change, cIdx) => (
                                    <Typography key={cIdx} variant="body2" sx={{ fontSize: '0.825rem', color: theme.palette.text.secondary }}>
                                      • {getChangelogText(change)}
                                    </Typography>
                                  ))}
                                </Box>
                              );
                            })}
                          </Box>
                        </Collapse>
                      </Paper>
                    );
                  })}
                </Stack>
              </CardContent>
            </Card>
          )}
        </Stack>
      )}
    </Box>
  );
}
