import React from 'react';
import { Box, Button, IconButton, Stack, Typography } from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';
import { type LobbyPreset, loadLobbyPresets, saveLobbyPresets } from './lobbySettingsUtils';
import type { HCMapId, HCRoomModeChoice } from '../../types';

export interface LobbyPresetsSectionProps {
  vi: boolean;
  canEdit: boolean;
  selectedLobbyMode: HCRoomModeChoice;
  selectedMapId: HCMapId;
  maxRounds: number;
  teamMode: boolean;
  botCount: number;
  botDifficulty: string;
  skillsEnabled: boolean;
  chaosEnabled: boolean;
  onApplyPreset: (preset: LobbyPreset) => void;
}

export function LobbyPresetsSection({
  vi,
  canEdit,
  selectedLobbyMode,
  selectedMapId,
  maxRounds,
  teamMode,
  botCount,
  botDifficulty,
  skillsEnabled,
  chaosEnabled,
  onApplyPreset,
}: LobbyPresetsSectionProps): React.JSX.Element {
  const [presets, setPresets] = React.useState<LobbyPreset[]>(() => loadLobbyPresets());
  const [activePresetId, setActivePresetId] = React.useState<string | null>(null);
  const [newPresetName, setNewPresetName] = React.useState('');

  const handleSavePreset = () => {
    const name = newPresetName.trim() || `Preset ${presets.length + 1}`;
    if (presets.some((p) => p.name === name)) return;
    const next: LobbyPreset = {
      id: `preset-${Date.now()}`,
      name,
      mode: selectedLobbyMode,
      mapId: selectedMapId,
      maxRounds,
      teamMode,
      botCount,
      botDifficulty,
      skillsEnabled,
      chaosEnabled,
    };
    setPresets((cur) => saveLobbyPresets([...cur, next]));
    setNewPresetName('');
    setActivePresetId(next.id);
  };

  const handleDeletePreset = (id: string) => {
    if (id === 'default') return;
    setPresets((cur) => saveLobbyPresets(cur.filter((p) => p.id !== id)));
    if (activePresetId === id) setActivePresetId(null);
  };

  return (
    <Box>
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 800, display: 'block', mb: 0.4 }}>
        {vi ? 'Bản cài đặt phòng' : 'Lobby Presets'}
      </Typography>
      <Stack direction="row" spacing={0.5} alignItems="center" flexWrap="wrap" useFlexGap>
        <Box sx={{ flex: 1, minWidth: 120 }}>
          <Box
            sx={{
              width: '100%',
              fontSize: '0.7rem',
              px: 0.75,
              py: 0.35,
              borderRadius: '6px',
              border: '1px solid rgba(148,163,184,0.4)',
              bgcolor: 'background.paper',
            }}
          >
            <input
              value={newPresetName}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewPresetName(e.target.value)}
              placeholder={vi ? 'Tên bản cài...' : 'Preset name...'}
            />
          </Box>
        </Box>
        <Button
          size="small"
          variant="outlined"
          disabled={!canEdit}
          onClick={handleSavePreset}
          sx={{ fontWeight: 800, fontSize: '0.68rem', minWidth: 70 }}
        >
          {vi ? 'Lưu' : 'Save'}
        </Button>
      </Stack>
      <Stack direction="row" spacing={0.4} flexWrap="wrap" useFlexGap sx={{ mt: 0.5 }}>
        {presets.map((p) => {
          const active = activePresetId === p.id;
          return (
            <Button
              key={p.id}
              size="small"
              variant={active ? 'contained' : 'outlined'}
              color={active ? 'primary' : 'inherit'}
              disabled={!canEdit}
              onClick={() => {
                onApplyPreset(p);
                setActivePresetId(p.id);
              }}
              sx={{ fontWeight: 800, fontSize: '0.66rem', minWidth: 86, cursor: 'pointer' }}
            >
              {p.name}
              {p.id !== 'default' && (
                <IconButton
                  size="small"
                  sx={{ p: 0.25, ml: 0.25 }}
                  onClick={(e: React.MouseEvent) => {
                    e.stopPropagation();
                    handleDeletePreset(p.id);
                  }}
                >
                  <CloseIcon fontSize="small" />
                </IconButton>
              )}
            </Button>
          );
        })}
      </Stack>
    </Box>
  );
}
