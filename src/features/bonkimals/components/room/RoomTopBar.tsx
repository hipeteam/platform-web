import React from 'react';
import { Alert, Box, Button, IconButton, LinearProgress, Paper, Stack, Tooltip, Typography } from '@mui/material';
import {
  ContentCopy as ContentCopyIcon,
  Layers as LayersIcon,
  Pause as PauseIcon,
  ViewInAr as ViewInArIcon,
  VolumeOff as VolumeOffIcon,
  VolumeUp as VolumeUpIcon,
} from '@mui/icons-material';
import { useLanguage } from '@/lib/language-context';
import type { PlushieMeshStyle } from '../../three/plushie3DBuilder';

export interface RoomTopBarProps {
  vi: boolean;
  roomCode: string;
  inActiveMatch: boolean;
  matchFinished: boolean;
  isLocalBotRoom: boolean;
  socketStatus: string;
  busy: string | null;
  loading: boolean;
  use3DStage: boolean;
  stageError: string | null;
  errorMessage: string | null;
  webglSupported: boolean;
  renderMode: PlushieMeshStyle;
  muted: boolean;
  pillSx: Record<string, unknown>;
  onLeaveClick: () => void;
  onRenderModeChange: (mode: PlushieMeshStyle) => void;
  onOpenTutorial: () => void;
  onToggleMute: () => void;
  onOpenPause: () => void;
}

export function RoomTopBar({
  vi,
  roomCode,
  inActiveMatch,
  matchFinished,
  isLocalBotRoom,
  socketStatus,
  busy,
  loading,
  use3DStage,
  stageError,
  errorMessage,
  webglSupported,
  renderMode,
  muted,
  pillSx,
  onLeaveClick,
  onRenderModeChange,
  onOpenTutorial,
  onToggleMute,
  onOpenPause,
}: RoomTopBarProps): React.JSX.Element {
  const { t } = useLanguage();
  const [copied, setCopied] = React.useState(false);

  return (
    <>
      <Box
        sx={{
          position: 'absolute',
          top: 12,
          left: 12,
          right: 12,
          zIndex: 5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: inActiveMatch ? 'flex-end' : 'space-between',
          gap: 0.75,
          flexWrap: 'wrap',
          pointerEvents: 'none',
        }}
      >
        {!inActiveMatch && (
          <Stack direction="row" spacing={0.75} alignItems="center" sx={{ pointerEvents: 'auto' }}>
            <Button
              size="small"
              variant="contained"
              onClick={onLeaveClick}
              disabled={busy !== null}
              sx={{
                borderRadius: '999px',
                fontWeight: 800,
                minWidth: 0,
                px: { xs: 1.2, sm: 1.6 },
                py: 0.4,
                fontSize: { xs: '0.72rem', sm: '0.82rem' },
              }}
            >
              {vi ? '← Sảnh' : '← Lobby'}
            </Button>
            <Paper elevation={0} sx={{ ...pillSx, px: 1.25, py: 0.3, display: 'flex', alignItems: 'center', gap: 0.4 }}>
              <Typography variant="body2" sx={{ fontWeight: 800, fontSize: { xs: '0.72rem', sm: '0.88rem' } }}>
                {roomCode}
              </Typography>
              <Tooltip title={copied ? t('Đã chép!', 'Copied!') : t('Chép mã phòng', 'Copy code')}>
                <IconButton
                  aria-label={t('Chép mã phòng', 'Copy room code')}
                  onClick={() => {
                    void navigator.clipboard?.writeText(roomCode);
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 1500);
                  }}
                  size="small"
                >
                  <ContentCopyIcon sx={{ fontSize: 14 }} />
                </IconButton>
              </Tooltip>
            </Paper>
          </Stack>
        )}

        <Stack direction="row" spacing={0.5} alignItems="center" sx={{ pointerEvents: 'auto' }}>
          {inActiveMatch && (
            <Paper
              elevation={0}
              data-testid="bonkimals-ping-pill"
              sx={{ ...pillSx, px: 1.1, py: 0.35, display: 'flex', alignItems: 'center', gap: 0.5 }}
            >
              <Box
                sx={{
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  bgcolor: isLocalBotRoom ? '#22c55e' : socketStatus === 'connected' ? '#22c55e' : '#f59e0b',
                }}
              />
              <Typography variant="caption" sx={{ fontWeight: 800, fontSize: '0.7rem', letterSpacing: 0.2 }}>
                {isLocalBotRoom ? 'LOCAL' : socketStatus === 'connected' ? 'ONLINE' : '...'}
              </Typography>
            </Paper>
          )}
          {!inActiveMatch && webglSupported && import.meta.env.DEV && (
            <Paper elevation={0} sx={{ ...pillSx, p: 0.25, display: 'flex', alignItems: 'center' }}>
              <Button
                size="small"
                onClick={() => onRenderModeChange('3d-glb')}
                variant={renderMode === '3d-glb' ? 'contained' : 'text'}
                startIcon={<ViewInArIcon sx={{ fontSize: 14 }} />}
                sx={{ minWidth: 0, py: 0.2, px: { xs: 0.7, sm: 1 }, borderRadius: '999px', fontSize: { xs: '0.66rem', sm: '0.74rem' }, fontWeight: 800, whiteSpace: 'nowrap' }}
              >
                GLB
              </Button>
              <Button
                size="small"
                onClick={() => onRenderModeChange('3d-geo')}
                variant={renderMode === '3d-geo' ? 'contained' : 'text'}
                startIcon={<LayersIcon sx={{ fontSize: 14 }} />}
                sx={{ minWidth: 0, py: 0.2, px: { xs: 0.7, sm: 1 }, borderRadius: '999px', fontSize: { xs: '0.66rem', sm: '0.74rem' }, fontWeight: 800, whiteSpace: 'nowrap' }}
              >
                Geo
              </Button>
            </Paper>
          )}
          {!inActiveMatch && (
            <Button
              data-testid="bonkimals-tutorial-btn"
              size="small"
              variant="outlined"
              onClick={onOpenTutorial}
              sx={{
                ...pillSx,
                minWidth: 0,
                px: { xs: 0.9, sm: 1.25 },
                py: 0.3,
                fontWeight: 800,
                fontSize: { xs: '0.68rem', sm: '0.76rem' },
                whiteSpace: 'nowrap',
              }}
            >
              {vi ? 'Hướng dẫn' : 'Tutorial'}
            </Button>
          )}
          <Paper elevation={0} sx={pillSx}>
            <IconButton aria-label={t('Bật/tắt âm thanh', 'Toggle sound')} onClick={onToggleMute} size="small">
              {muted ? <VolumeOffIcon fontSize="small" /> : <VolumeUpIcon fontSize="small" />}
            </IconButton>
          </Paper>
          {inActiveMatch && !matchFinished && (
            <Paper elevation={0} sx={pillSx}>
              <Tooltip title={vi ? 'Tạm dừng (Esc)' : 'Pause (Esc)'}>
                <IconButton
                  data-testid="bonkimals-pause-btn"
                  aria-label={vi ? 'Tạm dừng' : 'Pause'}
                  onClick={onOpenPause}
                  size="small"
                >
                  <PauseIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Paper>
          )}
        </Stack>
      </Box>

      {loading && <LinearProgress sx={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10 }} />}
      {!use3DStage && (
        <Alert
          severity="warning"
          variant="filled"
          data-testid="bonkimals-webgl-fallback-banner"
          sx={{ position: 'absolute', top: 56, left: '50%', transform: 'translateX(-50%)', zIndex: 10, fontWeight: 700 }}
        >
          {stageError
            ? (vi ? `Không thể hiển thị 3D (${stageError}) — đã chuyển sang chế độ 2.5D.` : `3D stage unavailable (${stageError}) — switched to 2.5D fallback.`)
            : (vi ? 'Trình duyệt không hỗ trợ WebGL — đang chạy chế độ 2.5D.' : 'WebGL unavailable — running 2.5D fallback.')}
        </Alert>
      )}
      {errorMessage && (
        <Alert severity="error" sx={{ position: 'absolute', top: 64, left: '50%', transform: 'translateX(-50%)', zIndex: 10 }}>
          {errorMessage}
        </Alert>
      )}
    </>
  );
}
