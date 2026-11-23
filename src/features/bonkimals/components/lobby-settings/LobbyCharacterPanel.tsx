import React from 'react';
import {
  Box,
  Button,
  Chip,
  LinearProgress,
  Paper,
  Slider,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { Check as CheckIcon } from '@mui/icons-material';
import { Plushie360Preview3D } from '../../three/Plushie360Preview3D';
import type { PlushieMeshStyle } from '../../three/plushie3DBuilder';
import {
  PLAYABLE_PLUSHIES,
  PLUSHIES,
  PLUSHIE_COLOR_SWATCHES,
  SOCKET_ACCESSORIES,
  type HCSocketAccessoryId,
} from '../../theme';
import {
  PLUSHIE_SKILLS,
  getPlushieStatBars,
  pickRandomPlushieLoadout,
} from './lobbySettingsUtils';

export interface LobbyCharacterPanelProps {
  vi: boolean;
  panelSx: Record<string, unknown>;
  visibleOnMobile: boolean;
  selectedPlushieId: string;
  selectedColor: string | null;
  selectedAccessory: HCSocketAccessoryId;
  meshStyle: PlushieMeshStyle;
  reducedMotion: boolean;
  onSelectPlushie: (id: string) => void;
  onSelectColor: (color: string | null) => void;
  onSelectAccessory: (acc: HCSocketAccessoryId) => void;
}

export function LobbyCharacterPanel({
  vi,
  panelSx,
  visibleOnMobile,
  selectedPlushieId,
  selectedColor,
  selectedAccessory,
  meshStyle,
  reducedMotion,
  onSelectPlushie,
  onSelectColor,
  onSelectAccessory,
}: LobbyCharacterPanelProps): React.JSX.Element {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [previewYaw, setPreviewYaw] = React.useState(24);
  const [previewPitch, setPreviewPitch] = React.useState(8);

  const activePlushie = PLUSHIES.find((p) => p.id === selectedPlushieId) ?? PLUSHIES[0];
  const activeSkill = PLUSHIE_SKILLS[selectedPlushieId] ?? PLUSHIE_SKILLS.bo;
  const activeStats = getPlushieStatBars(activePlushie.weightClass);

  const handleRandomizePlushie = () => {
    const next = pickRandomPlushieLoadout();
    onSelectPlushie(next.plushieId);
    onSelectColor(next.color);
    onSelectAccessory(next.accessory);
  };

  return (
    <Paper
      elevation={0}
      sx={{
        ...panelSx,
        width: { xs: '100%', md: 304 },
        maxHeight: { xs: '46dvh', md: 'calc(100dvh - 104px)' },
        overflowY: 'auto',
        overflowX: 'hidden',
        p: 1.5,
        pointerEvents: 'auto',
        display: { xs: visibleOnMobile ? 'flex' : 'none', md: 'flex' },
        flexDirection: 'column',
        gap: 1,
      }}
    >
      <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
        <Box data-testid="lobby-plushie-360-preview" sx={{ flexShrink: 0, borderRadius: 2, overflow: 'hidden' }}>
          <Plushie360Preview3D
            plushieId={selectedPlushieId}
            customColor={selectedColor}
            accessory={selectedAccessory}
            meshStyle={meshStyle}
            size={108}
            yawDeg={previewYaw}
            pitchDeg={previewPitch}
            onYawChange={setPreviewYaw}
            onPitchChange={setPreviewPitch}
            vi={vi}
            reducedMotion={reducedMotion}
          />
        </Box>
        <Box sx={{ minWidth: 0, flexGrow: 1 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 900 }} noWrap>
            {activePlushie.emoji} {activePlushie.name}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.25 }}>
            {vi ? activeSkill.viName : activeSkill.name}
          </Typography>
          <Slider
            size="small"
            min={0}
            max={359}
            value={previewYaw}
            onChange={(_, v) => setPreviewYaw(typeof v === 'number' ? v : v[0])}
            aria-label={vi ? 'Xoay 360°' : 'Rotate 360°'}
            sx={{ mt: 0.5, py: 0.5 }}
          />
        </Box>
      </Stack>

      {/* Weight Class Badge + Stat Bars + Randomize Loadout */}
      <Box
        sx={{
          p: 0.85,
          borderRadius: '12px',
          bgcolor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)',
          border: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(148,163,184,0.22)',
        }}
      >
        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={0.5} sx={{ mb: 0.65 }}>
          <Chip
            size="small"
            data-testid="locker-weight-class-badge"
            color={activePlushie.weightClass === 'heavy' ? 'warning' : activePlushie.weightClass === 'light' ? 'info' : 'primary'}
            variant="filled"
            label={vi ? activeStats.labelVi : activeStats.labelEn}
            sx={{ height: 22, fontWeight: 800, fontSize: '0.68rem' }}
          />
          <Button
            type="button"
            size="small"
            variant="outlined"
            data-testid="locker-randomize-plushie-btn"
            onClick={handleRandomizePlushie}
            sx={{
              minHeight: 24,
              py: 0.15,
              px: 0.85,
              borderRadius: '999px',
              fontWeight: 800,
              fontSize: '0.68rem',
              textTransform: 'none',
            }}
          >
            {vi ? '🎲 Ngẫu nhiên' : '🎲 Randomize'}
          </Button>
        </Stack>
        <Stack spacing={0.45}>
          {[
            { key: 'speed', label: vi ? 'Tốc độ' : 'Speed', value: activeStats.speed, color: '#38bdf8' },
            { key: 'stability', label: vi ? 'Kháng đẩy' : 'Stability', value: activeStats.knockbackResist, color: '#f59e0b' },
            { key: 'jump', label: vi ? 'Bật nhảy' : 'Jump', value: activeStats.jump, color: '#22c55e' },
          ].map((stat) => (
            <Box key={stat.key}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="caption" sx={{ fontSize: '0.65rem', fontWeight: 700, color: 'text.secondary' }}>
                  {stat.label}
                </Typography>
                <Typography variant="caption" sx={{ fontSize: '0.65rem', fontWeight: 800 }}>
                  {stat.value}
                </Typography>
              </Stack>
              <LinearProgress
                variant="determinate"
                value={stat.value}
                aria-label={`${stat.label}: ${stat.value}`}
                sx={{
                  height: 5,
                  borderRadius: 999,
                  bgcolor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.1)',
                  '& .MuiLinearProgress-bar': { borderRadius: 999, bgcolor: stat.color },
                }}
              />
            </Box>
          ))}
        </Stack>
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 0.6 }}>
        {PLAYABLE_PLUSHIES.map((pl) => {
          const selected = pl.id === selectedPlushieId;
          return (
            <Box
              key={pl.id}
              role="button"
              tabIndex={0}
              aria-pressed={selected}
              onClick={() => onSelectPlushie(pl.id)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelectPlushie(pl.id); } }}
              sx={{
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                py: 0.55,
                px: 0.25,
                borderRadius: '10px',
                cursor: 'pointer',
                border: selected ? `2px solid ${theme.palette.primary.main}` : '1px solid transparent',
                bgcolor: selected
                  ? (isDark ? 'rgba(56,189,248,0.16)' : 'rgba(3,105,161,0.1)')
                  : (isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)'),
              }}
            >
              {selected && <CheckIcon sx={{ position: 'absolute', top: 2, right: 2, fontSize: 11, color: 'primary.main' }} />}
              <Typography sx={{ fontSize: '1.05rem', lineHeight: 1.1 }}>{pl.emoji}</Typography>
              <Typography sx={{ fontSize: '0.66rem', fontWeight: 700 }} noWrap>{pl.name}</Typography>
            </Box>
          );
        })}
      </Box>

      <Stack direction="row" spacing={0.6} flexWrap="wrap" useFlexGap alignItems="center">
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, mr: 0.5 }}>
          {vi ? 'Màu:' : 'Fur:'}
        </Typography>
        {PLUSHIE_COLOR_SWATCHES.map((sw) => {
          const active = selectedColor === sw.color;
          return (
            <Tooltip key={sw.id} title={vi ? sw.viLabel : sw.label} arrow>
              <Box
                role="button"
                tabIndex={0}
                aria-label={vi ? sw.viLabel : sw.label}
                onClick={() => onSelectColor(sw.color)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelectColor(sw.color); } }}
                sx={{
                  width: 20,
                  height: 20,
                  borderRadius: '50%',
                  cursor: 'pointer',
                  bgcolor: sw.color ?? activePlushie.color,
                  border: active ? '2.5px solid #fff' : '1px solid rgba(148,163,184,0.6)',
                  boxShadow: active ? `0 0 0 2px ${theme.palette.primary.main}` : 'none',
                }}
              />
            </Tooltip>
          );
        })}
      </Stack>

      <Stack direction="row" spacing={0.4} flexWrap="wrap" useFlexGap>
        {SOCKET_ACCESSORIES.map((acc) => {
          const active = selectedAccessory === acc.id;
          return (
            <Chip
              key={acc.id}
              size="small"
              data-testid={`accessory-chip-${acc.id}`}
              label={acc.id === 'none' ? (vi ? 'Không' : 'None') : `${acc.icon} ${vi ? acc.viLabel : acc.label}`}
              onClick={() => onSelectAccessory(acc.id)}
              color={active ? 'primary' : 'default'}
              variant={active ? 'filled' : 'outlined'}
              sx={{ fontWeight: 700, fontSize: '0.68rem', cursor: 'pointer' }}
            />
          );
        })}
      </Stack>
    </Paper>
  );
}
