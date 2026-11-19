import React from 'react';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  LinearProgress,
  Paper,
  Slider,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { Check as CheckIcon } from '@mui/icons-material';
import { getPlushieStats } from '../engine/plushieStats';
import {
  PLAYABLE_PLUSHIES,
  PLUSHIES,
  PLUSHIE_COLOR_SWATCHES,
  SOCKET_ACCESSORIES,
  type HCSocketAccessoryId,
} from '../theme';
import { Plushie360Preview3D } from '../three/Plushie360Preview3D';
import type { PlushieMeshStyle } from '../three/plushie3DBuilder';
import { PLUSHIE_SKILLS } from './LobbySettingsPanel';

export interface PlushieRosterModalProps {
  open: boolean;
  vi: boolean;
  meshStyle?: PlushieMeshStyle;
  reducedMotion?: boolean;
  webglSupported?: boolean;
  onClose: () => void;
  onSelectionChange?: (sel: { plushieId: string; color: string | null; accessory: HCSocketAccessoryId }) => void;
}

function readStoredPlushie(): string {
  try {
    const saved = localStorage.getItem('bonkimals_plushie_id')?.trim() ?? '';
    if (PLUSHIES.some((p) => p.id === saved)) return saved;
  } catch { /* ignore */ }
  return PLUSHIES[0].id;
}

function readStoredColor(): string | null {
  try {
    const c = localStorage.getItem('bonkimals_plushie_color');
    return c && c.trim() ? c.trim() : null;
  } catch {
    return null;
  }
}

function readStoredAccessory(): HCSocketAccessoryId {
  try {
    const saved = localStorage.getItem('bonkimals_plushie_accessory')?.trim() ?? 'none';
    if (saved === 'ribbon') return 'bowtie';
    if (SOCKET_ACCESSORIES.some((a) => a.id === saved)) return saved as HCSocketAccessoryId;
  } catch { /* ignore */ }
  return 'none';
}

export function PlushieRosterModal({
  open,
  vi,
  meshStyle = '3d-glb',
  reducedMotion = false,
  webglSupported = true,
  onClose,
  onSelectionChange,
}: PlushieRosterModalProps): React.JSX.Element {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const [plushieId, setPlushieId] = React.useState<string>(readStoredPlushie);
  const [color, setColor] = React.useState<string | null>(readStoredColor);
  const [accessory, setAccessory] = React.useState<HCSocketAccessoryId>(readStoredAccessory);
  const [yawDeg, setYawDeg] = React.useState(24);
  const [pitchDeg, setPitchDeg] = React.useState(8);

  const activePlushie = PLUSHIES.find((p) => p.id === plushieId) ?? PLUSHIES[0];
  const stats = getPlushieStats(plushieId);
  const skill = PLUSHIE_SKILLS[plushieId] ?? PLUSHIE_SKILLS.bo;

  const updateSelection = (nextId: string, nextColor: string | null, nextAcc: HCSocketAccessoryId) => {
    setPlushieId(nextId);
    setColor(nextColor);
    setAccessory(nextAcc);
    try {
      localStorage.setItem('bonkimals_plushie_id', nextId);
      if (nextColor) localStorage.setItem('bonkimals_plushie_color', nextColor);
      else localStorage.removeItem('bonkimals_plushie_color');
      localStorage.setItem('bonkimals_plushie_accessory', nextAcc);
    } catch { /* ignore */ }
    onSelectionChange?.({ plushieId: nextId, color: nextColor, accessory: nextAcc });
  };

  const statRows = [
    { label: vi ? 'Tốc độ' : 'Speed', value: stats.speed },
    { label: vi ? 'Trọng lượng' : 'Weight', value: stats.weight },
    { label: vi ? 'Sức đấm' : 'Power', value: stats.power },
    { label: vi ? 'Tầm với' : 'Reach', value: stats.reach },
  ];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      disablePortal={typeof document === 'undefined'}
      data-testid="bonkimals-roster-modal"
    >
      <DialogTitle sx={{ fontWeight: 900, pb: 1 }}>
        🧸 {vi ? 'Tủ đồ & Chọn Thú Bông (14 loài)' : 'Wardrobe & Plushie Roster (14 species)'}
      </DialogTitle>
      <DialogContent dividers>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '240px 1fr' }, gap: 2.5, alignItems: 'start' }}>
          {/* Left: 360° Turntable + Stats */}
          <Paper
            variant="outlined"
            sx={{ p: 1.5, borderRadius: 3, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}
          >
            {webglSupported ? (
              <Plushie360Preview3D
                plushieId={plushieId}
                customColor={color}
                accessory={accessory}
                meshStyle={meshStyle}
                size={200}
                yawDeg={yawDeg}
                pitchDeg={pitchDeg}
                onYawChange={setYawDeg}
                onPitchChange={setPitchDeg}
                vi={vi}
                reducedMotion={reducedMotion}
              />
            ) : (
              <Box sx={{ width: 200, height: 200, display: 'grid', placeItems: 'center', fontSize: '4rem' }}>
                {activePlushie.emoji}
              </Box>
            )}
            <Slider
              size="small"
              min={0}
              max={359}
              value={yawDeg}
              onChange={(_, v) => setYawDeg(typeof v === 'number' ? v : v[0])}
              aria-label={vi ? 'Xoay 360°' : 'Rotate 360°'}
              sx={{ width: '90%', py: 0.5 }}
            />
            <Typography variant="subtitle1" sx={{ fontWeight: 900 }}>
              {activePlushie.emoji} {activePlushie.name}
            </Typography>
            <Chip
              size="small"
              color="secondary"
              label={`${vi ? skill.viName : skill.name} (${stats.skillCooldownSec}s)`}
              sx={{ fontWeight: 800, fontSize: '0.72rem' }}
            />
            <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center', lineHeight: 1.3 }}>
              {vi ? skill.viDesc : skill.desc}
            </Typography>

            <Stack spacing={0.75} sx={{ width: '100%', mt: 0.5 }}>
              {statRows.map((row) => (
                <Box key={row.label}>
                  <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.2 }}>
                    <Typography variant="caption" sx={{ fontWeight: 700 }}>{row.label}</Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 800 }}>
                      {row.value}/5
                    </Typography>
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={(row.value / 5) * 100}
                    sx={{ height: 6, borderRadius: 999 }}
                  />
                </Box>
              ))}
            </Stack>
          </Paper>

          {/* Right: Plushies + Color Swatches + 5 Accessories */}
          <Stack spacing={2}>
            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1 }}>
                {vi ? 'Chọn thú bông' : 'Choose Plushie'}
              </Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 1 }}>
                {PLAYABLE_PLUSHIES.map((pl) => {
                  const selected = pl.id === plushieId;
                  return (
                    <Box
                      key={pl.id}
                      role="button"
                      tabIndex={0}
                      data-testid={`roster-species-${pl.id}`}
                      aria-pressed={selected}
                      onClick={() => updateSelection(pl.id, color, accessory)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          updateSelection(pl.id, color, accessory);
                        }
                      }}
                      sx={{
                        position: 'relative',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        py: 1,
                        px: 0.5,
                        borderRadius: 2.5,
                        cursor: 'pointer',
                        border: selected ? `2px solid ${theme.palette.primary.main}` : '1px solid rgba(148,163,184,0.28)',
                        bgcolor: selected
                          ? (isDark ? 'rgba(56,189,248,0.16)' : 'rgba(3,105,161,0.1)')
                          : (isDark ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.03)'),
                      }}
                    >
                      {selected && <CheckIcon sx={{ position: 'absolute', top: 4, right: 4, fontSize: 13, color: 'primary.main' }} />}
                      <Typography sx={{ fontSize: '1.5rem', lineHeight: 1.1 }}>{pl.emoji}</Typography>
                      <Typography sx={{ fontSize: '0.78rem', fontWeight: 800, mt: 0.4 }} noWrap>
                        {pl.name}
                      </Typography>
                    </Box>
                  );
                })}
              </Box>
            </Box>

            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1 }}>
                {vi ? 'Màu lông' : 'Fur Color'}
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {PLUSHIE_COLOR_SWATCHES.map((sw) => {
                  const active = color === sw.color;
                  return (
                    <Tooltip key={sw.id} title={vi ? sw.viLabel : sw.label} arrow>
                      <Box
                        role="button"
                        tabIndex={0}
                        aria-label={vi ? sw.viLabel : sw.label}
                        onClick={() => updateSelection(plushieId, sw.color, accessory)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            updateSelection(plushieId, sw.color, accessory);
                          }
                        }}
                        sx={{
                          width: 28,
                          height: 28,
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
            </Box>

            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1 }}>
                {vi ? 'Phụ kiện' : 'Accessories'}
              </Typography>
              <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                {SOCKET_ACCESSORIES.map((acc) => {
                  const active = accessory === acc.id;
                  return (
                    <Chip
                      key={acc.id}
                      label={acc.id === 'none' ? (vi ? 'Không' : 'None') : `${acc.icon} ${vi ? acc.viLabel : acc.label}`}
                      onClick={() => updateSelection(plushieId, color, acc.id)}
                      color={active ? 'primary' : 'default'}
                      variant={active ? 'filled' : 'outlined'}
                      sx={{ fontWeight: 700, cursor: 'pointer' }}
                    />
                  );
                })}
              </Stack>
            </Box>
          </Stack>
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 2.5, py: 1.5 }}>
        <Button variant="contained" onClick={onClose} sx={{ borderRadius: '999px', fontWeight: 800, px: 3 }}>
          {vi ? 'Xong' : 'Done'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
