import React from 'react';
import { Box, Button, CircularProgress, Paper, Stack, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { StageErrorBoundary } from '../StageErrorBoundary';
import { ARENA_SIZE_SCALES, type BonkimalsSettings } from '../../lib/bonkimalsSettings';
import type { HCPlushieAccessory, HCSocketAccessoryId } from '../../theme';
import { BonkimalsDiorama3D, type LiveRenderFrame } from '../../three/BonkimalsDiorama3D';
import type { PlushieMeshStyle } from '../../three/plushie3DBuilder';
import type { HCGameMode, HCMapId } from '../../types';

export interface LobbyLineupPlayer {
  id: string;
  name: string;
  plushieId: string;
  color: string | null;
  accessory: HCPlushieAccessory | 'bowtie';
  isHost?: boolean;
  isReady?: boolean;
  isBot?: boolean;
  isMe?: boolean;
}

export interface PodiumWinnerEntry {
  id: string;
  name: string;
  plushieId: string;
  color?: string | null;
  accessory?: HCPlushieAccessory | 'bowtie';
  rank: number;
  crowns: number;
  score: number;
  isMe?: boolean;
}

export interface RoomStageLayerProps {
  vi: boolean;
  arenaContainerRef: React.RefObject<HTMLDivElement>;
  use3DStage: boolean;
  stageReady: boolean;
  inActiveMatch: boolean;
  matchFinished?: boolean;
  renderMode: PlushieMeshStyle;
  selectedPlushieId: string;
  selectedColor: string | null;
  selectedAccessory: HCSocketAccessoryId;
  stageMode: HCGameMode;
  selectedMapId: HCMapId;
  lobbyPlayers?: LobbyLineupPlayer[];
  podiumWinners?: PodiumWinnerEntry[];
  liveFrameRef: React.MutableRefObject<LiveRenderFrame | null>;
  cameraYawRef: React.MutableRefObject<number>;
  settings: BonkimalsSettings;
  paused: boolean;
  spectateTargetId: string | null;
  pillSx: Record<string, unknown>;
  stageError?: string | null;
  onStageReady: () => void;
  onWebglError: (reason: string) => void;
  onRetryWebgl?: () => void;
}

export function RoomStageLayer({
  vi,
  arenaContainerRef,
  use3DStage,
  stageReady,
  inActiveMatch,
  matchFinished = false,
  renderMode,
  selectedPlushieId,
  selectedColor,
  selectedAccessory,
  stageMode,
  selectedMapId,
  lobbyPlayers,
  podiumWinners,
  liveFrameRef,
  cameraYawRef,
  settings,
  paused,
  spectateTargetId,
  pillSx,
  stageError,
  onStageReady,
  onWebglError,
  onRetryWebgl,
}: RoomStageLayerProps): React.JSX.Element {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const dioramaMode = matchFinished ? 'podium' : inActiveMatch ? 'match' : 'lobby';

  const webglFallbackCard = (
    <Box
      data-testid="bonkimals-webgl-fallback-banner"
      role="alert"
      sx={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        px: 2,
        bgcolor: isDark ? '#070b14' : '#f1f5f9',
      }}
    >
      <Paper
        elevation={0}
        sx={{
          p: 3,
          maxWidth: 420,
          width: '100%',
          borderRadius: 3,
          textAlign: 'center',
          border: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Stack spacing={1.5} alignItems="center">
          <Typography variant="h6" sx={{ fontWeight: 900 }}>
            {vi ? 'Không thể khởi tạo sân đấu 3D' : 'Unable to initialize 3D Arena'}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {stageError
              ? (vi
                  ? `Lỗi WebGL: ${stageError}. Vui lòng kiểm tra tăng tốc phần cứng và thử tải lại.`
                  : `WebGL error: ${stageError}. Please check hardware acceleration and retry.`)
              : (vi
                  ? 'Trình duyệt hiện chưa bật WebGL 3D. Bật tăng tốc phần cứng để tham gia đấu trường.'
                  : 'WebGL 3D is unavailable in this browser. Enable hardware acceleration to play.')}
          </Typography>
          {onRetryWebgl && (
            <Button
              variant="contained"
              size="small"
              onClick={onRetryWebgl}
              sx={{ borderRadius: '999px', fontWeight: 800, px: 2.5 }}
            >
              {vi ? 'Thử lại sân 3D' : 'Retry 3D Stage'}
            </Button>
          )}
        </Stack>
      </Paper>
    </Box>
  );

  return (
    <Box ref={arenaContainerRef} sx={{ position: 'absolute', inset: 0, zIndex: 0 }}>
      {use3DStage ? (
        <StageErrorBoundary fallback={webglFallbackCard} onError={(err) => onWebglError(err.message)}>
          <BonkimalsDiorama3D
            mode={dioramaMode}
            meshStyle={renderMode}
            plushieId={selectedPlushieId}
            customColor={selectedColor}
            accessory={selectedAccessory}
            gameMode={stageMode}
            mapId={selectedMapId}
            lobbyPlayers={lobbyPlayers}
            podiumWinners={podiumWinners}
            renderFrameRef={liveFrameRef}
            cameraYawRef={cameraYawRef}
            cameraSensitivity={settings.cameraSensitivity}
            graphicsQuality={settings.graphicsQuality}
            targetFps={settings.fpsLimit}
            arenaScale={ARENA_SIZE_SCALES[settings.arenaSize]}
            paused={paused}
            spectateTargetId={spectateTargetId}
            onStageReady={onStageReady}
            onWebglError={onWebglError}
          />
        </StageErrorBoundary>
      ) : (
        webglFallbackCard
      )}

      {use3DStage && !stageReady && (
        <Box
          data-testid="bonkimals-stage-loading"
          sx={{
            position: 'absolute',
            inset: 0,
            zIndex: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
            bgcolor: isDark ? 'rgba(7, 11, 20, 0.45)' : 'rgba(241, 245, 249, 0.45)',
            backdropFilter: 'blur(4px)',
          }}
        >
          <Paper elevation={0} sx={{ ...pillSx, px: 2.2, py: 1.1, display: 'flex', alignItems: 'center', gap: 1.25 }}>
            <CircularProgress size={20} />
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              {vi ? 'Đang tải sân 3D…' : 'Loading 3D arena…'}
            </Typography>
          </Paper>
        </Box>
      )}
    </Box>
  );
}
