import { useMemo, useState } from 'react';
import {
  ArrowBack as ArrowBackIcon,
} from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  FormControl,
  FormHelperText,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

import { useLanguage } from '@/lib/language-context';
import {
  MAX_MAP_SEED,
  createMapBlockout,
  getMapRouteDistance,
  mapVariantIds,
  mapVariants,
  type MapVariantId,
} from './map-blockout';
import { MapBlockoutCanvas } from './MapBlockoutCanvas';

const INITIAL_SEED = 42;

export function MapBlockoutPage() {
  const { t } = useLanguage();
  const [seedInput, setSeedInput] = useState(String(INITIAL_SEED));
  const [seed, setSeed] = useState(INITIAL_SEED);
  const [variant, setVariant] = useState<MapVariantId>('PLAINS_VALLEY');
  const [seedError, setSeedError] = useState('');
  const model = useMemo(() => createMapBlockout(seed, variant), [seed, variant]);
  const blueRouteDistance = getMapRouteDistance(model, 'blueSpawn', 'redFlag');
  const redRouteDistance = getMapRouteDistance(model, 'redSpawn', 'blueFlag');

  const applySeed = () => {
    const parsedSeed = Number(seedInput);
    if (!/^\d+$/.test(seedInput) || !Number.isSafeInteger(parsedSeed) || parsedSeed > MAX_MAP_SEED) {
      setSeedError(t(
        `Nhập seed nguyên từ 0 đến ${MAX_MAP_SEED}.`,
        `Enter a whole-number seed from 0 to ${MAX_MAP_SEED}.`,
      ));
      return;
    }
    setSeedError('');
    setSeed(parsedSeed);
  };

  const useNextSeed = () => {
    const nextSeed = seed === MAX_MAP_SEED ? 0 : seed + 1;
    setSeedInput(String(nextSeed));
    setSeed(nextSeed);
    setSeedError('');
  };

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 2, md: 3 } }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1}
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        sx={{ mb: 2 }}
      >
        <Button
          component={RouterLink}
          to="/__prototypes/faction-survival-art"
          startIcon={<ArrowBackIcon />}
          sx={{ minHeight: 44, fontWeight: 700, textTransform: 'none' }}
        >
          {t('Quay lại nghiên cứu hình ảnh', 'Back to art study')}
        </Button>
        <Button
          component={RouterLink}
          to="/__prototypes/faction-survival-hud"
          variant="outlined"
          sx={{ minHeight: 44, fontWeight: 700, textTransform: 'none' }}
        >
          {t('Mở nghiên cứu HUD', 'Open HUD study')}
        </Button>
      </Stack>

      <Stack spacing={2.5}>
        <Box>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mb: 1 }}>
            <Typography
              component="h1"
              variant="h1"
              sx={{ fontSize: { xs: '1.65rem', sm: '2rem' }, fontWeight: 800 }}
            >
              Faction Survival Warfare
            </Typography>
            <Chip
              label={t('Blockout bản đồ', 'Map blockout')}
              size="small"
              sx={{ backgroundColor: '#dbeafe', color: '#1e3a8a', fontWeight: 700 }}
            />
          </Stack>
          <Typography color="text.secondary">
            {t(
              'Tổng quan phát triển tĩnh để kiểm tra bố cục và kết nối; chưa có gameplay, vật lý, va chạm hoặc camera trong trận.',
              'A static development overview for layout and connectivity checks; it has no gameplay, physics, collisions, or in-match camera.',
            )}
          </Typography>
        </Box>

        <Alert severity="info" sx={{ '& .MuiAlert-message': { color: 'text.primary' } }}>
          {t(
            'Seed chỉ đổi trang trí nền xa; biến thể chỉ đổi bảng màu. Đường đi/địa hình, thành trì, cổng và mục tiêu giữ nguyên. Kích thước canvas chỉ phục vụ preview, không phải world unit hay thông số gameplay.',
            'Seed changes far-background decoration; variants change the visual palette only. Paths, terrain geometry, castles, gates, and objectives stay fixed. Canvas dimensions are for preview only, not gameplay world units or tuning values.',
          )}
        </Alert>

        <Card component="section" aria-labelledby="map-controls-title">
          <CardContent>
            <Typography id="map-controls-title" component="h2" variant="h2" sx={{ fontSize: '1.15rem', mb: 2, fontWeight: 700 }}>
              {t('Seed và biến thể hình ảnh', 'Seed and visual variant')}
            </Typography>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1.5}
              alignItems={{ xs: 'stretch', sm: 'flex-start' }}
              role="group"
              aria-label={t('Điều khiển preview bản đồ', 'Map preview controls')}
            >
              <TextField
                label={t('Seed', 'Seed')}
                type="number"
                value={seedInput}
                onChange={(event) => setSeedInput(event.target.value)}
                inputProps={{ min: 0, max: MAX_MAP_SEED, step: 1, inputMode: 'numeric' }}
                error={Boolean(seedError)}
                helperText={seedError || t('Số nguyên không dấu 32-bit; có thể nhập lại để phát lại.', 'Unsigned 32-bit integer; enter it again to replay.')}
                sx={{ width: { xs: '100%', sm: 260 } }}
              />
              <FormControl sx={{ width: { xs: '100%', sm: 260 } }}>
                <InputLabel id="map-variant-label">{t('Biến thể', 'Variant')}</InputLabel>
                <Select
                  labelId="map-variant-label"
                  label={t('Biến thể', 'Variant')}
                  value={variant}
                  onChange={(event) => {
                    const selectedVariant = mapVariantIds.find((candidate) => candidate === event.target.value);
                    if (selectedVariant) setVariant(selectedVariant);
                  }}
                >
                  {mapVariantIds.map((variantId) => (
                    <MenuItem key={variantId} value={variantId}>
                      {mapVariants[variantId].label}
                    </MenuItem>
                  ))}
                </Select>
                <FormHelperText>{t('Chỉ đổi bảng màu hình ảnh.', 'Changes the visual palette only.')}</FormHelperText>
              </FormControl>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                <Button
                  variant="contained"
                  onClick={applySeed}
                  sx={{ minHeight: 48, textTransform: 'none', fontWeight: 700 }}
                >
                  {t('Áp dụng seed', 'Apply seed')}
                </Button>
                <Button
                  variant="outlined"
                  onClick={useNextSeed}
                  sx={{ minHeight: 48, textTransform: 'none', fontWeight: 700 }}
                >
                  {t('Seed tiếp theo', 'Next seed')}
                </Button>
              </Stack>
            </Stack>
          </CardContent>
        </Card>

        <Card component="section" aria-labelledby="map-preview-title">
          <CardContent sx={{ p: { xs: 1.5, sm: 2.5 } }}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              justifyContent="space-between"
              alignItems={{ xs: 'flex-start', sm: 'center' }}
              spacing={1}
              sx={{ mb: 1.5 }}
            >
              <Typography id="map-preview-title" component="h2" variant="h2" sx={{ fontSize: '1.15rem', fontWeight: 700 }}>
                {t('Tổng quan bản đồ', 'Map overview')}
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                <Chip
                  label={t('Blue → Red', 'Blue → Red')}
                  size="small"
                  sx={{ backgroundColor: '#0c4a6e', color: '#ffffff', fontWeight: 700 }}
                />
                <Chip
                  label={t('Red → Blue', 'Red → Blue')}
                  size="small"
                  sx={{ backgroundColor: '#7f1d1d', color: '#ffffff', fontWeight: 700 }}
                />
              </Stack>
            </Stack>
            <MapBlockoutCanvas seed={seed} variant={variant} />
            <Typography
              id="faction-survival-map-description"
              variant="body2"
              color="text.secondary"
              sx={{ mt: 1.5 }}
            >
              {t(
                `Bản đồ tĩnh seed ${seed}. Hai thành trì đối xứng ở hai đầu; thung lũng trung tâm; hai Graveyard phía trên có đường dốc nối xuống frontier; địa hình thấp phía dưới. Khoảng cách Blue đến cờ Red và Red đến cờ Blue lần lượt là ${blueRouteDistance ?? 'không có'} và ${redRouteDistance ?? 'không có'} đơn vị blockout trừu tượng, không phải thời gian di chuyển.`,
                `Static map, seed ${seed}. Mirrored castles at both ends; a central valley; two upper Graveyards with ramp routes to each frontier; lower terrain below. Blue-to-Red-flag and Red-to-Blue-flag routes are ${blueRouteDistance ?? 'unavailable'} and ${redRouteDistance ?? 'unavailable'} abstract blockout units, not travel time.`,
              )}
            </Typography>
          </CardContent>
        </Card>

        <Box component="section" aria-labelledby="map-legend-title">
          <Typography id="map-legend-title" component="h2" variant="h2" sx={{ fontSize: '1.15rem', mb: 1, fontWeight: 700 }}>
            {t('Phạm vi bản đồ', 'Map scope')}
          </Typography>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {[
              t('Hai thành trì và phòng cờ', 'Two castles and flag rooms'),
              t('Hai Graveyard phía trên', 'Two upper Graveyards'),
              t('Thung lũng trung tâm', 'Central valley'),
              t('Kết nối dốc / route study', 'Ramp / route study connectors'),
              t('Địa hình thấp', 'Lower terrain'),
              t('Monster/Boss chỉ là mock marker', 'Monster/Boss mock markers only'),
            ].map((item) => <Chip key={item} label={item} variant="outlined" />)}
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            {t(
              'Các đường nối và khoảng cách là kiểm tra topology blockout; không xác nhận có thể đi được bằng nhân vật. Cơ chế nhảy, trèo, rơi, va chạm và camera vẫn cần quyết định riêng.',
              'Connectors and distances check blockout topology only; they do not prove character traversal. Jumping, climbing, falling, collision, and camera behavior remain separate decisions.',
            )}
          </Typography>
        </Box>
      </Stack>
    </Container>
  );
}
