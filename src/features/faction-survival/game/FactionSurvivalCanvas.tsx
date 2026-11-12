import { useEffect, useRef, useState } from 'react';
import { Alert, Box, LinearProgress } from '@mui/material';
import Phaser from 'phaser';

import { useLanguage } from '@/lib/language-context';
import type { ActionType, ActiveSkillId, ControlMode, FsMatchEvent, FsStateSnapshot } from '../types/protocol';
import type { BotPracticeSnapshot } from '../services/faction-survival-bot-match';
import { FactionSurvivalScene } from './FactionSurvivalScene';

interface SkillActivationSignal {
  id: number;
  actionType: ActionType;
  skillId?: ActiveSkillId;
  targetEntityId?: string;
}

interface FactionSurvivalCanvasProps {
  snapshot: FsStateSnapshot;
  practiceObjectiveCapture?: BotPracticeSnapshot['objectiveCapture'] | null;
  playerId: string | null;
  controlMode: ControlMode;
  lastEvent: FsMatchEvent | null;
  skillActivation?: SkillActivationSignal | null;
  selectedTargetPlayerId?: string;
  onSelectTarget?: (targetId: string) => void;
  onSendAction?: (action: {
    actionType: ActionType;
    targetEntityId?: string;
    targetX?: number;
    targetY?: number;
  }) => string | void;
  onSendInput?: (input: { dx: number; dy: number; facing: 'LEFT' | 'RIGHT'; isRunning?: boolean }) => void;
}

export function FactionSurvivalCanvas({
  snapshot,
  practiceObjectiveCapture = null,
  playerId,
  controlMode,
  lastEvent,
  skillActivation,
  selectedTargetPlayerId,
  onSelectTarget,
  onSendAction,
  onSendInput,
}: FactionSurvivalCanvasProps) {
  const { t } = useLanguage();
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<FactionSurvivalScene | null>(null);
  const handledEventRef = useRef<FsMatchEvent | null>(null);
  const latestPropsRef = useRef({
    snapshot,
    practiceObjectiveCapture,
    playerId,
    controlMode,
    lastEvent,
    skillActivation,
    selectedTargetPlayerId,
    onSelectTarget,
    onSendAction,
    onSendInput,
  });
  const [sceneStatus, setSceneStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  latestPropsRef.current = {
    snapshot,
    practiceObjectiveCapture,
    playerId,
    controlMode,
    lastEvent,
    skillActivation,
    selectedTargetPlayerId,
    onSelectTarget,
    onSendAction,
    onSendInput,
  };

  useEffect(() => {
    const parent = containerRef.current;
    if (!parent) return undefined;

    const scene = new FactionSurvivalScene((readyScene) => {
      sceneRef.current = readyScene;
      const current = latestPropsRef.current;
      readyScene.onSendAction = current.onSendAction;
      readyScene.onSelectTarget = current.onSelectTarget;
      readyScene.onSendInput = current.onSendInput;
      readyScene.setControlMode(current.controlMode);
      readyScene.selectedTargetPlayerId = current.selectedTargetPlayerId || '';
      readyScene.setSnapshot(current.snapshot, current.playerId, current.practiceObjectiveCapture);
      if (current.lastEvent) {
        readyScene.handleMatchEvent(current.lastEvent);
        handledEventRef.current = current.lastEvent;
      }
      setSceneStatus('ready');
    }, () => {
      setSceneStatus('error');
    });

    const game = new Phaser.Game({
      type: Phaser.CANVAS,
      width: 1200,
      height: 675,
      parent,
      backgroundColor: '#26343a',
      scene: [scene],
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      render: {
        antialias: false,
        pixelArt: true,
        roundPixels: true,
      },
      disableContextMenu: true,
    });

    return () => {
      sceneRef.current = null;
      game.destroy(true);
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.setSnapshot(snapshot, playerId, practiceObjectiveCapture);
  }, [playerId, practiceObjectiveCapture, snapshot]);

  useEffect(() => {
    sceneRef.current?.setControlMode(controlMode);
  }, [controlMode]);

  useEffect(() => {
    if (!sceneRef.current) return;
    sceneRef.current.onSendAction = onSendAction;
    sceneRef.current.onSelectTarget = onSelectTarget;
    sceneRef.current.onSendInput = onSendInput;
    sceneRef.current.selectedTargetPlayerId = selectedTargetPlayerId || '';
  }, [onSendAction, onSelectTarget, onSendInput, selectedTargetPlayerId]);

  useEffect(() => {
    if (!lastEvent || lastEvent === handledEventRef.current) return;
    sceneRef.current?.handleMatchEvent(lastEvent);
    handledEventRef.current = lastEvent;
  }, [lastEvent]);

  useEffect(() => {
    if (!skillActivation) return;
    sceneRef.current?.playSkillActivation(
      skillActivation.actionType,
      skillActivation.skillId
    );
  }, [skillActivation]);

  return (
    <Box
      className="fs-game-frame"
      role="region"
      aria-label={t(
        'Chiến trường 2D Faction Survival Warfare với người chơi hoạt ảnh, thành trì, nghĩa địa, cờ và vị trí do máy chủ báo cáo',
        'Faction Survival Warfare 2D battlefield with animated players, castles, graveyards, flags, and server-reported match positions'
      )}
      aria-describedby="fs-game-world-description"
      data-testid="faction-survival-game"
      data-scene-status={sceneStatus}
    >
      <Box
        ref={containerRef}
        className="fs-game-frame__canvas"
        sx={{
          '& canvas': {
            display: 'block',
            width: '100% !important',
            height: '100% !important',
            imageRendering: 'pixelated',
          },
        }}
      />
      {sceneStatus === 'loading' && (
        <Box className="fs-game-frame__loading" role="status" aria-live="polite">
          <LinearProgress aria-label={t('Đang tải chiến trường', 'Loading battlefield')} />
        </Box>
      )}
      {sceneStatus === 'error' && (
        <Alert className="fs-game-frame__error" severity="error">
          {t(
            'Không thể tải hình ảnh trò chơi. Hãy tải lại trang để thử lại.',
            'Game art could not be loaded. Refresh the page to try again.'
          )}
        </Alert>
      )}
    </Box>
  );
}
