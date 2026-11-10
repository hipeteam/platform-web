import { useState } from 'react';
import {
  ArrowBack as ArrowBackIcon,
  Build as BuildIcon,
  Flag as FlagIcon,
  Healing as HealingIcon,
  SportsMma as AttackIcon,
} from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Divider,
  Stack,
  Typography,
} from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

import { useLanguage } from '@/lib/language-context';
import {
  pixelFxEffectNames,
  pixelFxEffects,
  type PixelFxEffectName,
} from '@/features/faction-survival-art-prototype/art-prototype-assets';
import { HudVfxCueCanvas } from './HudVfxCueCanvas';
import { hudVfxEventBus, type HudVfxStatus } from './hud-vfx-event-bus';

interface HudPlaceholderBarProps {
  label: string;
}

function HudPlaceholderBar({ label }: HudPlaceholderBarProps) {
  const { t } = useLanguage();

  return (
    <Box
      role="img"
      aria-label={t(`${label}: chưa có dữ liệu`, `${label}: unavailable`)}
    >
      <Stack direction="row" justifyContent="space-between" spacing={1} sx={{ mb: 0.5 }}>
        <Typography variant="caption" sx={{ fontWeight: 700, letterSpacing: 0.5 }}>
          {label}
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
          —
        </Typography>
      </Stack>
      <Box
        aria-hidden="true"
        sx={{
          height: 10,
          borderRadius: 5,
          border: '1px solid',
          borderColor: 'divider',
          backgroundColor: 'action.hover',
        }}
      />
    </Box>
  );
}

interface TeamPanelProps {
  faction: 'BLUE' | 'RED';
}

function TeamPanel({ faction }: TeamPanelProps) {
  const { t } = useLanguage();
  const isBlue = faction === 'BLUE';
  const accent = isBlue ? '#67c9e6' : '#f18a78';

  return (
    <Card
      component="section"
      aria-labelledby={`${faction.toLowerCase()}-team-title`}
      sx={{
        height: '100%',
        borderTop: `3px solid ${accent}`,
      }}
    >
      <CardContent>
        <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
          <Typography
            id={`${faction.toLowerCase()}-team-title`}
            component="h2"
            variant="h2"
            sx={{ fontSize: '1rem', fontWeight: 800, letterSpacing: 1 }}
          >
            {isBlue ? t('ĐỘI BLUE', 'BLUE FACTION') : t('ĐỘI RED', 'RED FACTION')}
          </Typography>
          <Chip
            label={t('Điểm —', 'Score —')}
            size="small"
            sx={{ backgroundColor: '#252a33', color: '#ffffff', fontWeight: 700 }}
          />
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1, mb: 2 }}>
          {t('Danh sách người chơi chưa có', 'Player roster unavailable')}
        </Typography>
        <Stack spacing={1.5}>
          <HudPlaceholderBar label={t('Pháo đài', 'Castle')} />
          <HudPlaceholderBar label={t('Cờ', 'Flag')} />
        </Stack>
      </CardContent>
    </Card>
  );
}

interface ObjectivePlaceholderProps {
  label: string;
  detail: string;
}

function ObjectivePlaceholder({ label, detail }: ObjectivePlaceholderProps) {
  return (
    <Box
      sx={{
        p: 1.5,
        borderRadius: 1,
        border: '1px solid',
        borderColor: 'divider',
        backgroundColor: 'rgba(255,255,255,0.025)',
      }}
    >
      <Typography component="p" variant="subtitle2" sx={{ fontWeight: 800, m: 0 }}>{label}</Typography>
      <Typography variant="body2" color="text.secondary">{detail}</Typography>
    </Box>
  );
}

export function HudPrototypePage() {
  const { t } = useLanguage();
  const [vfxStatus, setVfxStatus] = useState<HudVfxStatus>('loading');
  const [selectedEffect, setSelectedEffect] = useState<PixelFxEffectName | null>(null);
  const disabledActions = [
    { label: t('Tấn công', 'Attack'), icon: <AttackIcon /> },
    { label: t('Chữa trị', 'Cure'), icon: <HealingIcon /> },
    { label: t('Sửa chữa', 'Repair'), icon: <BuildIcon /> },
    { label: t('Tương tác cờ', 'Flag action'), icon: <FlagIcon /> },
  ];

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
          to="/__prototypes/faction-survival-art"
          startIcon={<ArrowBackIcon />}
          sx={{ minHeight: 44, fontWeight: 700, textTransform: 'none' }}
        >
          {t('Quay lại nghiên cứu hình ảnh', 'Back to art study')}
        </Button>
        <Button
          component={RouterLink}
          to="/__prototypes/faction-survival-map"
          variant="outlined"
          sx={{ minHeight: 44, fontWeight: 700, textTransform: 'none' }}
        >
          {t('Mở blockout bản đồ', 'Open map blockout')}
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
              label={t('Nghiên cứu HUD', 'HUD study')}
              size="small"
              sx={{ backgroundColor: '#dbeafe', color: '#1e3a8a', fontWeight: 700 }}
            />
          </Stack>
          <Typography color="text.secondary">
            {t(
              'Nghiên cứu bố cục HUD tĩnh để đánh giá thứ bậc thông tin và khả năng đọc trên màn hình nhỏ.',
              'A static HUD layout study for information hierarchy and small-screen readability.',
            )}
          </Typography>
        </Box>

        <Alert severity="info" sx={{ '& .MuiAlert-message': { color: 'text.primary' } }}>
          {t(
            'Đây chỉ là placeholder giao diện: không có trận đấu hoặc kết nối máy chủ. Dấu “—” nghĩa là dữ liệu chưa có; không biểu thị 0 hay trạng thái gameplay. Các nút hành động bị vô hiệu hóa.',
            'Visual placeholder only: no match or server connection exists. “—” means data is unavailable; it does not mean zero or a gameplay state. Action buttons are disabled.',
          )}
        </Alert>

        <Card component="section" aria-label={t('Bản xem trước HUD tĩnh', 'Static HUD preview')}>
          <CardContent sx={{ p: { xs: 1.5, sm: 2.5 } }}>
            <Stack spacing={2}>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                justifyContent="space-between"
                alignItems={{ xs: 'flex-start', sm: 'center' }}
                spacing={1}
                sx={{
                  p: 1.5,
                  borderRadius: 1,
                  backgroundColor: '#171c24',
                  border: '1px solid',
                  borderColor: 'divider',
                }}
              >
                <Box>
                  <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 800 }}>
                    {t('TRẬN ĐẤU', 'MATCH')}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {t('Phòng —', 'Room —')}
                  </Typography>
                </Box>
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                  <Chip
                    label={t('Chưa kết nối', 'Not connected')}
                    size="small"
                    variant="outlined"
                    color="default"
                  />
                  <Chip
                    label={t('Thời gian —', 'Time —')}
                    size="small"
                    sx={{ backgroundColor: '#252a33', color: '#ffffff', fontWeight: 700 }}
                  />
                </Stack>
              </Stack>

              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', md: '1fr 1.05fr 1fr' },
                  gap: 1.5,
                  alignItems: 'stretch',
                }}
              >
                <TeamPanel faction="BLUE" />

                <Card
                  component="section"
                  aria-labelledby="player-status-title"
                  sx={{ height: '100%', backgroundColor: 'rgba(255,255,255,0.025)' }}
                >
                  <CardContent>
                    <Typography id="player-status-title" component="h2" variant="h2" sx={{ fontSize: '1rem', fontWeight: 800 }}>
                      {t('TRẠNG THÁI NGƯỜI CHƠI', 'PLAYER STATUS')}
                    </Typography>
                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ my: 1.5 }}>
                      <Chip label={t('Phe —', 'Faction —')} size="small" variant="outlined" />
                      <Chip label={t('Lớp —', 'Class —')} size="small" variant="outlined" />
                    </Stack>
                    <Stack spacing={1.5}>
                      <HudPlaceholderBar label="HP" />
                      <HudPlaceholderBar label={t('Nhiễm bệnh', 'Infection')} />
                    </Stack>
                    <Divider sx={{ my: 2 }} />
                    <Typography component="h3" variant="subtitle2" sx={{ fontWeight: 800, mb: 1 }}>
                      {t('MỤC TIÊU', 'OBJECTIVES')}
                    </Typography>
                    <Stack spacing={1}>
                      <ObjectivePlaceholder
                        label={t('Cổng đối phương', 'Opposing gate')}
                        detail={t('Trạng thái chưa có', 'State unavailable')}
                      />
                      <ObjectivePlaceholder
                        label={t('Cờ đối phương', 'Opposing flag')}
                        detail={t('Trạng thái chưa có', 'State unavailable')}
                      />
                    </Stack>
                  </CardContent>
                </Card>

                <TeamPanel faction="RED" />
              </Box>

              <Card component="section" aria-labelledby="resources-title" variant="outlined">
                <CardContent sx={{ py: '12px !important' }}>
                  <Typography id="resources-title" component="h2" variant="subtitle2" sx={{ fontWeight: 800, mb: 1 }}>
                    {t('TÀI NGUYÊN TRONG TRẬN', 'MATCH RESOURCES')}
                  </Typography>
                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                    {['Gold', 'Material', t('Vật phẩm chữa trị', 'Cure supplies'), 'Biomass'].map((resource) => (
                      <Chip
                        key={resource}
                        label={`${resource} —`}
                        variant="outlined"
                        sx={{ minHeight: 36 }}
                      />
                    ))}
                  </Stack>
                </CardContent>
              </Card>

              <Box component="section" aria-labelledby="actions-title">
                <Typography id="actions-title" component="h2" variant="subtitle2" sx={{ fontWeight: 800, mb: 1 }}>
                  {t('THAO TÁC', 'ACTIONS')}
                </Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  {disabledActions.map(({ label, icon }) => (
                    <Button
                      key={label}
                      disabled
                      variant="outlined"
                      startIcon={icon}
                      sx={{ minHeight: 48, minWidth: { xs: 'calc(50% - 4px)', sm: 132 }, textTransform: 'none' }}
                    >
                      {label}
                    </Button>
                  ))}
                </Stack>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                  {t('Thao tác chỉ được bật khi có trận và trạng thái có thẩm quyền.', 'Actions can only be enabled when an authoritative match state exists.')}
                </Typography>
              </Box>

              <Card component="section" aria-labelledby="vfx-study-title" variant="outlined">
                <CardContent>
                  <Typography id="vfx-study-title" component="h2" variant="subtitle2" sx={{ fontWeight: 800, mb: 1 }}>
                    {t('NGHIÊN CỨU CUE VFX', 'VFX CUE STUDY')}
                  </Typography>
                  <Typography id="hud-vfx-study-description" variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                    {t(
                      'Các hiệu ứng bên dưới được bấm thử thủ công. Chúng không được kích hoạt bởi gameplay và không xác nhận sát thương, chữa trị, nhiễm bệnh hay phá cổng.',
                      'Effects below are triggered manually. They are not driven by gameplay and do not confirm damage, healing, infection, or gate damage.',
                    )}
                  </Typography>
                  {vfxStatus === 'error' ? (
                    <Alert severity="error" sx={{ mb: 1.5 }}>
                      {t('Không tải được một số hiệu ứng thử nghiệm.', 'Some visual study effects could not be loaded.')}
                    </Alert>
                  ) : (
                    <Alert severity="info" sx={{ mb: 1.5 }}>
                      {vfxStatus === 'ready'
                        ? t('Bản xem trước cue đã sẵn sàng; đây không phải sự kiện trận đấu.', 'Cue preview ready; these are not match events.')
                        : t('Đang tải bản xem trước hiệu ứng...', 'Loading visual cue preview...')}
                    </Alert>
                  )}
                  <HudVfxCueCanvas onStatusChange={setVfxStatus} />
                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 1.5 }}>
                    {pixelFxEffectNames.map((effectName) => {
                      const effectLabel = pixelFxEffects[effectName].label;
                      return (
                        <Button
                          key={effectName}
                          variant={selectedEffect === effectName ? 'contained' : 'outlined'}
                          aria-pressed={selectedEffect === effectName}
                          disabled={vfxStatus !== 'ready'}
                          onClick={() => {
                            setSelectedEffect(effectName);
                            hudVfxEventBus.publish({ type: 'play', effect: effectName });
                          }}
                          sx={{ minHeight: 48, textTransform: 'none' }}
                        >
                          {t(`Xem ${effectLabel}`, `Preview ${effectLabel}`)}
                        </Button>
                      );
                    })}
                  </Stack>
                </CardContent>
              </Card>
            </Stack>
          </CardContent>
        </Card>
      </Stack>
    </Container>
  );
}
