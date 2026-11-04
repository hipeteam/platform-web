import { useMemo, useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Collapse,
  Container,
  Divider,
  Fade,
  Grid,
  InputAdornment,
  LinearProgress,
  Paper,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  Tab,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';
import {
  Add as AddIcon,
  BugReport as FixedIcon,
  Check as CheckIcon,
  CheckCircle as CheckCircleIcon,
  CheckCircleOutline,
  Construction as RefactorIcon,
  ContentCopy as ContentCopyIcon,
  Description as DescriptionIcon,
  Download as DownloadIcon,
  ExpandMore as ExpandMoreIcon,
  Extension as ExtensionIcon,
  History as HistoryIcon,
  PrivacyTipOutlined,
  RocketLaunch as RocketLaunchIcon,
  Search as SearchIcon,
  Storefront as StorefrontIcon,
  Sync as ChangedIcon,
  TableChart as TableChartIcon,
  Update as UpdateIcon,
  ViewAgenda as AllIcon,
  Warning as WarningIcon,
} from '@mui/icons-material';

import { useThemeMode } from '@/lib/theme-context';
import { useLanguage } from '@/lib/language-context';
import { compareVersion, getApiErrorMessage, getVersions } from '@/services/api';
import type { VersionCompareResult, VersionItem } from '@/types/version';
import {
  getChangelogText,
  getDisplayChangelogGroups,
  getDisplayDescription,
} from '@/features/releases/release-display';

type Scenario = {
  id: string;
  title: string;
  summary: string;
  expectation: string;
  headers: string[];
  rows: string[][];
};

const scenarios: Scenario[] = [
  {
    id: 'everyday',
    title: 'Everyday table',
    summary: 'HTML table · leading-zero IDs',
    expectation: 'Capture 3 columns and preserve SKU values such as 000184 as text.',
    headers: ['SKU', 'Item', 'Stock'],
    rows: [
      ['000184', 'Desk lamp', '24'],
      ['000219', 'Notebook', '86'],
      ['000307', 'Pen set', '12'],
    ],
  },
  {
    id: 'grouped',
    title: 'Grouped headers',
    summary: 'HTML table · rowspan and colspan',
    expectation: 'Capture a rectangular table with combined multi-row headers and no duplicate rowspan labels.',
    headers: ['Order ID', 'Shipping City', 'Shipping Date', 'Total'],
    rows: [
      ['ORD-1042', 'Hanoi', '2026-09-20', '125.50'],
      ['ORD-1043', 'Da Nang', '2026-09-21', '88.00'],
    ],
  },
  {
    id: 'aliases',
    title: 'Renamed source fields',
    summary: 'Aliases · output mapping',
    expectation: 'Map Product Code, Unit Cost, and Available to the saved output schema aliases.',
    headers: ['Product Code', 'Unit Cost', 'Available'],
    rows: [
      ['000771', '15.00', '15'],
      ['000772', '28.50', '31'],
    ],
  },
  {
    id: 'quality',
    title: 'Data quality and CSV safety',
    summary: 'Invalid values · duplicate key · formula',
    expectation: 'Flag invalid integer and duplicate SKU values; safely neutralize spreadsheet formulas on CSV export.',
    headers: ['SKU', 'Quantity', 'Note'],
    rows: [
      ['000901', 'four', '=HYPERLINK("https://example.com")'],
      ['000901', '8', 'duplicate key'],
    ],
  },
  {
    id: 'aria',
    title: 'Accessible grid',
    summary: 'ARIA · role=grid',
    expectation: 'Capture the accessible grid including 2 rows, 3 columns, and gridcell values.',
    headers: ['SKU', 'Item', 'Stock'],
    rows: [
      ['000771', 'Travel mug', '15'],
      ['000772', 'Canvas tote', '31'],
    ],
  },
  {
    id: 'limit',
    title: 'Capture size limit',
    summary: '5,001 rows · expect rejection',
    expectation: 'The capture should be rejected clearly; the last saved capture should remain unchanged.',
    headers: ['ID', 'Value'],
    rows: [],
  },
];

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

function AccessibleGrid({ scenario }: { scenario: Scenario }) {
  const [focusedCell, setFocusedCell] = useState({ row: 0, column: 0 });

  const handleCellKeyDown = (event: React.KeyboardEvent<HTMLDivElement>, row: number, column: number) => {
    let nextRow = row;
    let nextColumn = column;
    const lastRow = scenario.rows.length - 1;
    const lastColumn = scenario.headers.length - 1;

    switch (event.key) {
      case 'ArrowRight': nextColumn = Math.min(column + 1, lastColumn); break;
      case 'ArrowLeft': nextColumn = Math.max(column - 1, 0); break;
      case 'ArrowDown': nextRow = Math.min(row + 1, lastRow); break;
      case 'ArrowUp': nextRow = Math.max(row - 1, 0); break;
      case 'Home': nextColumn = 0; if (event.ctrlKey) nextRow = 0; break;
      case 'End': nextColumn = lastColumn; if (event.ctrlKey) nextRow = lastRow; break;
      default: return;
    }

    event.preventDefault();
    setFocusedCell({ row: nextRow, column: nextColumn });
    const target = event.currentTarget.closest('[role="grid"]')?.querySelector<HTMLElement>(`[data-grid-cell="${nextRow}-${nextColumn}"]`);
    target?.focus();
  };

  return (
    <Paper role="grid" aria-label="Accessible inventory grid" aria-readonly="true" variant="outlined" sx={{ overflowX: 'auto', borderRadius: 2 }}>
      <Box role="row" sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(120px, 1fr))', bgcolor: 'action.hover', fontWeight: 700 }}>
        {scenario.headers.map((header) => <Box role="columnheader" key={header} sx={{ p: 1.5 }}>{header}</Box>)}
      </Box>
      {scenario.rows.map((row, rowIndex) => (
        <Box role="row" key={row[0]} sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(120px, 1fr))', borderTop: 1, borderColor: 'divider' }}>
          {row.map((cell, columnIndex) => (
            <Box
              role="gridcell"
              key={`${row[0]}-${columnIndex}`}
              data-grid-cell={`${rowIndex}-${columnIndex}`}
              tabIndex={focusedCell.row === rowIndex && focusedCell.column === columnIndex ? 0 : -1}
              onKeyDown={(event) => handleCellKeyDown(event, rowIndex, columnIndex)}
              sx={{ p: 1.5, '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: '-2px' } }}
            >
              {cell}
            </Box>
          ))}
        </Box>
      ))}
    </Paper>
  );
}

export function TableSchemaPage() {
  const theme = useTheme();
  const { mode } = useThemeMode();
  const { t, lang } = useLanguage();
  const isVi = lang === 'vi';

  // Test scenarios state
  const [activeId, setActiveId] = useState(scenarios[0].id);
  const [checked, setChecked] = useState<string[]>(() => {
    try {
      const saved: unknown = JSON.parse(
        sessionStorage.getItem('tablesnap-checked') || sessionStorage.getItem('table-schema-checked') || '[]'
      );
      return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string' && scenarios.some((scenario) => scenario.id === id)) : [];
    } catch { return []; }
  });
  const [largeTableReady, setLargeTableReady] = useState(false);
  const activeScenario = useMemo(() => scenarios.find((scenario) => scenario.id === activeId) ?? scenarios[0], [activeId]);
  const markChecked = () => setChecked((previous) => {
    const next = previous.includes(activeId) ? previous.filter((id) => id !== activeId) : [...previous, activeId];
    try {
      sessionStorage.setItem('tablesnap-checked', JSON.stringify(next));
      sessionStorage.setItem('table-schema-checked', JSON.stringify(next));
    } catch { /* The checklist remains usable without session storage. */ }
    return next;
  });

  const dataRows = activeScenario.id === 'limit' && largeTableReady
    ? Array.from({ length: 5001 }, (_, index) => [String(index + 1).padStart(6, '0'), `Fixture row ${index + 1}`])
    : activeScenario.rows;

  // Releases state
  const [currentVersion, setCurrentVersion] = useState('');
  const [expandedVersions, setExpandedVersions] = useState<number[]>([]);
  const [search, setSearch] = useState('');

  const {
    data: versions = [],
    error: versionsError,
    isFetching: isFetchingVersions,
    isLoading: isLoadingVersions,
    isError: isErrorVersions,
    refetch: refetchVersions,
  } = useQuery<VersionItem[]>({
    queryKey: ['versions', 'table-schema'],
    queryFn: () => getVersions('table-schema'),
  });

  useEffect(() => {
    const stored = localStorage.getItem('tablesnapVersion') || localStorage.getItem('tableSchemaVersion');
    if (stored) {
      setCurrentVersion(stored);
    }
  }, []);

  const compareQuery = useQuery<VersionCompareResult>({
    queryKey: ['compare-version', 'table-schema', currentVersion],
    queryFn: () => compareVersion(currentVersion, 'table-schema'),
    enabled: String(currentVersion).trim().length > 0,
  });

  const sortedVersions = useMemo(() => [...versions], [versions]);
  const latestVersion = useMemo(() => sortedVersions.find((v) => v.is_latest) ?? sortedVersions[0] ?? null, [sortedVersions]);
  const historyVersions = useMemo(() => sortedVersions.filter((v) => v.id !== latestVersion?.id), [sortedVersions, latestVersion]);
  const latestChangelogGroups = useMemo(() => latestVersion ? getDisplayChangelogGroups(latestVersion) : {}, [latestVersion]);

  const [activeTab, setActiveTab] = useState<'all' | 'extension' | 'studio' | 'store'>(() => {
    if (typeof window !== 'undefined') {
      if (window.location.hash.includes('store-kit')) return 'store';
      if (window.location.hash.includes('test-cases')) return 'studio';
      if (window.location.hash.includes('releases')) return 'extension';
    }
    return 'all';
  });

  const [copiedField, setCopiedField] = useState<string | null>(null);
  const handleCopy = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const filteredHistory = useMemo(() => {
    return historyVersions.filter((v) => {
      const target = `${v.version_number} ${getDisplayDescription(v, 'TableSnap Release')}`.toLowerCase();
      return target.includes(search.toLowerCase());
    });
  }, [historyVersions, search]);

  const toggleVersionExpand = (versionId: number) => {
    setExpandedVersions((prev) => (prev.includes(versionId) ? prev.filter((id) => id !== versionId) : [...prev, versionId]));
  };

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 2, md: 5 }, maxWidth: '100vw', overflowX: 'hidden', px: { xs: 1.5, sm: 3 } }}>
      <Stack spacing={4} sx={{ maxWidth: '100%', overflowX: 'hidden' }}>
        {/* Navigation Tabs Bar */}
        <Paper
          variant="outlined"
          sx={{
            p: 0.5,
            borderRadius: 2,
            bgcolor: mode === 'light' ? '#f8fafc' : 'rgba(255,255,255,0.02)',
            maxWidth: '100%',
            overflow: 'hidden',
          }}
        >
          <Tabs
            value={activeTab}
            onChange={(_, val) => setActiveTab(val)}
            variant="scrollable"
            scrollButtons="auto"
            allowScrollButtonsMobile
            sx={{
              maxWidth: '100%',
              minWidth: 0,
              '& .MuiTabs-scroller': {
                overflowX: 'auto !important',
              },
              '& .MuiTab-root': {
                fontWeight: 700,
                textTransform: 'none',
                fontSize: { xs: '0.8rem', sm: '0.925rem' },
                minHeight: 40,
                borderRadius: 1.5,
                px: { xs: 1.25, sm: 2 },
              },
            }}
          >
            <Tab icon={<AllIcon fontSize="small" />} iconPosition="start" label={t('Tất cả chuyên mục', 'All Sections')} value="all" />
            <Tab icon={<ExtensionIcon fontSize="small" />} iconPosition="start" label={t('Tiện ích Chrome', 'Chrome Extension')} value="extension" />
            <Tab icon={<TableChartIcon fontSize="small" />} iconPosition="start" label={t('Phòng thử nghiệm kịch bản', 'Test Scenarios Studio')} value="studio" />
            <Tab icon={<StorefrontIcon fontSize="small" />} iconPosition="start" label={t('Bộ nhận diện Store', 'Chrome Web Store Kit')} value="store" />
          </Tabs>
        </Paper>

        {/* Hero Header */}
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2, flexWrap: 'wrap' }}>
            <Chip label={t('T2C • TIỆN ÍCH TABLESNAP CHROME', 'T2C • TABLESNAP CHROME EXTENSION')} color="primary" size="small" sx={{ fontWeight: 700 }} />
            <Chip label={t('Xử lý cục bộ • Riêng tư 100%', 'Local-First • 100% Private')} size="small" variant="outlined" color="secondary" />
          </Box>
          <Typography variant="h1" sx={{ maxWidth: 900, mb: 2, fontSize: { xs: '1.75rem', sm: '2.25rem' }, lineHeight: 1.15 }}>
            {t('Xuất báo cáo chuẩn xác từ mọi bảng web động.', 'Reliable reports from changing web tables.')}
          </Typography>
          <Typography color="text.secondary" sx={{ maxWidth: 760, fontSize: { xs: '1rem', md: '1.15rem' } }}>
            {t(
              'Chọn bất kỳ bảng nào trên trang, chuẩn hóa theo schema định sẵn và xuất file CSV sạch sẽ. Chỉ kích hoạt khi bạn yêu cầu, dữ liệu lưu giữ an toàn ngay trên trình duyệt.',
              'Select a rendered table, validate it against a reusable schema, and export a clean CSV. Capture starts only when you ask, and table data stays in your browser.'
            )}
          </Typography>
          <Stack direction="row" spacing={1.5} useFlexGap flexWrap="wrap" sx={{ mt: 3 }}>
            <Button
              variant="contained"
              color="primary"
              startIcon={<StorefrontIcon />}
              href="https://chromewebstore.google.com/detail/table-snap/agjgppcegocmhdhdfpkpaabpgipeifhb"
              target="_blank"
              rel="noopener noreferrer"
              sx={{ fontWeight: 700 }}
            >
              {t('Cửa hàng Chrome', 'Chrome Web Store')}
            </Button>
            {latestVersion?.download_url && (
              <Button
                variant="outlined"
                startIcon={<DownloadIcon />}
                href={latestVersion.download_url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t('Tải về', 'Download')} v{latestVersion.version_number}
              </Button>
            )}
            <Button variant="outlined" onClick={() => setActiveTab('extension')} href="#releases">
              {t('Lịch sử phiên bản', 'Release History')}
            </Button>
            <Button variant="outlined" color="inherit" onClick={() => setActiveTab('studio')} href="#test-cases">
              {t('Thử nghiệm kịch bản', 'Try Test Cases')}
            </Button>
            <Button variant="outlined" color="secondary" onClick={() => setActiveTab('store')} href="#store-kit">
              {t('Bộ nhận diện Store', 'Chrome Store Kit')}
            </Button>
          </Stack>
        </Box>

        {/* Feature Highlights */}
        {(activeTab === 'all' || activeTab === 'extension') && (
          <Grid container spacing={2}>
            {[
              t('Chỉ trích xuất khi bạn chọn', 'Select only when you ask'),
              t('Kiểm tra schema trước khi xuất', 'Validate before export'),
              t('Dữ liệu bảng lưu cục bộ', 'Keep table content local'),
            ].map((item, index) => (
              <Grid item xs={12} md={4} key={item}>
                <Card sx={{ height: '100%' }}>
                  <CardContent>
                    <Chip label={`0${index + 1}`} size="small" color="primary" />
                    <Typography variant="h6" sx={{ mt: 1.5 }}>{item}</Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}

        {/* Releases Section */}
        {(activeTab === 'all' || activeTab === 'extension') && (
          <Box id="releases" sx={{ scrollMarginTop: 20 }}>
            <Typography variant="overline" color="primary">{t('PHIÊN BẢN & TẢI VỀ', 'RELEASES & DOWNLOADS')}</Typography>
            <Typography variant="h2" sx={{ mb: 1 }}>{t('Quản lý phiên bản', 'Version Management')}</Typography>
            <Typography color="text.secondary" sx={{ mb: 3 }}>
              {t(
                'Tải gói nén zip mới nhất, kiểm tra so sánh với tiện ích đang cài hoặc xem changelog các bản trước.',
                'Download the latest release zip, compare with your installed version, or inspect past changelogs.'
              )}
            </Typography>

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
              <Typography variant="body2">{getApiErrorMessage(versionsError, isVi ? 'Vui lòng kiểm tra kết nối mạng.' : 'Please check your connection.')}</Typography>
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

                      {/* What's New */}
                      {Object.keys(latestChangelogGroups).length > 0 && (
                        <Box sx={{ mt: { xs: 3, md: 4 }, pt: { xs: 2.5, md: 3 }, borderTop: `1px solid ${theme.palette.divider}` }}>
                          <Typography variant="subtitle1" sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 700, mb: 2 }}>
                            <DescriptionIcon fontSize="small" color="primary" />
                            {t('Có gì mới trong bản', "What’s New in")} v{latestVersion.version_number}
                          </Typography>
                          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, minmax(0, 1fr))' }, gap: 1.5 }}>
                            {Object.entries(latestChangelogGroups).map(([type, group]) => {
                              const meta = getCategoryMeta(type);
                              return (
                                <Box key={type} sx={{ p: 1.75, borderRadius: 1.5, border: `1px solid ${theme.palette.divider}`, bgcolor: mode === 'light' ? '#f8fafc' : 'rgba(255,255,255,0.02)' }}>
                                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.1 }}>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                      <Box sx={{ width: 24, height: 24, borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: meta.color, bgcolor: meta.bg }}>
                                        {meta.icon}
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
                      'Nhập số phiên bản đang cài (ví dụ: 1.0.1) để kiểm tra xem có bản cập nhật mới hay chưa.',
                      'Enter your currently installed version (e.g. 1.0.1) to check if an update is available.'
                    )}
                  </Typography>

                  <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', maxWidth: 460 }}>
                    <TextField
                      size="small"
                      label={t('Phiên bản hiện tại', 'Current Version')}
                      placeholder="e.g. 1.0.1"
                      value={currentVersion}
                      onChange={(e) => {
                        const val = e.target.value.trim();
                        setCurrentVersion(val);
                        localStorage.setItem('tableSchemaVersion', val);
                      }}
                      fullWidth
                    />
                  </Box>

                  {compareQuery.isLoading && <LinearProgress sx={{ mt: 2, borderRadius: 1 }} />}

                  {compareQuery.data && (
                    <Fade in timeout={300}>
                      <Box sx={{ mt: 2.5 }}>
                        {compareQuery.data.is_up_to_date ? (
                          <Alert icon={<CheckCircleIcon />} severity="success">
                            {isVi
                              ? `Tiện ích của bạn (v${compareQuery.data.current_version}) đã là phiên bản mới nhất!`
                              : `Your extension (v${compareQuery.data.current_version}) is up to date!`}
                          </Alert>
                        ) : (
                          <Alert icon={<WarningIcon />} severity="warning">
                            {isVi
                              ? `Đã có bản cập nhật mới! Bản mới nhất là v${compareQuery.data.latest_version} (bản hiện tại: v${compareQuery.data.current_version}).`
                              : `An update is available! Latest is v${compareQuery.data.latest_version} (current: v${compareQuery.data.current_version}).`}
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
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <SearchIcon fontSize="small" />
                            </InputAdornment>
                          ),
                        }}
                        sx={{ minWidth: 220 }}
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
        )}

        {/* Chrome Extension Installation Guide */}
        {(activeTab === 'all' || activeTab === 'extension') && (
          <Box id="install-guide" sx={{ scrollMarginTop: 20 }}>
            <Typography variant="overline" color="primary">{t('HƯỚNG DẪN CÀI ĐẶT NHANH', 'QUICK START INSTALLATION')}</Typography>
            <Typography variant="h2" sx={{ mb: 1 }}>{t('Chạy TableSnap trên Google Chrome', 'Run TableSnap in Google Chrome')}</Typography>
            <Typography color="text.secondary" sx={{ mb: 3 }}>
              {t(
                'Cài đặt TableSnap chỉ với 3 bước đơn giản mà không cần đăng ký tài khoản Store.',
                'Install TableSnap in 3 simple steps without needing any store accounts.'
              )}
            </Typography>
            <Grid container spacing={2.5}>
              <Grid item xs={12} md={4}>
                <Card variant="outlined" sx={{ height: '100%', borderRadius: 2 }}>
                  <CardContent sx={{ p: 3 }}>
                    <Chip label={t('BƯỚC 01', 'STEP 01')} size="small" color="primary" sx={{ mb: 2, fontWeight: 700 }} />
                    <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>{t('Tải tệp ZIP bản phát hành', 'Download Release ZIP')}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5, lineHeight: 1.6 }}>
                      {t(
                        `Tải bản dựng chính thức mới nhất (${latestVersion ? `v${latestVersion.version_number}` : 'v1.0.1'}) và giải nén thư mục trên máy tính của bạn.`,
                        `Download the latest production build zip (${latestVersion ? `v${latestVersion.version_number}` : 'v1.0.1'}) and unzip the archive on your local computer.`
                      )}
                    </Typography>
                    {latestVersion?.download_url && (
                      <Button
                        variant="outlined"
                        size="small"
                        startIcon={<DownloadIcon />}
                        href={latestVersion.download_url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {t('Tải gói cài đặt', 'Download Package')}
                      </Button>
                    )}
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} md={4}>
                <Card variant="outlined" sx={{ height: '100%', borderRadius: 2 }}>
                  <CardContent sx={{ p: 3 }}>
                    <Chip label={t('BƯỚC 02', 'STEP 02')} size="small" color="secondary" sx={{ mb: 2, fontWeight: 700 }} />
                    <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>{t('Bật Chế độ nhà phát triển', 'Enable Developer Mode')}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
                      {t(
                        'Mở Google Chrome và truy cập đường dẫn chrome://extensions. Ở góc trên cùng bên phải, bật công tắc Chế độ dành cho nhà phát triển (Developer mode).',
                        'Open Google Chrome and navigate to chrome://extensions in the address bar. In the upper-right corner, toggle Developer mode ON.'
                      )}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} md={4}>
                <Card variant="outlined" sx={{ height: '100%', borderRadius: 2 }}>
                  <CardContent sx={{ p: 3 }}>
                    <Chip label={t('BƯỚC 03', 'STEP 03')} size="small" color="success" sx={{ mb: 2, fontWeight: 700 }} />
                    <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>{t('Tải tiện ích đã giải nén', 'Load Unpacked Extension')}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
                      {t(
                        'Nhấn vào nút Tải tiện ích đã giải nén (Load unpacked) và chọn thư mục vừa giải nén. Biểu tượng TableSnap sẽ xuất hiện ngay trên thanh công cụ trình duyệt!',
                        'Click Load unpacked and select the unzipped directory. The TableSnap camera icon will immediately appear in your browser toolbar ready to use!'
                      )}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </Box>
        )}

        {/* Local Test Playground */}
        {(activeTab === 'all' || activeTab === 'studio') && (
          <Box id="test-cases" sx={{ scrollMarginTop: 20 }}>
            <Typography variant="overline" color="primary">{t('PHÒNG THỬ NGHIỆM KỊCH BẢN NỘI BỘ', 'LOCAL TEST PLAYGROUND')}</Typography>
            <Typography variant="h2" sx={{ mb: 1 }}>{t('Kiểm thử các dạng bảng dữ liệu thực tế.', 'Test real table shapes.')}</Typography>
            <Typography color="text.secondary" sx={{ mb: 3 }}>
              {t(
                'Cài tiện ích trên Chrome, chọn một kịch bản dưới đây, sau đó dùng công cụ chọn bảng để quét kiểm tra.',
                'Install the extension in Chrome, choose a scenario, then use its picker on the table below.'
              )}
            </Typography>
            <Grid container spacing={2.5}>
              <Grid item xs={12} md={4}>
                <Stack spacing={1} aria-label="Test scenarios">
                  {scenarios.map((scenario, index) => (
                    <Button
                      key={scenario.id}
                      variant={activeId === scenario.id ? 'contained' : 'outlined'}
                      color={activeId === scenario.id ? 'primary' : 'inherit'}
                      onClick={() => setActiveId(scenario.id)}
                      sx={{ justifyContent: 'flex-start', textAlign: 'left', py: 1.25, px: 1.5 }}
                      aria-pressed={activeId === scenario.id}
                    >
                      <Box>
                        <Typography variant="body2" fontWeight={700}>
                          {String(index + 1).padStart(2, '0')} · {scenario.title}
                        </Typography>
                        <Typography variant="caption" sx={{ display: 'block', opacity: 0.8 }}>
                          {scenario.summary}
                        </Typography>
                      </Box>
                    </Button>
                  ))}
                </Stack>
              </Grid>
              <Grid item xs={12} md={8}>
                <Card variant="outlined">
                  <CardContent>
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2} sx={{ mb: 1.5 }}>
                      <Box>
                        <Typography variant="h5">{activeScenario.title}</Typography>
                        <Typography variant="body2" color="text.secondary">{activeScenario.summary}</Typography>
                      </Box>
                      <Button size="small" onClick={markChecked} startIcon={<CheckCircleOutline />}>
                        {checked.includes(activeId) ? t('Đã kiểm tra', 'Checked') : t('Đánh dấu đã kiểm tra', 'Mark checked')}
                      </Button>
                    </Stack>
                    <Alert severity="info" sx={{ mb: 2 }}>
                      <strong>{t('Kỳ vọng:', 'Expected:')}</strong> {activeScenario.expectation}
                    </Alert>
                    {activeScenario.id === 'aria' ? (
                      <AccessibleGrid scenario={activeScenario} />
                    ) : activeScenario.id === 'grouped' ? (
                      <TableContainer component={Paper} variant="outlined" sx={{ maxWidth: '100%', overflowX: 'auto' }}>
                        <Table size="small" aria-label="Grouped order table">
                          <TableHead>
                            <TableRow>
                              <TableCell rowSpan={2}>Order ID</TableCell>
                              <TableCell colSpan={2}>Shipping</TableCell>
                              <TableCell rowSpan={2}>Total</TableCell>
                            </TableRow>
                            <TableRow>
                              <TableCell>City</TableCell>
                              <TableCell>Date</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {activeScenario.rows.map((row) => (
                              <TableRow key={row[0]}>
                                {row.map((cell, index) => (
                                  <TableCell key={`${row[0]}-${index}`}>{cell}</TableCell>
                                ))}
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    ) : activeScenario.id === 'limit' ? (
                      <Paper variant="outlined" sx={{ p: 3, textAlign: 'center' }}>
                        {!largeTableReady ? (
                          <>
                            <Typography fontWeight={700}>{t('Bảng lớn chưa được tạo trong trang', 'Large table is not in the page yet')}</Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ my: 1 }}>
                              {t('Tạo 5.001 dòng dữ liệu chỉ khi bạn muốn kiểm tra giới hạn trích xuất tối đa.', 'Generate 5,001 rows only when you want to check the capture boundary.')}
                            </Typography>
                            <Button variant="outlined" onClick={() => setLargeTableReady(true)}>
                              {t('Tạo 5.001 dòng dữ liệu', 'Generate 5,001 rows')}
                            </Button>
                          </>
                        ) : (
                          <TableContainer sx={{ maxHeight: 360 }}>
                            <Table size="small" aria-label="5,001-row capture limit fixture">
                              <TableHead>
                                <TableRow>
                                  {activeScenario.headers.map((header) => (
                                    <TableCell key={header}>{header}</TableCell>
                                  ))}
                                </TableRow>
                              </TableHead>
                              <TableBody>
                                {dataRows.map((row, index) => (
                                  <TableRow key={index}>
                                    {row.map((cell, cellIndex) => (
                                      <TableCell key={`${index}-${cellIndex}`}>{cell}</TableCell>
                                    ))}
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </TableContainer>
                        )}
                      </Paper>
                    ) : (
                      <TableContainer component={Paper} variant="outlined" sx={{ maxWidth: '100%', overflowX: 'auto' }}>
                        <Table size="small" aria-label={`${activeScenario.title} fixture`}>
                          <TableHead>
                            <TableRow>
                              {activeScenario.headers.map((header) => (
                                <TableCell key={header}>{header}</TableCell>
                              ))}
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {activeScenario.rows.map((row) => (
                              <TableRow key={row[0]}>
                                {row.map((cell, index) => (
                                  <TableCell key={`${row[0]}-${index}`}>{cell}</TableCell>
                                ))}
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    )}
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>
                      {isVi
                        ? `Đã kiểm tra ${checked.length} / ${scenarios.length} kịch bản`
                        : `${checked.length} / ${scenarios.length} scenarios marked checked`}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </Box>
        )}

        {/* Chrome Web Store Deployment Kit */}
        {(activeTab === 'all' || activeTab === 'store') && (
          <Box id="store-kit" sx={{ scrollMarginTop: 20 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2, mb: 1 }}>
              <Box>
                <Typography variant="overline" color="secondary">{t('BỘ CÔNG CỤ TRIỂN KHAI STORE', 'DEPLOYMENT TOOLKIT')}</Typography>
                <Typography variant="h2">{t('Bộ tài liệu triển khai Chrome Web Store', 'Chrome Web Store Deployment Kit')}</Typography>
              </Box>
              <Chip icon={<StorefrontIcon fontSize="small" />} label={t('Chuẩn Google Store', 'Google Store Compliant')} color="secondary" />
            </Box>
            <Typography color="text.secondary" sx={{ mb: 3 }}>
              {t(
                'Toàn bộ hình ảnh quảng bá, kích thước icon, dữ liệu mô tả và căn cứ quyền hạn sẵn sàng tải lên Chrome Developer Dashboard.',
                'All promotional images, icon resolutions, metadata, and permissions justifications are ready to upload to Chrome Developer Dashboard.'
              )}
            </Typography>

            {/* Store Listing Content Helper */}
            <Card variant="outlined" sx={{ mb: 3.5, borderRadius: 2 }}>
              <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <StorefrontIcon color="primary" /> {t('Nội dung đăng Store (Sẵn sàng Sao chép)', 'Store Listing Content (Copy & Paste Ready)')}
                </Typography>

                <Grid container spacing={2}>
                  <Grid item xs={12} md={6}>
                    <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5, height: '100%' }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                        <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>EXTENSION NAME (max 45 chars)</Typography>
                        <Button
                          size="small"
                          startIcon={copiedField === 'name' ? <CheckIcon /> : <ContentCopyIcon />}
                          onClick={() => handleCopy('T2C - TableSnap: Web Table to CSV & Schema', 'name')}
                        >
                          {copiedField === 'name' ? 'Copied' : 'Copy'}
                        </Button>
                      </Box>
                      <Typography variant="body1" sx={{ fontWeight: 700, color: 'text.primary' }}>
                        T2C - TableSnap: Web Table to CSV &amp; Schema
                      </Typography>
                    </Paper>
                  </Grid>

                  <Grid item xs={12} md={6}>
                    <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5, height: '100%' }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                        <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>SHORT SUMMARY (max 132 chars)</Typography>
                        <Button
                          size="small"
                          startIcon={copiedField === 'summary' ? <CheckIcon /> : <ContentCopyIcon />}
                          onClick={() => handleCopy('Inspect rendered web tables, validate columns against your schema, and export clean, formula-safe CSV reports 100% locally.', 'summary')}
                        >
                          {copiedField === 'summary' ? 'Copied' : 'Copy'}
                        </Button>
                      </Box>
                      <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.5 }}>
                        Inspect rendered web tables, validate columns against your schema, and export clean, formula-safe CSV reports 100% locally.
                      </Typography>
                    </Paper>
                  </Grid>

                  <Grid item xs={12}>
                    <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1, mb: 1.5 }}>
                        <Box>
                          <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>DETAILED STORE DESCRIPTION (Markdown Formatted)</Typography>
                          <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary' }}>Category: Developer Tools / Productivity • Primary Language: English</Typography>
                        </Box>
                        <Button
                          variant="contained"
                          size="small"
                          startIcon={copiedField === 'description' ? <CheckIcon /> : <ContentCopyIcon />}
                          onClick={() => handleCopy(
`Turn recurring web tables into reliable, schema-validated CSV reports with one click — 100% locally and privately.

Tired of copying messy tables from web dashboards, losing leading zeros (e.g., SKU "000184" turning into "184"), or dealing with broken nested headers? TableSnap gives you a lightweight, developer-grade inspector to extract, validate, and clean web tables on the fly.

✦ KEY FEATURES

1. One-Click Table Inspector:
• Hover over any rendered HTML table or ARIA data grid to inspect rows and columns instantly.
• Handles complex nested headers (rowspan & colspan) without duplicating labels.
• Supports modern dynamic SPAs (React, Vue, Angular, AG Grid, MUI DataGrid).

2. Reusable Schema Validation:
• Define expected columns and data types (Text, Number, Date, Boolean, Custom Regex).
• Instantly detect column drift: warns you if a column is missing, extra, or renamed.
• Preserves leading zeros for SKUs, phone numbers, and product codes.

3. Clean, Formula-Safe CSV Export:
• Generates UTF-8 RFC 4180 compliant CSV files ready for Excel, Google Sheets, or Pandas.
• Built-in CSV Injection Guard: automatically sanitizes formula triggers (=, +, -, @) to prevent spreadsheet security exploits.

4. 100% Local-First Privacy:
• Table capture and processing happen exclusively inside your browser memory.
• ZERO data uploaded to external servers. No cookies, session tokens, or query parameters are ever read or transmitted.

✦ HOW TO USE IN 3 EASY STEPS
1. Navigate to any webpage containing a table you need to capture.
2. Click the TableSnap extension icon and click "Select a table".
3. Click the target table to inspect, validate against your saved schema, and hit "Export CSV".

✦ PRIVACY & PERMISSIONS
• activeTab: Used solely to detect and inspect the visible table element when requested.
• storage: Used to save your schema definitions and preferences locally on your computer.
• downloads: Used to save the generated CSV file directly to your downloads folder.
• scripting: Used to calculate the bounding box for table selection.`, 'description')}
                        >
                          {copiedField === 'description' ? 'Copied Full Description' : 'Copy Full Description'}
                        </Button>
                      </Box>
                      <TextField
                        fullWidth
                        multiline
                        rows={6}
                        size="small"
                        InputProps={{ readOnly: true }}
                        value={`Turn recurring web tables into reliable, schema-validated CSV reports with one click — 100% locally and privately.\n\n✦ KEY FEATURES\n1. One-Click Table Inspector (HTML & ARIA data grids)\n2. Reusable Schema Validation (Type enforcement & zero preservation)\n3. Clean, Formula-Safe CSV Export (RFC 4180 & macro injection protection)\n4. 100% Local-First Privacy (Zero telemetry, zero server uploads)`}
                      />
                    </Paper>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>

            {/* Visual Assets Gallery */}
            <Typography variant="h4" sx={{ fontWeight: 800, mb: 1 }}>{t('Bộ nhận diện đồ họa chính thức', 'Official Graphic Assets')}</Typography>
            <Typography color="text.secondary" sx={{ mb: 2.5 }}>
              {t(
                'Hình ảnh PNG sắc nét chuẩn quy cách nhà phát triển Chrome Web Store.',
                'Pixel-perfect PNG assets generated to meet Chrome Web Store developer specifications.'
              )}
            </Typography>

            <Grid container spacing={2.5}>
              {/* Icons Card */}
              <Grid item xs={12} md={6}>
                <Card variant="outlined" sx={{ height: '100%', borderRadius: 2 }}>
                  <CardContent sx={{ p: 3 }}>
                    <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>{t('Biểu tượng tiện ích (4 kích thước)', 'Extension Icons (4 Sizes)')}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      {t('Kích thước 16x16, 32x32, 48x48 và 128x128 sẵn sàng cho manifest và trang Store.', '16x16, 32x32, 48x48, and 128x128 icons ready for manifest and store prompt.')}
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: { xs: 1.5, sm: 3 }, p: 2, bgcolor: 'action.hover', borderRadius: 2, mb: 2 }}>
                      {[
                        { size: 16, file: 'icon16.png' },
                        { size: 32, file: 'icon32.png' },
                        { size: 48, file: 'icon48.png' },
                        { size: 128, file: 'icon128.png' },
                      ].map((item) => (
                        <Box key={item.size} sx={{ textAlign: 'center' }}>
                          <Box sx={{ height: 60, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <img
                              src={`/assets/tablesnap-store/${item.file}`}
                              alt={`Icon ${item.size}`}
                              style={{ width: Math.min(item.size, 54), height: Math.min(item.size, 54), objectFit: 'contain' }}
                            />
                          </Box>
                          <Typography variant="caption" sx={{ fontWeight: 700, display: 'block', mt: 0.5 }}>{item.size}px</Typography>
                        </Box>
                      ))}
                    </Box>
                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={<DownloadIcon />}
                      href="/assets/tablesnap-store/icon128.png"
                      download="tablesnap-icon128.png"
                    >
                      {t('Tải Icon 128px', 'Download 128px Icon')}
                    </Button>
                  </CardContent>
                </Card>
              </Grid>

              {/* Small Promo Tile Card */}
              <Grid item xs={12} md={6}>
                <Card variant="outlined" sx={{ height: '100%', borderRadius: 2 }}>
                  <CardContent sx={{ p: 3 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                      <Typography variant="h6" sx={{ fontWeight: 700 }}>{t('Banner quảng bá nhỏ (440 x 280)', 'Small Promo Tile (440 x 280)')}</Typography>
                      <Chip label={t('Bắt buộc cho Tìm kiếm', 'Required for Search')} size="small" color="primary" />
                    </Box>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      {t('Hiển thị trong kết quả tìm kiếm và bảng xếp hạng danh mục Chrome Web Store.', 'Displayed in Chrome Web Store search results and category rankings.')}
                    </Typography>
                    <Box sx={{ borderRadius: 2, overflow: 'hidden', border: 1, borderColor: 'divider', mb: 2 }}>
                      <img
                        src="/assets/tablesnap-store/promo-small-440x280.png"
                        alt="Small Promo Tile"
                        style={{ width: '100%', height: 'auto', display: 'block' }}
                      />
                    </Box>
                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={<DownloadIcon />}
                      href="/assets/tablesnap-store/promo-small-440x280.png"
                      download="promo-small-440x280.png"
                    >
                      {t('Tải Banner (440x280)', 'Download Promo Tile (440x280)')}
                    </Button>
                  </CardContent>
                </Card>
              </Grid>

              {/* Marquee Banner Card */}
              <Grid item xs={12}>
                <Card variant="outlined" sx={{ borderRadius: 2 }}>
                  <CardContent sx={{ p: 3 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                      <Typography variant="h6" sx={{ fontWeight: 700 }}>{t('Banner Marquee nổi bật (1400 x 560)', 'Marquee Promo Banner (1400 x 560)')}</Typography>
                      <Chip label={t('Banner trang chủ đề cử', 'Featured Showcase Banner')} size="small" color="secondary" />
                    </Box>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      {t('Banner toàn cảnh độ nét cao khi Google đưa TableSnap lên trang chủ của Chrome Web Store.', 'High-impact panoramic banner used when Google features TableSnap on the Chrome Web Store home page.')}
                    </Typography>
                    <Box sx={{ borderRadius: 2, overflow: 'hidden', border: 1, borderColor: 'divider', mb: 2 }}>
                      <img
                        src="/assets/tablesnap-store/promo-marquee-1400x560.png"
                        alt="Marquee Promo Banner"
                        style={{ width: '100%', height: 'auto', display: 'block' }}
                      />
                    </Box>
                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={<DownloadIcon />}
                      href="/assets/tablesnap-store/promo-marquee-1400x560.png"
                      download="promo-marquee-1400x560.png"
                    >
                      {t('Tải Banner Marquee (1400x560)', 'Download Marquee Banner (1400x560)')}
                    </Button>
                  </CardContent>
                </Card>
              </Grid>

              {/* Screenshots Gallery */}
              <Grid item xs={12}>
                <Typography variant="h5" sx={{ fontWeight: 800, mt: 2, mb: 1 }}>{t('Ảnh chụp màn hình Store (1280 x 800)', 'Store Screenshots (1280 x 800)')}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
                  {t('4 slide cốt lõi giới thiệu công cụ chọn bảng, xác thực schema, xuất CSV và cam kết quyền riêng tư.', 'The 4 core slides showcasing table selection, live schema checks, CSV exports, and privacy guarantees.')}
                </Typography>
                <Grid container spacing={2}>
                  {[
                    { title: isVi ? '1. Chọn & Kiểm tra Bảng' : '1. Select & Inspect Table', file: 'screenshot-1-select-table.png' },
                    { title: isVi ? '2. Xác thực Schema Trực tiếp' : '2. Live Schema Validation', file: 'screenshot-2-validate-schema.png' },
                    { title: isVi ? '3. Xuất CSV Sạch Sẽ' : '3. Clean CSV Export', file: 'screenshot-3-clean-csv-export.png' },
                    { title: isVi ? '4. Quyền Riêng Tư Cục Bộ' : '4. Local-First Privacy', file: 'screenshot-4-local-first-privacy.png' },
                  ].map((screen) => (
                    <Grid item xs={12} sm={6} key={screen.file}>
                      <Card variant="outlined" sx={{ borderRadius: 2, height: '100%', display: 'flex', flexDirection: 'column' }}>
                        <Box sx={{ borderBottom: 1, borderColor: 'divider', overflow: 'hidden' }}>
                          <img
                            src={`/assets/tablesnap-store/${screen.file}`}
                            alt={screen.title}
                            style={{ width: '100%', height: 'auto', display: 'block' }}
                          />
                        </Box>
                        <CardContent sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>{screen.title}</Typography>
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<DownloadIcon />}
                            href={`/assets/tablesnap-store/${screen.file}`}
                            download={screen.file}
                          >
                            PNG
                          </Button>
                        </CardContent>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
              </Grid>
            </Grid>
          </Box>
        )}

        <Alert icon={<PrivacyTipOutlined />} severity="success">
          {t(
            'Trang này hoàn toàn không tải dữ liệu bảng của bạn lên bất kỳ máy chủ nào. Trạng thái kiểm tra lưu giữ an toàn ngay trên tab trình duyệt này.',
            'This page does not connect to the extension or upload table contents. Use the extension picker to test; checklist state stays in this browser tab.'
          )}
        </Alert>
        <Alert severity="info">
          {isVi ? (
            <span><strong>Chạy tiện ích cục bộ:</strong> Đóng gói tiện ích, tải thư mục <code>dist/</code> dưới dạng tiện ích đã giải nén tại <code>chrome://extensions</code>, mở trang này trên Chrome và bắt đầu trải nghiệm!</span>
          ) : (
            <span><strong>Run the extension locally:</strong> build the extension, load its <code>dist/</code> directory as an unpacked extension at <code>chrome://extensions</code>, open this page in Chrome, then start the extension picker and select the active scenario’s table.</span>
          )}
        </Alert>
      </Stack>
    </Container>
  );
}
