import { Box, Button, Card, CardContent, Chip, Grid, Typography } from '@mui/material';
import { Download as DownloadIcon } from '@mui/icons-material';
import { useLanguage } from '@/lib/language-context';
import type { VersionItem } from '@/types/version';

export interface TableSchemaInstallGuideSectionProps {
  latestVersion: VersionItem | null;
}

export function TableSchemaInstallGuideSection({ latestVersion }: TableSchemaInstallGuideSectionProps) {
  const { t } = useLanguage();
  const versionLabel = latestVersion ? `v${latestVersion.version_number}` : 'v1.0.1';

  return (
    <Box id="install-guide" sx={{ scrollMarginTop: 20 }}>
      <Typography variant="overline" color="primary">{t('HƯỚNG DẪN CÀI ĐẶT NHANH', 'QUICK START INSTALLATION')}</Typography>
      <Typography variant="h2" sx={{ mb: 1 }}>{t('Chạy TableSnap trên Google Chrome', 'Run TableSnap in Google Chrome')}</Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        {t(
          'Cài đặt TableSnap chỉ với 3 bước đơn giản mà không cần đăng ký tài khoản Store.',
          'Install TableSnap in 3 simple steps without needing any store accounts.',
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
                  `Tải bản dựng chính thức mới nhất (${versionLabel}) và giải nén thư mục trên máy tính của bạn.`,
                  `Download the latest production build zip (${versionLabel}) and unzip the archive on your local computer.`,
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
                  'Open Google Chrome and navigate to chrome://extensions in the address bar. In the upper-right corner, toggle Developer mode ON.',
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
                  'Click Load unpacked and select the unzipped directory. The TableSnap camera icon will immediately appear in your browser toolbar ready to use!',
                )}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
