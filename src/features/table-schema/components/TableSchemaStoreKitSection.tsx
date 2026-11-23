import { useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  Paper,
  TextField,
  Typography,
} from '@mui/material';
import {
  Check as CheckIcon,
  ContentCopy as ContentCopyIcon,
  Download as DownloadIcon,
  Storefront as StorefrontIcon,
} from '@mui/icons-material';
import { useLanguage } from '@/lib/language-context';
import { STORE_ICONS, STORE_LISTING, STORE_SCREENSHOTS } from '../tableSchemaUtils';

export function TableSchemaStoreKitSection() {
  const { t, lang } = useLanguage();
  const isVi = lang === 'vi';
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const handleCopy = (text: string, field: string) => {
    navigator.clipboard?.writeText(text).catch(() => undefined);
    setCopiedField(field);
    window.setTimeout(() => setCopiedField(null), 2000);
  };

  return (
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
          'All promotional images, icon resolutions, metadata, and permissions justifications are ready to upload to Chrome Developer Dashboard.',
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
                    onClick={() => handleCopy(STORE_LISTING.extensionName, 'name')}
                  >
                    {copiedField === 'name' ? 'Copied' : 'Copy'}
                  </Button>
                </Box>
                <Typography variant="body1" sx={{ fontWeight: 700, color: 'text.primary' }}>
                  {STORE_LISTING.extensionName}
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
                    onClick={() => handleCopy(STORE_LISTING.shortSummary, 'summary')}
                  >
                    {copiedField === 'summary' ? 'Copied' : 'Copy'}
                  </Button>
                </Box>
                <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.5 }}>
                  {STORE_LISTING.shortSummary}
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
                    onClick={() => handleCopy(STORE_LISTING.fullDescription, 'description')}
                  >
                    {copiedField === 'description' ? 'Copied Full Description' : 'Copy Full Description'}
                  </Button>
                </Box>
                <TextField
                  fullWidth
                  multiline
                  rows={6}
                  size="small"
                  inputProps={{ 'aria-label': t('Mô tả đầy đủ Chrome Web Store', 'Chrome Web Store full description') }}
                  InputProps={{ readOnly: true }}
                  value={STORE_LISTING.previewDescription}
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
          'Pixel-perfect PNG assets generated to meet Chrome Web Store developer specifications.',
        )}
      </Typography>

      <Grid container spacing={2.5}>
        <Grid item xs={12} md={6}>
          <Card variant="outlined" sx={{ height: '100%', borderRadius: 2 }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>{t('Biểu tượng tiện ích (4 kích thước)', 'Extension Icons (4 Sizes)')}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {t('Kích thước 16x16, 32x32, 48x48 và 128x128 sẵn sàng cho manifest và trang Store.', '16x16, 32x32, 48x48, and 128x128 icons ready for manifest and store prompt.')}
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: { xs: 1.5, sm: 3 }, p: 2, bgcolor: 'action.hover', borderRadius: 2, mb: 2 }}>
                {STORE_ICONS.map((item) => (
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
              <Button variant="outlined" size="small" startIcon={<DownloadIcon />} href="/assets/tablesnap-store/icon128.png" download="tablesnap-icon128.png">
                {t('Tải Icon 128px', 'Download 128px Icon')}
              </Button>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card variant="outlined" sx={{ height: '100%', borderRadius: 2 }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 1, mb: 1 }}>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>{t('Banner quảng bá nhỏ (440 x 280)', 'Small Promo Tile (440 x 280)')}</Typography>
                <Chip label={t('Bắt buộc cho Tìm kiếm', 'Required for Search')} size="small" color="primary" />
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {t('Hiển thị trong kết quả tìm kiếm và bảng xếp hạng danh mục Chrome Web Store.', 'Displayed in Chrome Web Store search results and category rankings.')}
              </Typography>
              <Box sx={{ borderRadius: 2, overflow: 'hidden', border: 1, borderColor: 'divider', mb: 2 }}>
                <img src="/assets/tablesnap-store/promo-small-440x280.png" alt="Small Promo Tile" style={{ width: '100%', height: 'auto', display: 'block' }} />
              </Box>
              <Button variant="outlined" size="small" startIcon={<DownloadIcon />} href="/assets/tablesnap-store/promo-small-440x280.png" download="promo-small-440x280.png">
                {t('Tải Banner (440x280)', 'Download Promo Tile (440x280)')}
              </Button>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12}>
          <Card variant="outlined" sx={{ borderRadius: 2 }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 1, mb: 1 }}>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>{t('Banner Marquee nổi bật (1400 x 560)', 'Marquee Promo Banner (1400 x 560)')}</Typography>
                <Chip label={t('Banner trang chủ đề cử', 'Featured Showcase Banner')} size="small" color="secondary" />
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {t('Banner toàn cảnh độ nét cao khi Google đưa TableSnap lên trang chủ của Chrome Web Store.', 'High-impact panoramic banner used when Google features TableSnap on the Chrome Web Store home page.')}
              </Typography>
              <Box sx={{ borderRadius: 2, overflow: 'hidden', border: 1, borderColor: 'divider', mb: 2 }}>
                <img src="/assets/tablesnap-store/promo-marquee-1400x560.png" alt="Marquee Promo Banner" style={{ width: '100%', height: 'auto', display: 'block' }} />
              </Box>
              <Button variant="outlined" size="small" startIcon={<DownloadIcon />} href="/assets/tablesnap-store/promo-marquee-1400x560.png" download="promo-marquee-1400x560.png">
                {t('Tải Banner Marquee (1400x560)', 'Download Marquee Banner (1400x560)')}
              </Button>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12}>
          <Typography variant="h5" sx={{ fontWeight: 800, mt: 2, mb: 1 }}>{t('Ảnh chụp màn hình Store (1280 x 800)', 'Store Screenshots (1280 x 800)')}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
            {t('4 slide cốt lõi giới thiệu công cụ chọn bảng, xác thực schema, xuất CSV và cam kết quyền riêng tư.', 'The 4 core slides showcasing table selection, live schema checks, CSV exports, and privacy guarantees.')}
          </Typography>
          <Grid container spacing={2}>
            {STORE_SCREENSHOTS.map((screen) => {
              const title = isVi ? screen.vi : screen.en;
              return (
                <Grid item xs={12} sm={6} key={screen.file}>
                  <Card variant="outlined" sx={{ borderRadius: 2, height: '100%', display: 'flex', flexDirection: 'column' }}>
                    <Box sx={{ borderBottom: 1, borderColor: 'divider', overflow: 'hidden' }}>
                      <img src={`/assets/tablesnap-store/${screen.file}`} alt={title} style={{ width: '100%', height: 'auto', display: 'block' }} />
                    </Box>
                    <CardContent sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>{title}</Typography>
                      <Button size="small" variant="outlined" startIcon={<DownloadIcon />} href={`/assets/tablesnap-store/${screen.file}`} download={screen.file}>
                        PNG
                      </Button>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        </Grid>
      </Grid>
    </Box>
  );
}
