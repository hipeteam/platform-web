import { useEffect, useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  Paper,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  Download as DownloadIcon,
  Extension as ExtensionIcon,
  PrivacyTipOutlined,
  Storefront as StorefrontIcon,
  TableChart as TableChartIcon,
  ViewAgenda as AllIcon,
} from '@mui/icons-material';
import { useThemeMode } from '@/lib/theme-context';
import { useLanguage } from '@/lib/language-context';
import { compareVersion, getVersions } from '@/services/api';
import type { VersionCompareResult, VersionItem } from '@/types/version';
import {
  type TableSchemaTab,
  resolveInitialTabFromHash,
} from '@/features/table-schema/tableSchemaUtils';
import { TableSchemaReleasesSection } from '@/features/table-schema/components/TableSchemaReleasesSection';
import { TableSchemaInstallGuideSection } from '@/features/table-schema/components/TableSchemaInstallGuideSection';
import { TableSchemaPlaygroundSection } from '@/features/table-schema/components/TableSchemaPlaygroundSection';
import { TableSchemaStoreKitSection } from '@/features/table-schema/components/TableSchemaStoreKitSection';

export function TableSchemaPage() {
  const { mode } = useThemeMode();
  const { t, lang } = useLanguage();
  const isVi = lang === 'vi';

  const [currentVersion, setCurrentVersion] = useState('');
  const [activeTab, setActiveTab] = useState<TableSchemaTab>(() =>
    typeof window !== 'undefined' ? resolveInitialTabFromHash(window.location.hash) : 'all',
  );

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

  const latestVersion = useMemo(
    () => versions.find((v) => v.is_latest) ?? versions[0] ?? null,
    [versions],
  );
  const historyVersions = useMemo(
    () => versions.filter((v) => v.id !== latestVersion?.id),
    [versions, latestVersion],
  );

  const handleCurrentVersionChange = (val: string) => {
    setCurrentVersion(val);
    localStorage.setItem('tableSchemaVersion', val);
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
            onChange={(_, val: TableSchemaTab) => setActiveTab(val)}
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
            <Box sx={{ flex: 1, minWidth: { xs: 0, sm: 260 } }}>
              <Typography
                variant="h1"
                sx={{
                  fontWeight: 800,
                  fontSize: { xs: '1.4rem', sm: '1.75rem' },
                  letterSpacing: '-0.02em',
                  mb: 0.5,
                }}
              >
                {t('Xuất báo cáo chuẩn xác từ mọi bảng web động.', 'Reliable reports from changing web tables.')}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {t(
                  'Chọn bảng bất kỳ, chuẩn hóa theo schema định sẵn và xuất file CSV sạch sẽ.',
                  'Select a rendered table, validate against a reusable schema, and export clean CSV.',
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
                {t('Cửa hàng Chrome', 'Chrome Web Store')}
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
                  {t('Tải về', 'Download')} v{latestVersion.version_number}
                </Button>
              )}
            </Stack>
          </Box>
        </Box>

        {/* Releases & Install Guide Sections */}
        {(activeTab === 'all' || activeTab === 'extension') && (
          <>
            <TableSchemaReleasesSection
              versionsError={versionsError}
              isLoadingVersions={isLoadingVersions}
              isFetchingVersions={isFetchingVersions}
              isErrorVersions={isErrorVersions}
              refetchVersions={refetchVersions}
              latestVersion={latestVersion}
              historyVersions={historyVersions}
              currentVersion={currentVersion}
              onCurrentVersionChange={handleCurrentVersionChange}
              compareData={compareQuery.data}
              isCompareLoading={compareQuery.isLoading}
              isCompareError={compareQuery.isError}
              isCompareFetching={compareQuery.isFetching}
              refetchCompare={compareQuery.refetch}
            />
            <TableSchemaInstallGuideSection latestVersion={latestVersion} />
          </>
        )}

        {/* Local Test Playground */}
        {(activeTab === 'all' || activeTab === 'studio') && <TableSchemaPlaygroundSection />}

        {/* Chrome Web Store Deployment Kit */}
        {(activeTab === 'all' || activeTab === 'store') && <TableSchemaStoreKitSection />}

        <Alert icon={<PrivacyTipOutlined />} severity="success">
          {t(
            'Trang này hoàn toàn không tải dữ liệu bảng của bạn lên bất kỳ máy chủ nào. Trạng thái kiểm tra lưu giữ an toàn ngay trên tab trình duyệt này.',
            'This page does not connect to the extension or upload table contents. Use the extension picker to test; checklist state stays in this browser tab.',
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
    </Box>
  );
}
