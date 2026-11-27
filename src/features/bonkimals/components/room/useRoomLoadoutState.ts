import React from 'react';
import {
  loadBonkimalsSettings,
  saveBonkimalsSettings,
  type BonkimalsSettings,
} from '../../lib/bonkimalsSettings';
import { loadKeymap, resetKeymap, saveKeymap, type KeyMap } from '../../lib/bonkimalsKeymap';
import { DEFAULT_PARTY_ROUND_DURATION_SEC } from '../../lib/localWasmMatchRunner';
import { sound } from '../../lib/sound';
import type { HCSocketAccessoryId } from '../../theme';
import type { BMGameMode, BMMapId } from '../../transport/roomSnapshot';
import { getMapsForMode, type HCGameMode, type HCMapId, type HCRoomModeChoice } from '../../types';
import {
  readSavedAccessory,
  readSavedPlushie,
  resolveDefaultMapForMode,
  resolveModeFromRoomCode,
} from './roomPageUtils';

export const DEFAULT_LOCAL_BOT_COUNT = 3;

export interface RoomSocketConfigSync {
  connected: boolean;
  sendUpdateCustomization: (patch: { plushie_type?: string; color?: string; accessory?: string }) => void;
  sendUpdateConfig: (patch: {
    mode?: BMGameMode;
    map_id?: BMMapId;
    team_mode?: boolean;
    round_duration_seconds?: number;
  }) => void;
  sendSelectTeam: (teamId: number | null) => void;
  sendConfigureBots: (count: number, difficulty: string) => void;
}

export function useRoomLoadoutState(roomCode: string, isLocalBotRoom: boolean) {
  const [settings, setSettings] = React.useState<BonkimalsSettings>(loadBonkimalsSettings);
  const [keymap, setKeymap] = React.useState<KeyMap>(loadKeymap);
  const [selectedPlushieId, setSelectedPlushieId] = React.useState<string>(readSavedPlushie);
  const [selectedColor, setSelectedColor] = React.useState<string | null>(() => {
    try { return localStorage.getItem('bonkimals_plushie_color'); } catch { return null; }
  });
  const [selectedAccessory, setSelectedAccessory] = React.useState<HCSocketAccessoryId>(readSavedAccessory);
  const [selectedLobbyMode, setSelectedLobbyMode] = React.useState<HCRoomModeChoice>(() =>
    resolveModeFromRoomCode(roomCode),
  );
  const [selectedMapId, setSelectedMapId] = React.useState<HCMapId>(() =>
    resolveDefaultMapForMode(resolveModeFromRoomCode(roomCode)),
  );
  const [teamMode, setTeamMode] = React.useState(false);
  const [myTeamId, setMyTeamId] = React.useState<number | null>(0);
  const [botCount, setBotCount] = React.useState(() => (isLocalBotRoom ? DEFAULT_LOCAL_BOT_COUNT : 0));
  const [botDifficulty, setBotDifficulty] = React.useState('normal');
  const [maxRounds, setMaxRounds] = React.useState<number>(3);
  const [roundDurationSec, setRoundDurationSec] = React.useState<number>(DEFAULT_PARTY_ROUND_DURATION_SEC);
  const [chaosEnabled, setChaosEnabled] = React.useState(false);
  const [skillsEnabled, setSkillsEnabled] = React.useState(true);

  const handleSettingsChange = React.useCallback((next: BonkimalsSettings) => {
    setSettings(saveBonkimalsSettings(next));
  }, []);

  const handleKeymapChange = React.useCallback(
    (action: string, key: string) => {
      const normalized = key.trim();
      if (!normalized) return;
      const next = { ...keymap, [action]: normalized };
      setKeymap(next);
      saveKeymap(next);
    },
    [keymap],
  );

  const handleResetKeymap = React.useCallback(() => {
    setKeymap(resetKeymap());
  }, []);

  const createSocketHandlers = (sync: RoomSocketConfigSync) => ({
    handleSelectPlushie: (id: string) => {
      setSelectedPlushieId(id);
      sound.play('click');
      sound.playSpeciesVocal(id, 'happy');
      try { localStorage.setItem('bonkimals_plushie_id', id); } catch { /* ignore */ }
      if (!isLocalBotRoom && sync.connected) sync.sendUpdateCustomization({ plushie_type: id });
    },
    handleSelectColor: (color: string | null) => {
      setSelectedColor(color);
      try {
        if (color) localStorage.setItem('bonkimals_plushie_color', color);
        else localStorage.removeItem('bonkimals_plushie_color');
      } catch { /* ignore */ }
      if (!isLocalBotRoom && sync.connected) sync.sendUpdateCustomization({ color: color ?? '' });
    },
    handleSelectAccessory: (acc: HCSocketAccessoryId) => {
      setSelectedAccessory(acc);
      sound.play('click');
      try { localStorage.setItem('bonkimals_plushie_accessory', acc); } catch { /* ignore */ }
      if (!isLocalBotRoom && sync.connected) sync.sendUpdateCustomization({ accessory: acc });
    },
    handleSelectMode: (mode: HCRoomModeChoice) => {
      setSelectedLobbyMode(mode);
      const sub: HCGameMode = mode === 'party_cup' ? 'plushie_knockout' : mode;
      const validMaps = getMapsForMode(sub);
      const nextMap = validMaps.includes(selectedMapId) ? selectedMapId : (validMaps[0] ?? selectedMapId);
      setSelectedMapId(nextMap);
      const nextTeam = mode === 'gummy_candy_rush' ? true : teamMode;
      setTeamMode(nextTeam);
      try { localStorage.setItem('bonkimals_game_mode', mode); } catch { /* ignore */ }
      if (!isLocalBotRoom && sync.connected) {
        sync.sendUpdateConfig({ mode: mode as BMGameMode, map_id: nextMap as BMMapId, team_mode: nextTeam });
      }
    },
    handleSelectMap: (mapId: HCMapId) => {
      setSelectedMapId(mapId);
      if (!isLocalBotRoom && sync.connected) sync.sendUpdateConfig({ map_id: mapId as BMMapId });
    },
    handleSelectRoundDuration: (sec: number) => {
      setRoundDurationSec(sec);
      if (!isLocalBotRoom && sync.connected) sync.sendUpdateConfig({ round_duration_seconds: sec });
    },
    handleToggleTeamMode: (enabled: boolean) => {
      setTeamMode(enabled);
      if (!isLocalBotRoom && sync.connected) sync.sendUpdateConfig({ team_mode: enabled });
    },
    handleSelectTeam: (tid: number | null) => {
      setMyTeamId(tid);
      if (!isLocalBotRoom && sync.connected) sync.sendSelectTeam(tid);
    },
    handleConfigureBots: (count: number, diff: string) => {
      setBotCount(count);
      setBotDifficulty(diff);
      if (!isLocalBotRoom && sync.connected) sync.sendConfigureBots(count, diff);
    },
  });

  return {
    settings,
    keymap,
    selectedPlushieId,
    selectedColor,
    selectedAccessory,
    selectedLobbyMode,
    setSelectedLobbyMode,
    selectedMapId,
    setSelectedMapId,
    teamMode,
    setTeamMode,
    myTeamId,
    setMyTeamId,
    botCount,
    setBotCount,
    botDifficulty,
    setBotDifficulty,
    maxRounds,
    setMaxRounds,
    roundDurationSec,
    chaosEnabled,
    setChaosEnabled,
    skillsEnabled,
    setSkillsEnabled,
    handleSettingsChange,
    handleKeymapChange,
    handleResetKeymap,
    createSocketHandlers,
  };
}
