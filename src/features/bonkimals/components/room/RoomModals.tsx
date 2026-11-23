import React from 'react';
import { ConfirmDialog } from '@/components/ui';
import { PauseSettingsModal } from '../PauseSettingsModal';
import { RemapButtons } from '../RemapButtons';
import { BonkimalsTutorialModal } from '../BonkimalsTutorialModal';
import type { BonkimalsSettings } from '../../lib/bonkimalsSettings';
import type { KeyMap } from '../../lib/bonkimalsKeymap';

export interface RoomModalsProps {
  vi: boolean;
  inActiveMatch: boolean;
  busy: string | null;
  muted: boolean;
  reducedMotion: boolean;
  settings: BonkimalsSettings;
  keymap: KeyMap;
  confirmLeave: boolean;
  pauseOpen: boolean;
  keymapOpen: boolean;
  tutorialOpen: boolean;
  onCloseConfirmLeave: () => void;
  onConfirmLeave: () => void;
  onClosePause: () => void;
  onToggleMute: () => void;
  onSettingsChange: (next: BonkimalsSettings) => void;
  onOpenTutorialFromPause: () => void;
  onOpenLeaveFromPause: () => void;
  onOpenRemap: () => void;
  onCloseRemap: () => void;
  onKeymapChange: (action: string, key: string) => void;
  onResetKeymap: () => void;
  onCloseTutorial: () => void;
}

export function RoomModals({
  vi,
  inActiveMatch,
  busy,
  muted,
  reducedMotion,
  settings,
  keymap,
  confirmLeave,
  pauseOpen,
  keymapOpen,
  tutorialOpen,
  onCloseConfirmLeave,
  onConfirmLeave,
  onClosePause,
  onToggleMute,
  onSettingsChange,
  onOpenTutorialFromPause,
  onOpenLeaveFromPause,
  onOpenRemap,
  onCloseRemap,
  onKeymapChange,
  onResetKeymap,
  onCloseTutorial,
}: RoomModalsProps): React.JSX.Element {
  return (
    <>
      <ConfirmDialog
        open={confirmLeave}
        onClose={onCloseConfirmLeave}
        onConfirm={onConfirmLeave}
        destructive
        loading={busy === 'leave'}
        title={vi ? 'Rời phòng?' : 'Leave room?'}
        description={
          inActiveMatch
            ? (vi ? 'Bạn đang ở trong trận. Nếu rời đi, kết quả hiệp này sẽ không được lưu.' : 'Match is in progress. Leaving now will forfeit this round.')
            : (vi ? 'Bạn có chắc muốn rời khỏi phòng này không?' : 'Are you sure you want to leave this room?')
        }
        cancelLabel={vi ? 'Ở lại' : 'Stay'}
        confirmLabel={vi ? 'Rời phòng' : 'Leave'}
      />

      <PauseSettingsModal
        open={pauseOpen}
        vi={vi}
        muted={muted}
        settings={settings}
        onResume={onClosePause}
        onToggleMute={onToggleMute}
        onSettingsChange={onSettingsChange}
        onOpenTutorial={onOpenTutorialFromPause}
        onLeaveRoom={onOpenLeaveFromPause}
        onOpenRemap={onOpenRemap}
      />

      <RemapButtons
        open={keymapOpen}
        vi={vi}
        settings={settings}
        keymap={keymap}
        onClose={onCloseRemap}
        onKeymapChange={onKeymapChange}
        onResetKeymap={onResetKeymap}
      />

      <BonkimalsTutorialModal
        open={tutorialOpen}
        vi={vi}
        reducedMotion={reducedMotion}
        onClose={onCloseTutorial}
      />
    </>
  );
}
