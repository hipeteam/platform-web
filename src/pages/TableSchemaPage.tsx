import { useMemo, useState, useEffect } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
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
  ArrowBack as ArrowBackIcon,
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
    summary: 'HTML table Â· leading-zero IDs',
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
    summary: 'HTML table Â· rowspan and colspan',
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
    summary: 'Aliases Â· output mapping',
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
    summary: 'Invalid values Â· duplicate key Â· formula',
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
    summary: 'ARIA Â· role=grid',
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
    summary: '5,001 rows Â· expect rejection',
    expectation: 'The capture should be rejected clearly; the last saved capture should remain unchanged.',
    headers: ['ID', 'Value'],
    rows: [],
  },
];

function formatReleaseDate(value?: string | null): string {
  if (!value) return 'â€”';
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
    <Box sx={{ width: '100%', pt: { xs: 0.5, md: 1 }, pb: { xs: 3, md: 4 }, overflowX: 'hidden' }}>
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
            <Tab icon={<AllIcon fontSize="small" />} iconPosition="start" label={t('Táº¥t cáº£ chuyÃªn má»¥c', 'All Sections')} value="all" />
            <Tab icon={<ExtensionIcon fontSize="small" />} iconPosition="start" label={t('Tiá»‡n Ã­ch Chrome', 'Chrome Extension')} value="extension" />
            <Tab icon={<TableChartIcon fontSize="small" />} iconPosition="start" label={t('PhÃ²ng thá»­ nghiá»‡m ká»‹ch báº£n', 'Test Scenarios Studio')} value="studio" />
            <Tab icon={<StorefrontIcon fontSize="small" />} iconPosition="start" label={t('Bá»™ nháº­n diá»‡n Store', 'Chrome Web Store Kit')} value="store" />
          </Tabs>
        </Paper>

        {/* Compact Header - Minimal height with quick CTA actions */}
        <Box sx={{ mb: 0.5 }}>
          <Button
            component={RouterLink}
            to="/hub"
            startIcon={<ArrowBackIcon />}
            size="small"
            sx={{ mb: 1.5, textTransform: 'none', fontWeight: 600 }}
          >
            {t('Quay lại Kho tiện ích', 'Back to Extension Hub')}
          </Button>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap', mb: 1 }}>
            <Box sx={{ flex: 1, minWidth: 260 }}>
              <Typography
                variant="h1"
                sx={{
                  fontWeight: 800,
                  fontSize: { xs: '1.4rem', sm: '1.75rem' },
                  letterSpacing: '-0.02em',
                  mb: 0.5,
                }}
              >
                {t('Xuáº¥t bÃ¡o cÃ¡o chuáº©n xÃ¡c tá»« má»i báº£ng web Ä‘á»™ng.', 'Reliable reports from changing web tables.')}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {t(
                  'Chá»n báº£ng báº¥t ká»³, chuáº©n hÃ³a theo schema Ä‘á»‹nh sáºµn vÃ  xuáº¥t file CSV sáº¡ch sáº½.',
                  'Select a rendered table, validate against a reusable schema, and export clean CSV.'
                )}
              </Typography>
            </Box>

            <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
              <Button
                size="small"
                variant="contained"
                color="primary"
                startIcon={<StorefrontIcon />}
                href="https://chromewebstore.google.com/detail/table-snap/agjgppcegocmhdhdfpkpaabpgipeifhb"
                target="_blank"
                rel="noopener noreferrer"
                sx={{ fontWeight: 700, borderRadius: '10px' }}
              >
                {t('Cá»­a hÃ ng Chrome', 'Chrome Web Store')}
              </Button>
              {latestVersion?.download_url && (
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<DownloadIcon />}
                  href={latestVersion.download_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  sx={{ fontWeight: 700, borderRadius: '10px' }}
                >
                  {t('Táº£i vá»', 'Download')} v{latestVersion.version_number}
                </Button>
              )}
            </Stack>
          </Box>
        </Box>

        {/* Releases Section */}
        {(activeTab === 'all' || activeTab === 'extension') && (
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
                  {t('Thá»­ láº¡i', 'Retry')}
                </Button>
              }
            >
              <Typography variant="subtitle2">{t('KhÃ´ng thá»ƒ káº¿t ná»‘i Ä‘áº¿n mÃ¡y chá»§ phiÃªn báº£n', 'Could not reach release service')}</Typography>
              <Typography variant="body2">{getApiErrorMessage(versionsError, isVi ? 'Vui lÃ²ng kiá»ƒm tra káº¿t ná»‘i máº¡ng.' : 'Please check your connection.')}</Typography>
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
                            label={t('Báº£n má»›i nháº¥t', 'Latest Release')}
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
                            ? 'Biáº¿n cÃ¡c báº£ng dá»¯ liá»‡u web Ä‘á»‹nh ká»³ thÃ nh bÃ¡o cÃ¡o chuáº©n hÃ³a vá»›i xÃ¡c thá»±c schema vÃ  xuáº¥t file CSV sáº¡ch sáº½.'
                            : getDisplayDescription(latestVersion, 'Turn recurring web tables into reliable reports with schema validation and clean CSV exports.')}
                        </Typography>

                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexWrap: 'wrap', pt: 0.5 }}>
                          <Chip
                            size="small"
                            label={`${t('PhÃ¡t hÃ nh', 'Released')} ${formatReleaseDate(latestVersion.release_date)}`}
                            variant="outlined"
                            sx={{ borderColor: theme.palette.divider, color: theme.palette.text.secondary }}
                          />
                          <Chip size="small" label={`${t('Tráº¡ng thÃ¡i', 'Status')}: ${t('Äang hoáº¡t Ä‘á»™ng', 'Active')}`} color="success" />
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
                              {t('Táº£i ZIP má»›i nháº¥t', 'Download Latest ZIP')}
                            </Button>
                          )}
                        </Box>
                      </Box>

                      {/* What's New */}
                      {Object.keys(latestChangelogGroups).length > 0 && (
                        <Box sx={{ mt: { xs: 3, md: 4 }, pt: { xs: 2.5, md: 3 }, borderTop: `1px solid ${theme.palette.divider}` }}>
                          <Typography variant="subtitle1" sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 700, mb: 2 }}>
                            <DescriptionIcon fontSize="small" color="primary" />
                            {t('CÃ³ gÃ¬ má»›i trong báº£n', "Whatâ€™s New in")} v{latestVersion.version_number}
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
                                        â€¢ {getChangelogText(item)}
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
                    <UpdateIcon color="primary" /> {t('Kiá»ƒm tra tiá»‡n Ã­ch Ä‘Ã£ cÃ i Ä‘áº·t', 'Check Installed Extension')}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    {t(
                      'Nháº­p sá»‘ phiÃªn báº£n Ä‘ang cÃ i (1.0.1) Ä‘á»ƒ kiá»ƒm tra xem cÃ³ báº£n cáº­p nháº­t má»›i hay chÆ°a.',
                      'Enter your currently installed version (e.g. 1.0.1) to check if an update is available.'
                    )}
                  </Typography>

                  <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', maxWidth: 460 }}>
                    <TextField
                      size="small"
                      label={t('PhiÃªn báº£n hiá»‡n táº¡i', 'Current Version')}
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
                              ? `Tiá»‡n Ã­ch cá»§a báº¡n (v${compareQuery.data.current_version}) Ä‘Ã£ lÃ  phiÃªn báº£n má»›i nháº¥t!`
                              : `Your extension (v${compareQuery.data.current_version}) is up to date!`}
                          </Alert>
                        ) : (
                          <Alert icon={<WarningIcon />} severity="warning">
                            {isVi
                              ? `ÄÃ£ cÃ³ báº£n cáº­p nháº­t má»›i! Báº£n má»›i nháº¥t lÃ  v${compareQuery.data.latest_version} (báº£n hiá»‡n táº¡i: v${compareQuery.data.current_version}).`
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
                                {t('Táº£i báº£n cáº­p nháº­t', 'Download Update')}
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
                          <HistoryIcon color="primary" /> {t('CÃ¡c báº£n phÃ¡t hÃ nh trÆ°á»›c', 'Previous Releases')} ({historyVersions.length})
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {t('Xem chi tiáº¿t cÃ¡c thay Ä‘á»•i vÃ  táº£i cÃ¡c phiÃªn báº£n cÅ©.', 'Inspect changes and download past versions.')}
                        </Typography>
                      </Box>
                      <TextField
                        size="small"
                        placeholder={t('TÃ¬m kiáº¿m phiÃªn báº£n...', 'Search versions...')}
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
                                          â€¢ {getChangelogText(change)}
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
            <Typography variant="overline" color="primary">{t('HÆ¯á»šNG DáºªN CÃ€I Äáº¶T NHANH', 'QUICK START INSTALLATION')}</Typography>
            <Typography variant="h2" sx={{ mb: 1 }}>{t('Cháº¡y TableSnap trÃªn Google Chrome', 'Run TableSnap in Google Chrome')}</Typography>
            <Typography color="text.secondary" sx={{ mb: 3 }}>
              {t(
                'CÃ i Ä‘áº·t TableSnap chá»‰ vá»›i 3 bÆ°á»›c Ä‘Æ¡n giáº£n mÃ  khÃ´ng cáº§n Ä‘Äƒng kÃ½ tÃ i khoáº£n Store.',
                'Install TableSnap in 3 simple steps without needing any store accounts.'
              )}
            </Typography>
            <Grid container spacing={2.5}>
              <Grid item xs={12} md={4}>
                <Card variant="outlined" sx={{ height: '100%', borderRadius: 2 }}>
                  <CardContent sx={{ p: 3 }}>
                    <Chip label={t('BÆ¯á»šC 01', 'STEP 01')} size="small" color="primary" sx={{ mb: 2, fontWeight: 700 }} />
                    <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>{t('Táº£i tá»‡p ZIP báº£n phÃ¡t hÃ nh', 'Download Release ZIP')}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5, lineHeight: 1.6 }}>
                      {t(
                        `Táº£i báº£n dá»±ng chÃ­nh thá»©c má»›i nháº¥t (${latestVersion ? `v${latestVersion.version_number}` : 'v1.0.1'}) vÃ  giáº£i nÃ©n thÆ° má»¥c trÃªn mÃ¡y tÃ­nh cá»§a báº¡n.`,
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
                        {t('Táº£i gÃ³i cÃ i Ä‘áº·t', 'Download Package')}
                      </Button>
                    )}
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} md={4}>
                <Card variant="outlined" sx={{ height: '100%', borderRadius: 2 }}>
                  <CardContent sx={{ p: 3 }}>
                    <Chip label={t('BÆ¯á»šC 02', 'STEP 02')} size="small" color="secondary" sx={{ mb: 2, fontWeight: 700 }} />
                    <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>{t('Báº­t Cháº¿ Ä‘á»™ nhÃ  phÃ¡t triá»ƒn', 'Enable Developer Mode')}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
                      {t(
                        'Má»Ÿ Google Chrome vÃ  truy cáº­p Ä‘Æ°á»ng dáº«n chrome://extensions. á»ž gÃ³c trÃªn cÃ¹ng bÃªn pháº£i, báº­t cÃ´ng táº¯c Cháº¿ Ä‘á»™ dÃ nh cho nhÃ  phÃ¡t triá»ƒn (Developer mode).',
                        'Open Google Chrome and navigate to chrome://extensions in the address bar. In the upper-right corner, toggle Developer mode ON.'
                      )}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} md={4}>
                <Card variant="outlined" sx={{ height: '100%', borderRadius: 2 }}>
                  <CardContent sx={{ p: 3 }}>
                    <Chip label={t('BÆ¯á»šC 03', 'STEP 03')} size="small" color="success" sx={{ mb: 2, fontWeight: 700 }} />
                    <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>{t('Táº£i tiá»‡n Ã­ch Ä‘Ã£ giáº£i nÃ©n', 'Load Unpacked Extension')}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
                      {t(
                        'Nháº¥n vÃ o nÃºt Táº£i tiá»‡n Ã­ch Ä‘Ã£ giáº£i nÃ©n (Load unpacked) vÃ  chá»n thÆ° má»¥c vá»«a giáº£i nÃ©n. Biá»ƒu tÆ°á»£ng TableSnap sáº½ xuáº¥t hiá»‡n ngay trÃªn thanh cÃ´ng cá»¥ trÃ¬nh duyá»‡t!',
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
            <Typography variant="overline" color="primary">{t('PHÃ’NG THá»¬ NGHIá»†M Ká»ŠCH Báº¢N Ná»˜I Bá»˜', 'LOCAL TEST PLAYGROUND')}</Typography>
            <Typography variant="h2" sx={{ mb: 1 }}>{t('Kiá»ƒm thá»­ cÃ¡c dáº¡ng báº£ng dá»¯ liá»‡u thá»±c táº¿.', 'Test real table shapes.')}</Typography>
            <Typography color="text.secondary" sx={{ mb: 3 }}>
              {t(
                'CÃ i tiá»‡n Ã­ch trÃªn Chrome, chá»n má»™t ká»‹ch báº£n dÆ°á»›i Ä‘Ã¢y, sau Ä‘Ã³ dÃ¹ng cÃ´ng cá»¥ chá»n báº£ng Ä‘á»ƒ quÃ©t kiá»ƒm tra.',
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
                          {String(index + 1).padStart(2, '0')} Â· {scenario.title}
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
                        {checked.includes(activeId) ? t('ÄÃ£ kiá»ƒm tra', 'Checked') : t('ÄÃ¡nh dáº¥u Ä‘Ã£ kiá»ƒm tra', 'Mark checked')}
                      </Button>
                    </Stack>
                    <Alert severity="info" sx={{ mb: 2 }}>
                      <strong>{t('Ká»³ vá»ng:', 'Expected:')}</strong> {activeScenario.expectation}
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
                            <Typography fontWeight={700}>{t('Báº£ng lá»›n chÆ°a Ä‘Æ°á»£c táº¡o trong trang', 'Large table is not in the page yet')}</Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ my: 1 }}>
                              {t('Táº¡o 5.001 dÃ²ng dá»¯ liá»‡u chá»‰ khi báº¡n muá»‘n kiá»ƒm tra giá»›i háº¡n trÃ­ch xuáº¥t tá»‘i Ä‘a.', 'Generate 5,001 rows only when you want to check the capture boundary.')}
                            </Typography>
                            <Button variant="outlined" onClick={() => setLargeTableReady(true)}>
                              {t('Táº¡o 5.001 dÃ²ng dá»¯ liá»‡u', 'Generate 5,001 rows')}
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
                        ? `ÄÃ£ kiá»ƒm tra ${checked.length} / ${scenarios.length} ká»‹ch báº£n`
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
                <Typography variant="overline" color="secondary">{t('Bá»˜ CÃ”NG Cá»¤ TRIá»‚N KHAI STORE', 'DEPLOYMENT TOOLKIT')}</Typography>
                <Typography variant="h2">{t('Bá»™ tÃ i liá»‡u triá»ƒn khai Chrome Web Store', 'Chrome Web Store Deployment Kit')}</Typography>
              </Box>
              <Chip icon={<StorefrontIcon fontSize="small" />} label={t('Chuáº©n Google Store', 'Google Store Compliant')} color="secondary" />
            </Box>
            <Typography color="text.secondary" sx={{ mb: 3 }}>
              {t(
                'ToÃ n bá»™ hÃ¬nh áº£nh quáº£ng bÃ¡, kÃ­ch thÆ°á»›c icon, dá»¯ liá»‡u mÃ´ táº£ vÃ  cÄƒn cá»© quyá»n háº¡n sáºµn sÃ ng táº£i lÃªn Chrome Developer Dashboard.',
                'All promotional images, icon resolutions, metadata, and permissions justifications are ready to upload to Chrome Developer Dashboard.'
              )}
            </Typography>

            {/* Store Listing Content Helper */}
            <Card variant="outlined" sx={{ mb: 3.5, borderRadius: 2 }}>
              <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <StorefrontIcon color="primary" /> {t('Ná»™i dung Ä‘Äƒng Store (Sáºµn sÃ ng Sao chÃ©p)', 'Store Listing Content (Copy & Paste Ready)')}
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
                          <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary' }}>Category: Developer Tools / Productivity â€¢ Primary Language: English</Typography>
                        </Box>
                        <Button
                          variant="contained"
                          size="small"
                          startIcon={copiedField === 'description' ? <CheckIcon /> : <ContentCopyIcon />}
                          onClick={() => handleCopy(
`Turn recurring web tables into reliable, schema-validated CSV reports with one click â€” 100% locally and privately.

Tired of copying messy tables from web dashboards, losing leading zeros (e.g., SKU "000184" turning into "184"), or dealing with broken nested headers? TableSnap gives you a lightweight, developer-grade inspector to extract, validate, and clean web tables on the fly.

âœ¦ KEY FEATURES

1. One-Click Table Inspector:
â€¢ Hover over any rendered HTML table or ARIA data grid to inspect rows and columns instantly.
â€¢ Handles complex nested headers (rowspan & colspan) without duplicating labels.
â€¢ Supports modern dynamic SPAs (React, Vue, Angular, AG Grid, MUI DataGrid).

2. Reusable Schema Validation:
â€¢ Define expected columns and data types (Text, Number, Date, Boolean, Custom Regex).
â€¢ Instantly detect column drift: warns you if a column is missing, extra, or renamed.
â€¢ Preserves leading zeros for SKUs, phone numbers, and product codes.

3. Clean, Formula-Safe CSV Export:
â€¢ Generates UTF-8 RFC 4180 compliant CSV files ready for Excel, Google Sheets, or Pandas.
â€¢ Built-in CSV Injection Guard: automatically sanitizes formula triggers (=, +, -, @) to prevent spreadsheet security exploits.

4. 100% Local-First Privacy:
â€¢ Table capture and processing happen exclusively inside your browser memory.
â€¢ ZERO data uploaded to external servers. No cookies, session tokens, or query parameters are ever read or transmitted.

âœ¦ HOW TO USE IN 3 EASY STEPS
1. Navigate to any webpage containing a table you need to capture.
2. Click the TableSnap extension icon and click "Select a table".
3. Click the target table to inspect, validate against your saved schema, and hit "Export CSV".

âœ¦ PRIVACY & PERMISSIONS
â€¢ activeTab: Used solely to detect and inspect the visible table element when requested.
â€¢ storage: Used to save your schema definitions and preferences locally on your computer.
â€¢ downloads: Used to save the generated CSV file directly to your downloads folder.
â€¢ scripting: Used to calculate the bounding box for table selection.`, 'description')}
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
                        value={`Turn recurring web tables into reliable, schema-validated CSV reports with one click â€” 100% locally and privately.\n\nâœ¦ KEY FEATURES\n1. One-Click Table Inspector (HTML & ARIA data grids)\n2. Reusable Schema Validation (Type enforcement & zero preservation)\n3. Clean, Formula-Safe CSV Export (RFC 4180 & macro injection protection)\n4. 100% Local-First Privacy (Zero telemetry, zero server uploads)`}
                      />
                    </Paper>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>

            {/* Visual Assets Gallery */}
            <Typography variant="h4" sx={{ fontWeight: 800, mb: 1 }}>{t('Bá»™ nháº­n diá»‡n Ä‘á»“ há»a chÃ­nh thá»©c', 'Official Graphic Assets')}</Typography>
            <Typography color="text.secondary" sx={{ mb: 2.5 }}>
              {t(
                'HÃ¬nh áº£nh PNG sáº¯c nÃ©t chuáº©n quy cÃ¡ch nhÃ  phÃ¡t triá»ƒn Chrome Web Store.',
                'Pixel-perfect PNG assets generated to meet Chrome Web Store developer specifications.'
              )}
            </Typography>

            <Grid container spacing={2.5}>
              {/* Icons Card */}
              <Grid item xs={12} md={6}>
                <Card variant="outlined" sx={{ height: '100%', borderRadius: 2 }}>
                  <CardContent sx={{ p: 3 }}>
                    <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>{t('Biá»ƒu tÆ°á»£ng tiá»‡n Ã­ch (4 kÃ­ch thÆ°á»›c)', 'Extension Icons (4 Sizes)')}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      {t('KÃ­ch thÆ°á»›c 16x16, 32x32, 48x48 vÃ  128x128 sáºµn sÃ ng cho manifest vÃ  trang Store.', '16x16, 32x32, 48x48, and 128x128 icons ready for manifest and store prompt.')}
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
                      {t('Táº£i Icon 128px', 'Download 128px Icon')}
                    </Button>
                  </CardContent>
                </Card>
              </Grid>

              {/* Small Promo Tile Card */}
              <Grid item xs={12} md={6}>
                <Card variant="outlined" sx={{ height: '100%', borderRadius: 2 }}>
                  <CardContent sx={{ p: 3 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                      <Typography variant="h6" sx={{ fontWeight: 700 }}>{t('Banner quáº£ng bÃ¡ nhá» (440 x 280)', 'Small Promo Tile (440 x 280)')}</Typography>
                      <Chip label={t('Báº¯t buá»™c cho TÃ¬m kiáº¿m', 'Required for Search')} size="small" color="primary" />
                    </Box>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      {t('Hiá»ƒn thá»‹ trong káº¿t quáº£ tÃ¬m kiáº¿m vÃ  báº£ng xáº¿p háº¡ng danh má»¥c Chrome Web Store.', 'Displayed in Chrome Web Store search results and category rankings.')}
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
                      {t('Táº£i Banner (440x280)', 'Download Promo Tile (440x280)')}
                    </Button>
                  </CardContent>
                </Card>
              </Grid>

              {/* Marquee Banner Card */}
              <Grid item xs={12}>
                <Card variant="outlined" sx={{ borderRadius: 2 }}>
                  <CardContent sx={{ p: 3 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                      <Typography variant="h6" sx={{ fontWeight: 700 }}>{t('Banner Marquee ná»•i báº­t (1400 x 560)', 'Marquee Promo Banner (1400 x 560)')}</Typography>
                      <Chip label={t('Banner trang chá»§ Ä‘á» cá»­', 'Featured Showcase Banner')} size="small" color="secondary" />
                    </Box>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      {t('Banner toÃ n cáº£nh Ä‘á»™ nÃ©t cao khi Google Ä‘Æ°a TableSnap lÃªn trang chá»§ cá»§a Chrome Web Store.', 'High-impact panoramic banner used when Google features TableSnap on the Chrome Web Store home page.')}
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
                      {t('Táº£i Banner Marquee (1400x560)', 'Download Marquee Banner (1400x560)')}
                    </Button>
                  </CardContent>
                </Card>
              </Grid>

              {/* Screenshots Gallery */}
              <Grid item xs={12}>
                <Typography variant="h5" sx={{ fontWeight: 800, mt: 2, mb: 1 }}>{t('áº¢nh chá»¥p mÃ n hÃ¬nh Store (1280 x 800)', 'Store Screenshots (1280 x 800)')}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
                  {t('4 slide cá»‘t lÃµi giá»›i thiá»‡u cÃ´ng cá»¥ chá»n báº£ng, xÃ¡c thá»±c schema, xuáº¥t CSV vÃ  cam káº¿t quyá»n riÃªng tÆ°.', 'The 4 core slides showcasing table selection, live schema checks, CSV exports, and privacy guarantees.')}
                </Typography>
                <Grid container spacing={2}>
                  {[
                    { title: isVi ? '1. Chá»n & Kiá»ƒm tra Báº£ng' : '1. Select & Inspect Table', file: 'screenshot-1-select-table.png' },
                    { title: isVi ? '2. XÃ¡c thá»±c Schema Trá»±c tiáº¿p' : '2. Live Schema Validation', file: 'screenshot-2-validate-schema.png' },
                    { title: isVi ? '3. Xuáº¥t CSV Sáº¡ch Sáº½' : '3. Clean CSV Export', file: 'screenshot-3-clean-csv-export.png' },
                    { title: isVi ? '4. Quyá»n RiÃªng TÆ° Cá»¥c Bá»™' : '4. Local-First Privacy', file: 'screenshot-4-local-first-privacy.png' },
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
            'Trang nÃ y hoÃ n toÃ n khÃ´ng táº£i dá»¯ liá»‡u báº£ng cá»§a báº¡n lÃªn báº¥t ká»³ mÃ¡y chá»§ nÃ o. Tráº¡ng thÃ¡i kiá»ƒm tra lÆ°u giá»¯ an toÃ n ngay trÃªn tab trÃ¬nh duyá»‡t nÃ y.',
            'This page does not connect to the extension or upload table contents. Use the extension picker to test; checklist state stays in this browser tab.'
          )}
        </Alert>
        <Alert severity="info">
          {isVi ? (
            <span><strong>Cháº¡y tiá»‡n Ã­ch cá»¥c bá»™:</strong> ÄÃ³ng gÃ³i tiá»‡n Ã­ch, táº£i thÆ° má»¥c <code>dist/</code> dÆ°á»›i dáº¡ng tiá»‡n Ã­ch Ä‘Ã£ giáº£i nÃ©n táº¡i <code>chrome://extensions</code>, má»Ÿ trang nÃ y trÃªn Chrome vÃ  báº¯t Ä‘áº§u tráº£i nghiá»‡m!</span>
          ) : (
            <span><strong>Run the extension locally:</strong> build the extension, load its <code>dist/</code> directory as an unpacked extension at <code>chrome://extensions</code>, open this page in Chrome, then start the extension picker and select the active scenarioâ€™s table.</span>
          )}
        </Alert>
      </Stack>
    </Box>
  );
}


