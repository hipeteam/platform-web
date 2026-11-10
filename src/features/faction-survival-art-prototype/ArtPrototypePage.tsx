import { useEffect, useState } from 'react';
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
  Grid,
  Stack,
  Typography,
} from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

import { useLanguage } from '@/lib/language-context';
import { ArtPrototypeCanvas } from './ArtPrototypeCanvas';
import {
  characterClasses,
  hudIcons,
  pixelFxEffectNames,
  pixelFxEffects,
  pixelFxNotices,
  staticArtSamples,
  type CharacterAnimation,
  type CharacterClass,
} from './art-prototype-assets';
import {
  artPreviewEventBus,
  type PreviewStatus,
} from './art-prototype-event-bus';

export function ArtPrototypePage() {
  const { t } = useLanguage();
  const [status, setStatus] = useState<PreviewStatus>('loading');
  const [selectedClass, setSelectedClass] = useState<CharacterClass>('warrior');
  const [selectedAnimation, setSelectedAnimation] = useState<CharacterAnimation>('idle');
  const [selectedEffect, setSelectedEffect] = useState<string | null>(null);

  useEffect(
    () => artPreviewEventBus.subscribe((event) => {
      if (event.type === 'status') setStatus(event.status);
    }),
    [],
  );

  const selectCharacterClass = (cls: CharacterClass) => {
    setSelectedClass(cls);
    setSelectedAnimation('idle');
    artPreviewEventBus.publish({ type: 'character', character: cls });
  };

  const playAnimation = (animation: CharacterAnimation) => {
    setSelectedAnimation(animation);
    artPreviewEventBus.publish({ type: 'animation', name: animation });
  };

  const triggerTrapAction = (action: 'spring' | 'reset') => {
    artPreviewEventBus.publish({ type: 'trap', action });
  };

  const playEffect = (effect: (typeof pixelFxEffectNames)[number]) => {
    setSelectedEffect(effect);
    artPreviewEventBus.publish({ type: 'effect', name: effect });
  };

  const classLabels: Record<CharacterClass, { vi: string; en: string }> = {
    warrior: { vi: 'Chiến binh (Warrior)', en: 'Warrior' },
    ranger: { vi: 'Cung thủ (Ranger)', en: 'Ranger' },
    tank: { vi: 'Giáp nặng (Tank)', en: 'Tank' },
    zombie: { vi: 'Thây ma (Zombie)', en: 'Zombie' },
    boss: { vi: 'Chúa tể (Boss Minotaur)', en: 'Boss Minotaur' },
  };

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2, md: 3 } }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1}
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        sx={{ mb: 2 }}
      >
        <Button
          component={RouterLink}
          to="/games"
          startIcon={<ArrowBackIcon />}
          sx={{ minHeight: 44, fontWeight: 700, textTransform: 'none' }}
        >
          {t('Quay lại Trung tâm trò chơi', 'Back to Game Hub')}
        </Button>
        <Button
          component={RouterLink}
          to="/__prototypes/faction-survival-map"
          variant="outlined"
          sx={{ minHeight: 44, fontWeight: 700, textTransform: 'none' }}
        >
          {t('Mở blockout bản đồ', 'Open map blockout')}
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
              label={t('Bộ tài nguyên 16-bit mở rộng', 'Enriched 16-bit Asset Showcase')}
              size="small"
              sx={{ backgroundColor: '#fef3c7', color: '#78350f', fontWeight: 700 }}
            />
          </Stack>
          <Typography color="text.secondary">
            {t(
              'Bản xem trước hình ảnh 16-bit đầy đủ: nhân vật (Warrior, Ranger, Tank, Zombie), quái vật (Slime, Beast), Boss Minotaur, thành lũy đá, bẫy gai hoạt họa và kho phụ kiện/icon 32x32 chuẩn.',
              'Full 16-bit visual showcase: playable classes (Warrior, Ranger, Tank, Zombie), monsters (Slime, Beast), Boss Minotaur, masonry fortifications, animated spike traps, and complete 32x32 tactical item icons.',
            )}
          </Typography>
        </Box>

        <Alert
          severity={status === 'error' ? 'error' : status === 'ready' ? 'success' : 'info'}
          sx={{ '& .MuiAlert-message': { color: 'text.primary', fontWeight: 600 } }}
        >
          {status === 'error'
            ? t('Không thể tải một số ảnh thử nghiệm. Hãy tải lại trang.', 'Some preview art could not be loaded. Reload the page to try again.')
            : status === 'ready'
              ? t('Bản xem trước đã sẵn sàng: các nhân vật và quái vật đã được nạp hoạt ảnh thật.', 'Preview ready: characters and creatures loaded with authentic animations.')
              : t('Đang tải bản xem trước hình ảnh...', 'Loading the visual preview...')}
        </Alert>

        <Card component="section" aria-labelledby="visual-preview-title">
          <CardContent sx={{ p: { xs: 1.5, sm: 2.5 } }}>
            <Typography id="visual-preview-title" component="h2" variant="h2" sx={{ fontSize: '1.15rem', mb: 1.5, fontWeight: 700 }}>
              {t('Khung cảnh thế giới thực tế', 'Living World Scene Preview')}
            </Typography>
            <ArtPrototypeCanvas />
            <Typography
              id="art-prototype-canvas-description"
              variant="body2"
              color="text.secondary"
              sx={{ mt: 1.5 }}
            >
              {t(
                'Khung cảnh bao gồm: Cổng thành & pháo đài cờ trận (Rubberduck CC0), Thây ma & Bộ xương tuần tra nghĩa địa (Reemax CC0), Quái Slime & Quái rừng (SpinachChicken/Calciumtrice), Boss Minotaur (Calciumtrice CC-BY 3.0), Bẫy gai (mr_eze CC0) và HUD tích hợp icon vật phẩm.',
                'Living scene contains: Castle gates & banners (Rubberduck CC0), Graveyard Zombie & Skeleton patrols (Reemax CC0), Forest Slime & Beasts (SpinachChicken/Calciumtrice), Boss Minotaur (Calciumtrice CC-BY 3.0), Spike Trap (mr_eze CC0), and tactical HUD with item icons.',
              )}
            </Typography>
          </CardContent>
        </Card>

        {/* Character Class & Action Controls */}
        <Card component="section" aria-labelledby="animation-controls-title">
          <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
            <Typography id="animation-controls-title" component="h2" variant="h2" sx={{ fontSize: '1.15rem', mb: 1.5, fontWeight: 700 }}>
              {t('1. Chọn nhân vật điều khiển', '1. Select Active Character Class')}
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
              {characterClasses.map((cls) => (
                <Button
                  key={cls}
                  variant={selectedClass === cls ? 'contained' : 'outlined'}
                  color={cls === 'boss' ? 'error' : cls === 'zombie' ? 'warning' : 'primary'}
                  disabled={status !== 'ready'}
                  onClick={() => selectCharacterClass(cls)}
                  sx={{ minHeight: 44, textTransform: 'none', fontWeight: 700 }}
                >
                  {t(classLabels[cls].vi, classLabels[cls].en)}
                </Button>
              ))}
            </Stack>

            <Typography component="h3" variant="subtitle1" sx={{ mb: 1, fontWeight: 700 }}>
              {t('2. Hoạt ảnh nhân vật đang chọn', '2. Selected Character Animations')}
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
              {(['idle', 'run', 'attack'] as const).map((animation) => (
                <Button
                  key={animation}
                  variant={selectedAnimation === animation ? 'contained' : 'outlined'}
                  aria-pressed={selectedAnimation === animation}
                  disabled={status !== 'ready'}
                  onClick={() => playAnimation(animation)}
                  sx={{ minWidth: 96, minHeight: 44, textTransform: 'none' }}
                >
                  {animation === 'idle'
                    ? t('Đứng yên (Idle)', 'Idle')
                    : animation === 'run'
                      ? t('Di chuyển (Run)', 'Run')
                      : t('Tấn công (Attack)', 'Attack')}
                </Button>
              ))}
            </Stack>

            <Typography component="h3" variant="subtitle1" sx={{ mb: 1, fontWeight: 700 }}>
              {t('3. Tương tác Bẫy gai (Interactive Trap)', '3. Interactive Trap Controls')}
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
              <Button
                variant="contained"
                color="warning"
                disabled={status !== 'ready'}
                onClick={() => triggerTrapAction('spring')}
                sx={{ minHeight: 44, textTransform: 'none', fontWeight: 700 }}
              >
                {t('⚡ Kích hoạt bật bẫy gai (Spring Trap)', '⚡ Spring Spike Trap')}
              </Button>
              <Button
                variant="outlined"
                disabled={status !== 'ready'}
                onClick={() => triggerTrapAction('reset')}
                sx={{ minHeight: 44, textTransform: 'none' }}
              >
                {t('Cài lại bẫy (Reset Trap)', 'Reset Trap')}
              </Button>
            </Stack>

            <Typography component="h3" variant="subtitle1" sx={{ mb: 1, fontWeight: 700 }}>
              {t('4. Hiệu ứng kỹ năng PixelFx (Combat VFX)', '4. PixelFx Combat Effects')}
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              {pixelFxEffectNames.map((effect) => (
                <Button
                  key={effect}
                  variant={selectedEffect === effect ? 'contained' : 'outlined'}
                  aria-pressed={selectedEffect === effect}
                  disabled={status !== 'ready'}
                  onClick={() => playEffect(effect)}
                  sx={{ minHeight: 44, textTransform: 'none' }}
                >
                  {pixelFxEffects[effect].label}
                </Button>
              ))}
            </Stack>
          </CardContent>
        </Card>

        {/* 16 Pixel Art Icons Showcase */}
        <Card component="section" aria-labelledby="icons-showcase-title">
          <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
            <Typography id="icons-showcase-title" component="h2" variant="h2" sx={{ fontSize: '1.15rem', mb: 1.5, fontWeight: 700 }}>
              {t('Phụ kiện, Trang bị & Tài nguyên 32x32 chuẩn (CC0)', 'Tactical Items & Resource Icons (32x32 CC0)')}
            </Typography>
            <Grid container spacing={1.5}>
              {Object.entries(hudIcons).map(([key, item]) => (
                <Grid item xs={6} sm={4} md={3} key={key}>
                  <Card variant="outlined" sx={{ bgcolor: '#0f172a', borderColor: '#334155' }}>
                    <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 }, display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Box
                        component="img"
                        src={item.url}
                        alt={item.label}
                        sx={{ width: 32, height: 32, imageRendering: 'pixelated' }}
                      />
                      <Typography variant="body2" sx={{ color: '#f8fafc', fontWeight: 600, fontSize: '0.82rem' }}>
                        {item.label}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </CardContent>
        </Card>

        {/* Reference Sheets */}
        <Box component="section" aria-labelledby="asset-samples-title">
          <Typography id="asset-samples-title" component="h2" variant="h2" sx={{ fontSize: '1.25rem', mb: 1.5, fontWeight: 700 }}>
            {t('Mẫu sprite sheet gốc của Undead & Thành lũy', 'Original Undead & Architecture Sheets')}
          </Typography>
          <Stack spacing={2}>
            <Card component="figure" sx={{ m: 0 }}>
              <Box
                component="img"
                src={staticArtSamples.undead.url}
                alt={t(
                  'Bảng sprite Zombie và Skeleton của Reemax CC0.',
                  'Reemax Zombie and Skeleton CC0 sprite sheet.',
                )}
                sx={{
                  display: 'block',
                  width: '100%',
                  maxHeight: 280,
                  objectFit: 'contain',
                  bgcolor: '#111318',
                  imageRendering: 'pixelated',
                }}
              />
              <CardContent component="figcaption">
                <Typography variant="body2" color="text.secondary">
                  {t(
                    'Reemax (CC0). Đã trích xuất chuỗi hoạt ảnh bước đi 32x64 cho Zombie và Skeleton tuần tra nghĩa địa.',
                    'Reemax (CC0). 32x64 walking animation sequences extracted for Graveyard Zombie and Skeleton patrols.',
                  )}
                </Typography>
              </CardContent>
            </Card>

            <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
              {staticArtSamples.castle.map((sheet, index) => (
                <Card
                  component="figure"
                  key={sheet.url}
                  sx={{ m: 0, flex: '1 1 220px', minWidth: 0 }}
                >
                  <Box
                    component="img"
                    src={sheet.url}
                    alt={t(`Bảng gạch thành trì ${index + 1}`, `Castle tileset sheet ${index + 1}`)}
                    sx={{
                      display: 'block',
                      width: '100%',
                      height: { xs: 200, sm: 240 },
                      objectFit: 'contain',
                      bgcolor: '#111318',
                      imageRendering: 'pixelated',
                    }}
                  />
                  <CardContent component="figcaption">
                    <Typography variant="body2" color="text.secondary">
                      {t(`Bảng thành trì ${index + 1} - rubberduck, CC0`, `Castle sheet ${index + 1} - rubberduck, CC0`)}
                    </Typography>
                  </CardContent>
                </Card>
              ))}
            </Stack>
          </Stack>
        </Box>

        {/* License Provenance Credits */}
        <Card component="section" aria-labelledby="prototype-credits-title">
          <CardContent>
            <Typography id="prototype-credits-title" component="h2" variant="h2" sx={{ fontSize: '1.15rem', mb: 1.5, fontWeight: 700 }}>
              {t('Nguồn gốc và ghi nhận giấy phép (Asset Provenance & Licenses)', 'Sources and License Credits')}
            </Typography>
            <Stack spacing={1}>
              <Typography variant="body2">
                <strong>{t('Nhân vật & Quái vật (Characters & Boss):', 'Characters & Boss:')}</strong>{' '}
                <a href="https://opengameart.org/content/simple-knight" target="_blank" rel="noreferrer">
                  Simple Knight (Tank)
                </a>,{' '}
                <a href="https://opengameart.org/content/animated-rogue" target="_blank" rel="noreferrer">
                  Animated Rogue (Ranger)
                </a>,{' '}
                <a href="https://opengameart.org/content/animated-minotaur" target="_blank" rel="noreferrer">
                  Animated Minotaur (Boss)
                </a>,{' '}
                <a href="https://opengameart.org/content/forest-monsters" target="_blank" rel="noreferrer">
                  Forest Monsters
                </a>{' '}
                by Calciumtrice (CC-BY 3.0).{' '}
                <a href="https://luizmelo.itch.io/martial-hero" target="_blank" rel="noreferrer">
                  Martial Hero (Warrior)
                </a>{' '}
                by LuizMelo (CC0).{' '}
                <a href="https://opengameart.org/content/zombie-and-skeleton-32x48" target="_blank" rel="noreferrer">
                  Zombie & Skeleton
                </a>{' '}
                by Reemax (CC0).{' '}
                <a href="https://opengameart.org/content/2d-slime-animated" target="_blank" rel="noreferrer">
                  Dungeon Slime
                </a>{' '}
                by SpinachChicken (CC0).
              </Typography>
              <Typography variant="body2">
                <strong>{t('Bẫy & Công trình (Traps & Castles):', 'Traps & Castles:')}</strong>{' '}
                <a href="https://opengameart.org/content/spike-trap" target="_blank" rel="noreferrer">
                  Spike Trap Animation
                </a>{' '}
                by mr_eze (CC0).{' '}
                <a href="https://opengameart.org/content/pixel-art-castle-tileset" target="_blank" rel="noreferrer">
                  Pixel Art Castle Tileset
                </a>{' '}
                by rubberduck (CC0).
              </Typography>
              <Typography variant="body2">
                <strong>{t('Phụ kiện & Icons 32x32:', 'Item & Resource Icons:')}</strong>{' '}
                <a href="https://opengameart.org/content/496-pixel-art-icons-for-medievalfantasy-rpg" target="_blank" rel="noreferrer">
                  496 RPG Icons
                </a>{' '}
                by gnola14 / 7Soul (CC0).
              </Typography>
              <Typography variant="body2">
                <strong>{t('Nền cảnh quan (Background):', 'Background:')}</strong>{' '}
                <a href="https://opengameart.org/content/parallax-backgrounds" target="_blank" rel="noreferrer">
                  Parallax Backgrounds — Dead Forest
                </a>{' '}
                by Admurin (CC-BY 4.0).
              </Typography>
              <Typography variant="body2">
                <strong>{t('Hiệu ứng chiến đấu (VFX):', 'Combat VFX:')}</strong> PixelFx Studio (MIT).
              </Typography>
              <Box component="details" sx={{ pt: 1 }}>
                <Box component="summary" sx={{ cursor: 'pointer', fontWeight: 700, minHeight: 44, display: 'flex', alignItems: 'center' }}>
                  {t('Xem thông báo bản quyền đầy đủ (MIT / CC-BY notices)', 'View full license notices')}
                </Box>
                <Typography component="pre" variant="caption" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', mt: 1 }}>
                  {pixelFxNotices.license}
                  {'\n\n'}
                  {pixelFxNotices.notice}
                </Typography>
              </Box>
            </Stack>
          </CardContent>
        </Card>
      </Stack>
    </Container>
  );
}
