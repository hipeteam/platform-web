import React from 'react';
import { Box, CircularProgress, Paper, Typography } from '@mui/material';
import { ObliqueArena25D } from '../ObliqueArena25D';
import { StageErrorBoundary } from '../StageErrorBoundary';
import { ARENA_SIZE_SCALES, type BonkimalsSettings } from '../../lib/bonkimalsSettings';
import { normalizeAccessoryForAvatar, type HCSocketAccessoryId } from '../../theme';
import { BonkimalsDiorama3D, type LiveRenderFrame } from '../../three/BonkimalsDiorama3D';
import type { PlushieMeshStyle } from '../../three/plushie3DBuilder';
import type { HCGameMode, HCMapId } from '../../types';

export interface RoomStageLayerProps {
  vi: boolean;
  arenaContainerRef: React.RefObject<HTMLDivElement>;
  use3DStage: boolean;
  stageReady: boolean;
  inActiveMatch: boolean;
  renderMode: PlushieMeshStyle;
  selectedPlushieId: string;
  selectedColor: string | null;
  selectedAccessory: HCSocketAccessoryId;
  stageMode: HCGameMode;
  selectedMapId: HCMapId;
  liveFrameRef: React.MutableRefObject<LiveRenderFrame | null>;
  cameraYawRef: React.MutableRefObject<number>;
  settings: BonkimalsSettings;
  paused: boolean;
  spectateTargetId: string | null;
  pillSx: Record<string, unknown>;
  onStageReady: () => void;
  onWebglError: (reason: string) => void;
}

export function RoomStageLayer({
  vi,
  arenaContainerRef,
  use3DStage,
  stageReady,
  inActiveMatch,
  renderMode,
  selectedPlushieId,
  selectedColor,
  selectedAccessory,
  stageMode,
  selectedMapId,
  liveFrameRef,
  cameraYawRef,
  settings,
  paused,
  spectateTargetId,
  pillSx,
  onStageReady,
  onWebglError,
}: RoomStageLayerProps): React.JSX.Element {
  const fallback25D = (
    <ObliqueArena25D
      mode={inActiveMatch ? 'match' : 'lobby'}
      plushieId={selectedPlushieId}
      customColor={selectedColor}
      accessory={normalizeAccessoryForAvatar(selectedAccessory)}
      gameMode={stageMode}
      renderFrameRef={liveFrameRef}
    />
  );

  return (
    <Box ref={arenaContainerRef} sx={{ position: 'absolute', inset: 0, zIndex: 0 }}>
      {use3DStage ? (
        <StageErrorBoundary fallback={fallback25D} onError={(err) => onWebglError(err.message)}>
          <BonkimalsDiorama3D
            mode={inActiveMatch ? 'match' : 'lobby'}
            meshStyle={renderMode}
            plushieId={selectedPlushieId}
            customColor={selectedColor}
            accessory={selectedAccessory}
            gameMode={stageMode}
            mapId={selectedMapId}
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
        fallback25D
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
            bgcolor: 'rgba(252, 225, 212, 0.45)',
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
