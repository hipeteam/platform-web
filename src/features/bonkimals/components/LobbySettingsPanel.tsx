import React from 'react';
import {
  Box,
  Button,
  Chip,
  IconButton,
  LinearProgress,
  Paper,
  Slider,
  Stack,
  Switch,
  Tab,
  Tabs,
  Tooltip,
  Typography,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { Check as CheckIcon, Close as CloseIcon, ContentCopy as ContentCopyIcon } from '@mui/icons-material';
import { Plushie360Preview3D } from '../three/Plushie360Preview3D';
import type { PlushieMeshStyle } from '../three/plushie3DBuilder';
import {
  PLAYABLE_PLUSHIES,
  PLUSHIES,
  PLUSHIE_COLOR_SWATCHES,
  SOCKET_ACCESSORIES,
  type HCSocketAccessoryId,
} from '../theme';
import { resolveMapThemePalette } from '../three/arenaThemes';
import { HC_MAPS, HC_MIN_PLAYERS, type HCMapId, type HCRoomModeChoice, type HCRoomPlayer } from '../types';

export const ARENA_MAP_IDS: ReadonlyArray<HCMapId> = [
  'steaming_dimsum_table',
  'floating_ducky_tub',
  'gummy_spring_box',
  'tet_candy_tray',
  'boba_milk_tea_factory',
  'toy_train_station',
  'velvet_valley',
  'sweet_canyon',
  'marshmallow_maze',
  'gummy_plains',
  'cotton_peaks',
  'bouncy_arena',
];

export const ROOM_MODE_OPTIONS: ReadonlyArray<{ id: HCRoomModeChoice; label: string; viLabel: string }> = [
  { id: 'plushie_knockout', label: 'Arena Knockout', viLabel: 'Đấu Trường' },
  { id: 'color_rush', label: 'Color Rush', viLabel: 'Sàn Đổi Màu' },
  { id: 'gummy_candy_rush', label: 'Gummy Candy Rush', viLabel: 'Kẹo Dẻo Rush' },
  { id: 'party_cup', label: 'Party Cup', viLabel: 'Cúp Tiệc Tùng' },
];

export interface PlushieStatBars {
  labelVi: string;
  labelEn: string;
  weight: number;
  speed: number;
  knockbackResist: number;
  jump: number;
}

export function getPlushieStatBars(weightClass?: 'light' | 'medium' | 'heavy'): PlushieStatBars {
  if (weightClass === 'light') {
    return {
      labelVi: 'Hạng Nhẹ',
      labelEn: 'Light Class',
      weight: 45,
      speed: 92,
      knockbackResist: 55,
      jump: 95,
    };
  }
  if (weightClass === 'heavy') {
    return {
      labelVi: 'Hạng Nặng',
      labelEn: 'Heavy Class',
      weight: 95,
      speed: 70,
      knockbackResist: 95,
      jump: 72,
    };
  }
  return {
    labelVi: 'Hạng Vừa',
    labelEn: 'Balanced Class',
    weight: 72,
    speed: 82,
    knockbackResist: 78,
    jump: 84,
  };
}

export function getMapHazardBadge(mapId: string, vi: boolean): string {
  switch (mapId) {
    case 'steaming_dimsum_table':
      return vi ? '💨 Hơi nước đẩy' : '💨 Steam Push';
    case 'floating_ducky_tub':
      return vi ? '🌊 Sóng bập bênh' : '🌊 Rocking Waves';
    case 'slippery_ice_breaker':
    case 'cotton_peaks':
      return vi ? '🧊 Băng trơn' : '🧊 Slippery Ice';
    case 'boba_milk_tea_factory':
      return vi ? '⚙️ Băng chuyền' : '⚙️ Conveyor Belt';
    case 'sweet_canyon':
    case 'marshmallow_maze':
      return vi ? '🍮 Kẹo dính' : '🍮 Sticky Slime';
    case 'bouncy_arena':
    case 'gummy_spring_box':
    case 'sky_trampoline_circus':
      return vi ? '🎈 Đệm bật nảy' : '🎈 Bouncy Pads';
    case 'toy_train_station':
      return vi ? '🚂 Tàu hỏa cản đường' : '🚂 Toy Train Hazard';
    case 'tet_candy_tray':
      return vi ? '🏮 Khay mứt xoay' : '🏮 Spinning Tray';
    case 'gummy_plains':
      return vi ? '🌈 Sàn màu sụp' : '🌈 Color Drop Tiles';
    default:
      return vi ? '⚡ Sàn hỗn chiến' : '⚡ Brawl Arena';
  }
}

export function pickRandomPlushieLoadout(rng: () => number = Math.random): {
  plushieId: string;
  color: string | null;
  accessory: HCSocketAccessoryId;
} {
  const pick = <T,>(items: readonly T[]): T => {
    const raw = rng();
    const clamped = Number.isFinite(raw) ? Math.max(0, Math.min(0.999999, raw)) : 0;
    return items[Math.floor(clamped * items.length)] ?? items[0];
  };
  return {
    plushieId: pick(PLAYABLE_PLUSHIES).id,
    color: pick(PLUSHIE_COLOR_SWATCHES).color,
    accessory: pick(SOCKET_ACCESSORIES).id,
  };
}

export const ROUND_COUNT_OPTIONS: readonly number[] = [3, 5, 6];
export const ROUND_DURATION_OPTIONS: readonly number[] = [60, 90, 120];

export const LOBBY_PRESET_STORAGE_KEY = 'bonkimals_lobby_preset_v1';

export interface LobbyPreset {
  id: string;
  name: string;
  mode: HCRoomModeChoice;
  mapId: HCMapId;
  maxRounds: number;
  teamMode: boolean;
  botCount: number;
  botDifficulty: string;
  skillsEnabled: boolean;
  chaosEnabled: boolean;
}

export const DEFAULT_LOBBY_PRESET: LobbyPreset = {
  id: 'default',
  name: 'Mặc định / Default',
  mode: 'plushie_knockout',
  mapId: 'steaming_dimsum_table',
  maxRounds: 3,
  teamMode: false,
  botCount: 0,
  botDifficulty: 'normal',
  skillsEnabled: true,
  chaosEnabled: true,
};

export const BOT_DIFFICULTY_OPTIONS: ReadonlyArray<{ id: 'chill' | 'normal' | 'chaotic'; label: string; viLabel: string }> = [
  { id: 'chill', label: 'Chill', viLabel: 'Dễ' },
  { id: 'normal', label: 'Normal', viLabel: 'Vừa' },
  { id: 'chaotic', label: 'Chaotic', viLabel: 'Hỗn loạn' },
];

export const PLUSHIE_SKILLS: Record<string, { name: string; viName: string; viDesc: string; desc: string }> = {
  bo: { name: 'Hip Bump', viName: 'Lướt Mông 180°', desc: 'Knocks rivals behind & beside', viDesc: 'Xoay người hất văng đối thủ' },
  miu: { name: 'Quick Pounce', viName: 'Vồ Nhanh', desc: 'Lunges forward fast', viDesc: 'Lao vồ tới phá nhịp đối thủ' },
  mochi: { name: 'Bunny Hop', viName: 'Nhảy Lò Xo', desc: 'Leaps high over traps', viDesc: 'Bật cao vượt bẫy & ô sụp' },
  bep: { name: 'Sonic Quack', viName: 'Quác Sóng Âm', desc: 'Pushes rivals in 360°', viDesc: 'Phát sóng âm đẩy xung quanh' },
  com: { name: 'Puff Shield', viName: 'Lưỡi Kéo / Phồng Má', desc: 'Pulls items or reflects bumps', viDesc: 'Phồng má đẩy hoặc kéo vật phẩm' },
  bong: { name: 'Fluff Roll', viName: 'Cuộn Tròn', desc: 'Rolls fast knocking rivals', viDesc: 'Lăn nhanh hất ngã đối thủ' },
  hatde: { name: 'Tangerine Drop', viName: 'Quýt May Mắn', desc: 'Drops mini candies & peel', viDesc: 'Thả quýt kẹo nhỏ & vỏ trơn' },
  bu: { name: 'Dino Stomp', viName: 'Dậm Rung Sàn', desc: 'Shockwave staggers rivals', viDesc: 'Sóng rung làm đối thủ choáng' },
  bang: { name: 'Ice Slide', viName: 'Trượt Băng', desc: 'Slides forward and bumps rivals', viDesc: 'Lướt tới và hất đối thủ phía trước' },
  suong: { name: 'Snow Puff', viName: 'Bão Tuyết', desc: 'A snowy burst pushes nearby rivals', viDesc: 'Luồng tuyết đẩy lùi đối thủ quanh mình' },
  gai: { name: 'Quill Guard', viName: 'Gai Phòng Thủ', desc: 'A close-range quill burst knocks rivals back', viDesc: 'Gai nỉ bật ra, đẩy lùi đối thủ ở gần' },
  bot: { name: 'Bubble Burst', viName: 'Bong Bóng Bụp', desc: 'A bubble pop launches nearby rivals', viDesc: 'Bong bóng nổ hất đối thủ xung quanh lên' },
  li: { name: 'River Dash', viName: 'Lướt Dòng', desc: 'Dashes forward through rivals', viDesc: 'Lướt nhanh xuyên qua đối thủ phía trước' },
  mai: { name: 'Shell Bash', viName: 'Húc Mai', desc: 'A heavy shell-first burst stuns nearby rivals', viDesc: 'Húc mai mạnh làm đối thủ gần đó choáng' },
};

export function canStartLobbyMatch(
  players: ReadonlyArray<HCRoomPlayer>,
  botCount: number,
  isLocalBotRoom: boolean,
): boolean {
  if (isLocalBotRoom) return true;
  const totalParticipants = players.length + Math.max(0, botCount);
  return (
    totalParticipants >= HC_MIN_PLAYERS &&
    players.every((p) => p.is_host || p.ready || (p as unknown as { is_ready?: boolean }).is_ready)
  );
}

export function buildDisplayRoster(
  players: ReadonlyArray<HCRoomPlayer>,
  botCount: number,
  teamMode: boolean,
): Array<HCRoomPlayer> {
  const result = [...players];
  const existingBots = players.filter((p) => p.is_bot).length;
  const missingBots = Math.max(0, botCount - existingBots);
  for (let i = 0; i < missingBots; i += 1) {
    result.push({
      player_id: `preview-bot-${i + 1}`,
      display_name: `Bot ${existingBots + i + 1}`,
      is_host: false,
      ready: true,
      connected: true,
      is_bot: true,
      team_id: teamMode ? (result.length % 2) : null,
    });
  }
  return result;
}

export interface LobbySettingsPanelProps {
  vi: boolean;
  isHost: boolean;
  isLocalBotRoom: boolean;
  busy: string | null;
  meId: string | null;
  maxPlayers: number;
  players: HCRoomPlayer[];
  myReady: boolean;
  myTeamId: number | null;
  selectedPlushieId: string;
  selectedColor: string | null;
  selectedAccessory: HCSocketAccessoryId;
  selectedLobbyMode: HCRoomModeChoice;
  selectedMapId: HCMapId;
  teamMode: boolean;
  botCount: number;
  botDifficulty: string;
  skillsEnabled: boolean;
  meshStyle: PlushieMeshStyle;
  reducedMotion: boolean;
  mobileTab: 'character' | 'match';
  roomCode?: string;
  maxRounds?: number;
  roundDurationSec?: number;
  chaosEnabled?: boolean;
  onMobileTabChange: (tab: 'character' | 'match') => void;
  onSelectPlushie: (id: string) => void;
  onSelectColor: (color: string | null) => void;
  onSelectAccessory: (acc: HCSocketAccessoryId) => void;
  onSelectMode: (mode: HCRoomModeChoice) => void;
  onSelectMap: (mapId: HCMapId) => void;
  onSelectMaxRounds?: (rounds: number) => void;
  onSelectRoundDuration?: (sec: number) => void;
  onToggleChaos?: (enabled: boolean) => void;
  onToggleTeamMode: (enabled: boolean) => void;
  onSelectTeam: (teamId: number | null) => void;
  onConfigureBots: (count: number, difficulty: string) => void;
  onToggleSkills: (enabled: boolean) => void;
  onStart: () => void;
  onReady: (ready: boolean) => void;
}

export function LobbySettingsPanel(props: LobbySettingsPanelProps): React.JSX.Element {
  const {
    vi, isHost, isLocalBotRoom, busy, meId, maxPlayers, players, myReady, myTeamId,
    selectedPlushieId, selectedColor, selectedAccessory, selectedMapId, selectedLobbyMode,
    teamMode, botCount, botDifficulty, skillsEnabled, meshStyle, reducedMotion,
    mobileTab, roomCode, maxRounds = 3, roundDurationSec = 90, chaosEnabled = true,
    onMobileTabChange, onSelectPlushie, onSelectColor, onSelectAccessory,
    onSelectMap, onSelectMaxRounds, onSelectRoundDuration, onToggleChaos, onToggleTeamMode, onSelectTeam, onConfigureBots,
    onToggleSkills, onStart, onReady, onSelectMode,
  } = props;

  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [previewYaw, setPreviewYaw] = React.useState(24);
  const [previewPitch, setPreviewPitch] = React.useState(8);
  const [copiedCode, setCopiedCode] = React.useState(false);
  const [presets, setPresets] = React.useState<LobbyPreset[]>(() => loadPresets());
  const [activePresetId, setActivePresetId] = React.useState<string | null>(null);
  const [newPresetName, setNewPresetName] = React.useState('');

  function loadPresets(): LobbyPreset[] {
    if (typeof window === 'undefined') return [DEFAULT_LOBBY_PRESET];
    try {
      const raw = localStorage.getItem(LOBBY_PRESET_STORAGE_KEY);
      if (!raw) return [DEFAULT_LOBBY_PRESET];
      const parsed = JSON.parse(raw) as LobbyPreset[];
      return Array.isArray(parsed) && parsed.length ? [DEFAULT_LOBBY_PRESET, ...parsed] : [DEFAULT_LOBBY_PRESET];
    } catch {
      return [DEFAULT_LOBBY_PRESET];
    }
  }

  function savePresets(next: LobbyPreset[]): LobbyPreset[] {
    if (typeof window === 'undefined') return next;
    try {
      localStorage.setItem(LOBBY_PRESET_STORAGE_KEY, JSON.stringify(next.slice(1)));
    } catch {
      // ignore storage errors
    }
    return next;
  }

  function applyPreset(p: LobbyPreset) {
    if (onSelectMode) onSelectMode(p.mode);
    if (onSelectMap) onSelectMap(p.mapId);
    if (onSelectMaxRounds) onSelectMaxRounds(p.maxRounds);
    onToggleTeamMode(p.teamMode);
    onConfigureBots(p.botCount, p.botDifficulty);
    onToggleSkills(p.skillsEnabled);
    if (onToggleChaos) onToggleChaos(p.chaosEnabled);
    setActivePresetId(p.id);
  }

  function handleSavePreset() {
    const name = newPresetName.trim() || `Preset ${presets.length + 1}`;
    const existing = presets.find((p) => p.name === name);
    if (existing) return;
    const next: LobbyPreset = {
      id: `preset-${Date.now()}`,
      name,
      mode: selectedLobbyMode,
      mapId: selectedMapId,
      maxRounds: maxRounds ?? 3,
      teamMode: effectiveTeamMode,
      botCount,
      botDifficulty,
      skillsEnabled,
      chaosEnabled: chaosEnabled ?? true,
    };
    setPresets((cur) => savePresets([...cur, next]));
    setNewPresetName('');
    setActivePresetId(next.id);
  }

  function handleDeletePreset(id: string) {
    if (id === 'default') return;
    setPresets((cur) => {
      const next = cur.filter((p) => p.id !== id);
      return savePresets(next);
    });
    if (activePresetId === id) setActivePresetId(null);
  }

  const panelSx = {
    borderRadius: '20px',
    backdropFilter: 'blur(12px)',
    backgroundColor: isDark ? 'rgba(15, 23, 42, 0.86)' : 'rgba(255, 255, 255, 0.92)',
    border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid rgba(203, 213, 225, 0.85)',
    boxShadow: isDark ? '0 16px 40px rgba(0, 0, 0, 0.4)' : '0 16px 40px rgba(15, 23, 42, 0.1)',
  };

  const activePlushie = PLUSHIES.find((p) => p.id === selectedPlushieId) ?? PLUSHIES[0];
  const activeSkill = PLUSHIE_SKILLS[selectedPlushieId] ?? PLUSHIE_SKILLS.bo;
  const activeStats = getPlushieStatBars(activePlushie.weightClass);

  const handleRandomizePlushie = () => {
    const next = pickRandomPlushieLoadout();
    onSelectPlushie(next.plushieId);
    onSelectColor(next.color);
    onSelectAccessory(next.accessory);
  };
  const mapsToShow =
    selectedLobbyMode === 'plushie_knockout' || selectedLobbyMode === 'party_cup'
      ? [
          ...HC_MAPS.filter((m) => ARENA_MAP_IDS.includes(m.id) && m.mode === 'plushie_knockout'),
          ...HC_MAPS.filter((m) => ARENA_MAP_IDS.includes(m.id) && m.mode !== 'plushie_knockout'),
        ]
      : HC_MAPS.filter((m) => ARENA_MAP_IDS.includes(m.id) && m.mode === selectedLobbyMode);
  const effectiveTeamMode = teamMode;
  const roster = buildDisplayRoster(players, botCount, effectiveTeamMode).slice(0, 8);
  const canStart = canStartLobbyMatch(players, botCount, isLocalBotRoom);

  return (
    <Box
      sx={{
        position: 'absolute', inset: 0, zIndex: 3, pointerEvents: 'none',
        display: 'flex', flexDirection: { xs: 'column', md: 'row' },
        justifyContent: { xs: 'flex-end', md: 'space-between' },
        alignItems: { xs: 'stretch', md: 'center' },
        px: { xs: 1, sm: 2.5 }, pt: { xs: 7, md: 8 }, pb: { xs: 1.25, md: 2.5 }, gap: 1,
      }}
    >
      <Box sx={{ display: { xs: 'flex', md: 'none' }, justifyContent: 'center', pointerEvents: 'auto' }}>
        <Paper elevation={0} sx={{ ...panelSx, borderRadius: '999px', px: 0.75 }}>
          <Tabs
            value={mobileTab}
            onChange={(_, val: 'character' | 'match') => onMobileTabChange(val)}
            sx={{ minHeight: 34, '& .MuiTab-root': { minHeight: 34, py: 0.4, fontWeight: 800, fontSize: '0.76rem' } }}
          >
            <Tab value="character" label={vi ? 'Nhân vật' : 'Character'} />
            <Tab value="match" label={vi ? 'Trận đấu' : 'Match'} />
          </Tabs>
        </Paper>
      </Box>

      {/* Left: Plushie360Preview3D + Species + Swatches + 5 Accessories */}
      <Paper
        elevation={0}
        sx={{
          ...panelSx,
          width: { xs: '100%', md: 304 },
          maxHeight: { xs: '46dvh', md: 'calc(100dvh - 104px)' },
          overflowY: 'auto', overflowX: 'hidden', p: 1.5, pointerEvents: 'auto',
          display: { xs: mobileTab === 'character' ? 'flex' : 'none', md: 'flex' },
          flexDirection: 'column', gap: 1,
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
                    '& .MuiLinearProgress-bar': {
                      borderRadius: 999,
                      bgcolor: stat.color,
                    },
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
                  position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center',
                  py: 0.55, px: 0.25, borderRadius: '10px', cursor: 'pointer',
                  border: selected ? `2px solid ${theme.palette.primary.main}` : '1px solid transparent',
                  bgcolor: selected ? (isDark ? 'rgba(56,189,248,0.16)' : 'rgba(3,105,161,0.1)') : (isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)'),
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
                    width: 20, height: 20, borderRadius: '50%', cursor: 'pointer',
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

      {/* Right: Arena-Only Maps + Rounds + Bots + Roster + Start/Ready */}
      <Paper
        elevation={0}
        sx={{
          ...panelSx,
          width: { xs: '100%', md: 332 },
          maxHeight: { xs: '46dvh', md: 'calc(100dvh - 104px)' },
          overflowY: 'auto', overflowX: 'hidden', p: 1.5, pointerEvents: 'auto',
          display: { xs: mobileTab === 'match' ? 'flex' : 'none', md: 'flex' },
          flexDirection: 'column', gap: 1,
        }}
      >
        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
          <Chip
            size="small"
            color="primary"
            data-testid="bonkimals-arena-mode-badge"
            label={vi ? '⚔️ Đấu Trường (Knockout)' : '⚔️ Arena Knockout'}
            sx={{ fontWeight: 900, fontSize: '0.74rem' }}
          />
          {roomCode && (
            <Button
              size="small"
              variant="outlined"
              data-testid="lobby-copy-room-code"
              startIcon={<ContentCopyIcon sx={{ fontSize: 13 }} />}
              onClick={() => {
                void navigator.clipboard?.writeText(roomCode);
                setCopiedCode(true);
                setTimeout(() => setCopiedCode(false), 1500);
              }}
              sx={{ borderRadius: '999px', fontWeight: 800, fontSize: '0.68rem', py: 0.2, px: 1 }}
            >
              {copiedCode ? (vi ? 'Đã chép!' : 'Copied!') : roomCode}
            </Button>
          )}
        </Stack>

        {/* Mode filter chips */}
        <Box>
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 800, display: 'block', mb: 0.4 }}>
            {vi ? 'Chế độ trận đấu' : 'Game Mode'}
          </Typography>
          <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
            {ROOM_MODE_OPTIONS.map((o) => (
              <Chip
                key={o.id}
                size="small"
                data-testid={`lobby-mode-${o.id}`}
                label={vi ? o.viLabel : o.label}
                color={selectedLobbyMode === o.id ? 'primary' : 'default'}
                variant={selectedLobbyMode === o.id ? 'filled' : 'outlined'}
                onClick={() => {
                  if ((isHost || isLocalBotRoom) && onSelectMode) onSelectMode(o.id);
                }}
                sx={{ fontWeight: 800, fontSize: '0.7rem', cursor: isHost || isLocalBotRoom ? 'pointer' : 'default' }}
              />
            ))}
          </Stack>
        </Box>

        {/* Preset configurations */}
        <Box>
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 800, display: 'block', mb: 0.4 }}>
            {vi ? 'Bản cài đặt phòng' : 'Lobby Presets'}
          </Typography>
          <Stack direction="row" spacing={0.5} alignItems="center" flexWrap="wrap" useFlexGap>
            <Box sx={{ flex: 1, minWidth: 120 }}>
              <Box
                sx={{
                  width: '100%', fontSize: '0.7rem', px: 0.75, py: 0.35, borderRadius: '6px',
                  border: '1px solid rgba(148,163,184,0.4)', bgcolor: 'background.paper',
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
              disabled={!isHost && !isLocalBotRoom}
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
                  disabled={(!isHost && !isLocalBotRoom)}
                  onClick={() => applyPreset(p)}
                  sx={{ fontWeight: 800, fontSize: '0.66rem', minWidth: 86, cursor: 'pointer' }}
                >
                  {p.name}
                  {p.id !== 'default' && (
                    <IconButton
                      size="small"
                      sx={{ p: 0.25, ml: 0.25 }}
                      onClick={(e: React.MouseEvent) => { e.stopPropagation(); handleDeletePreset(p.id); }}
                    >
                      <CloseIcon fontSize="small" />
                    </IconButton>
                  )}
                </Button>
              );
            })}
          </Stack>
        </Box>

        <Box>
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 800, display: 'block', mb: 0.4 }}>
            {vi ? `Sân đấu trường (${mapsToShow.length})` : `Arena Maps (${mapsToShow.length})`}
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 0.5, maxHeight: 132, overflowY: 'auto' }}>
            {mapsToShow.map((m) => {
              const active = selectedMapId === m.id;
              const pal = resolveMapThemePalette(m.id);
              const skyHex = pal.skyLight;
              const floorHex = `#${pal.deckColor.toString(16).padStart(6, '0')}`;
              return (
                <Box
                  key={m.id}
                  role="button"
                  tabIndex={0}
                  data-testid={`map-card-${m.id}`}
                  onClick={() => { if (isHost || isLocalBotRoom) onSelectMap(m.id); }}
                  onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && (isHost || isLocalBotRoom)) { e.preventDefault(); onSelectMap(m.id); } }}
                  sx={{
                    p: 0.65, borderRadius: '10px', cursor: isHost || isLocalBotRoom ? 'pointer' : 'default',
                    border: active ? `2px solid ${theme.palette.primary.main}` : '1px solid rgba(148,163,184,0.28)',
                    bgcolor: active ? (isDark ? 'rgba(56,189,248,0.14)' : 'rgba(3,105,161,0.08)') : 'transparent',
                  }}
                >
                  <Box
                    sx={{
                      height: 22,
                      borderRadius: '6px',
                      mb: 0.45,
                      background: `linear-gradient(135deg, ${skyHex} 0%, ${floorHex} 100%)`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.85rem',
                    }}
                  >
                    {m.thumbnail}
                  </Box>
                  <Typography sx={{ fontSize: '0.72rem', fontWeight: 800 }} noWrap>
                    {vi ? m.viLabel : m.label}
                  </Typography>
                  <Typography
                    variant="caption"
                    data-testid={`map-hazard-badge-${m.id}`}
                    sx={{
                      display: 'block',
                      fontSize: '0.62rem',
                      fontWeight: 700,
                      color: 'text.secondary',
                      lineHeight: 1.2,
                      mt: 0.2,
                    }}
                    noWrap
                  >
                    {getMapHazardBadge(m.id, vi)}
                  </Typography>
                </Box>
              );
            })}
          </Box>
        </Box>

        {/* Round Count (3 / 5 / 6) */}
        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
          <Typography variant="caption" sx={{ fontWeight: 800 }}>
            {vi ? 'Số hiệp' : 'Rounds'}
          </Typography>
          <Stack direction="row" spacing={0.5}>
            {ROUND_COUNT_OPTIONS.map((r) => (
              <Chip
                key={r}
                size="small"
                data-testid={`lobby-rounds-${r}`}
                label={`${r}`}
                color={maxRounds === r ? 'primary' : 'default'}
                variant={maxRounds === r ? 'filled' : 'outlined'}
                onClick={() => { if ((isHost || isLocalBotRoom) && onSelectMaxRounds) onSelectMaxRounds(r); }}
                sx={{ fontWeight: 800, fontSize: '0.72rem', minWidth: 34, cursor: isHost || isLocalBotRoom ? 'pointer' : 'default' }}
              />
            ))}
          </Stack>
        </Stack>

        {/* Round Duration (60s / 90s / 120s) */}
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          spacing={1}
          data-testid="lobby-round-duration-selector"
        >
          <Typography variant="caption" sx={{ fontWeight: 800 }}>
            {vi ? 'Thời gian hiệp' : 'Round Time'}
          </Typography>
          <Stack direction="row" spacing={0.5}>
            {ROUND_DURATION_OPTIONS.map((sec) => (
              <Chip
                key={sec}
                size="small"
                data-testid={`lobby-round-duration-${sec}`}
                label={`${sec}s`}
                color={roundDurationSec === sec ? 'primary' : 'default'}
                variant={roundDurationSec === sec ? 'filled' : 'outlined'}
                onClick={() => { if ((isHost || isLocalBotRoom) && onSelectRoundDuration) onSelectRoundDuration(sec); }}
                sx={{ fontWeight: 800, fontSize: '0.72rem', minWidth: 42, cursor: isHost || isLocalBotRoom ? 'pointer' : 'default' }}
              />
            ))}
          </Stack>
        </Stack>

        {/* Team Mode 2v2 / 4v4 + Red/Blue Switcher */}
        <Stack spacing={0.5}>
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Typography variant="caption" sx={{ fontWeight: 800 }}>
              {vi ? 'Chia đội 2v2 / 4v4' : 'Team Mode (2v2 / 4v4)'}
            </Typography>
            <Switch
              size="small"
              checked={effectiveTeamMode}
              disabled={!isHost && !isLocalBotRoom}
              onChange={(e) => onToggleTeamMode(e.target.checked)}
            />
          </Stack>
          {effectiveTeamMode && (
            <Stack direction="row" spacing={0.6}>
              <Button
                size="small"
                fullWidth
                variant={myTeamId === 0 ? 'contained' : 'outlined'}
                color="error"
                onClick={() => onSelectTeam(0)}
                sx={{ borderRadius: '999px', fontWeight: 800, fontSize: '0.72rem' }}
              >
                {vi ? 'Đội Đỏ' : 'Red Team'}
              </Button>
              <Button
                size="small"
                fullWidth
                variant={myTeamId === 1 ? 'contained' : 'outlined'}
                color="info"
                onClick={() => onSelectTeam(1)}
                sx={{ borderRadius: '999px', fontWeight: 800, fontSize: '0.72rem' }}
              >
                {vi ? 'Đội Xanh' : 'Blue Team'}
              </Button>
            </Stack>
          )}
        </Stack>

        {/* AI Bots (0-7) + Difficulty */}
        <Stack spacing={0.5}>
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Typography variant="caption" sx={{ fontWeight: 800 }}>
              {vi ? `Bot AI: ${botCount}` : `AI Bots: ${botCount}`}
            </Typography>
            <Stack direction="row" spacing={0.4}>
              <Button
                size="small"
                variant="outlined"
                disabled={(!isHost && !isLocalBotRoom) || botCount <= 0}
                onClick={() => onConfigureBots(Math.max(0, botCount - 1), botDifficulty)}
                sx={{ minWidth: 28, px: 0.5, py: 0.1, fontWeight: 900 }}
              >
                -
              </Button>
              <Button
                size="small"
                variant="outlined"
                disabled={(!isHost && !isLocalBotRoom) || botCount >= 7}
                onClick={() => onConfigureBots(Math.min(7, botCount + 1), botDifficulty)}
                sx={{ minWidth: 28, px: 0.5, py: 0.1, fontWeight: 900 }}
              >
                +
              </Button>
            </Stack>
          </Stack>
          {botCount > 0 && (
            <Stack direction="row" spacing={0.5}>
              {BOT_DIFFICULTY_OPTIONS.map((d) => (
                <Chip
                  key={d.id}
                  size="small"
                  label={vi ? d.viLabel : d.label}
                  color={botDifficulty === d.id ? 'secondary' : 'default'}
                  variant={botDifficulty === d.id ? 'filled' : 'outlined'}
                  onClick={() => { if (isHost || isLocalBotRoom) onConfigureBots(botCount, d.id); }}
                  sx={{ flex: 1, fontWeight: 800, fontSize: '0.68rem', cursor: 'pointer' }}
                />
              ))}
            </Stack>
          )}
        </Stack>

        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Typography variant="caption" sx={{ fontWeight: 700 }}>{vi ? 'Kỹ năng thú' : 'Plushie skills'}</Typography>
          <Switch checked={skillsEnabled} onChange={(e) => onToggleSkills(e.target.checked)} size="small" />
        </Stack>

        {onToggleChaos && (
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Typography variant="caption" sx={{ fontWeight: 700 }}>{vi ? 'Thẻ hỗn loạn' : 'Chaos Cards'}</Typography>
            <Switch
              data-testid="lobby-chaos-toggle"
              checked={chaosEnabled}
              disabled={!isHost && !isLocalBotRoom}
              onChange={(e) => onToggleChaos(e.target.checked)}
              size="small"
            />
          </Stack>
        )}

        {/* Waiting Room 2–8 Slot Roster Cards */}
        <Box>
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, display: 'block', mb: 0.4 }}>
            {vi ? `Sảnh chờ (${roster.length}/${Math.min(8, maxPlayers)} slot)` : `Waiting Roster (${roster.length}/${Math.min(8, maxPlayers)} slots)`}
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 0.5 }}>
            {roster.map((p, idx) => {
              const isMe = p.player_id === meId;
              const speciesDef = PLUSHIES.find((pl) => pl.id === (isMe ? selectedPlushieId : p.plushie_type)) ?? PLUSHIES[idx % PLUSHIES.length];
              const teamTag = p.team_id === 0 ? '🔴 ' : p.team_id === 1 ? '🔵 ' : '';
              const statusLabel = p.is_host
                ? (vi ? '👑 Chủ phòng' : '👑 Host')
                : p.is_bot
                  ? '🤖 Bot'
                  : p.ready
                    ? (vi ? '✓ Sẵn sàng' : '✓ Ready')
                    : (vi ? '… Chờ' : '… Wait');
              return (
                <Box
                  key={p.player_id}
                  data-testid={`lobby-roster-slot-${idx}`}
                  sx={{
                    p: 0.55,
                    borderRadius: '10px',
                    border: isMe ? `1.5px solid ${theme.palette.primary.main}` : '1px solid rgba(148,163,184,0.28)',
                    bgcolor: isMe ? (isDark ? 'rgba(56,189,248,0.14)' : 'rgba(3,105,161,0.08)') : 'transparent',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.6,
                    minWidth: 0,
                  }}
                >
                  <Typography sx={{ fontSize: '0.95rem', lineHeight: 1 }}>{speciesDef.emoji}</Typography>
                  <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                    <Typography sx={{ fontSize: '0.7rem', fontWeight: 800 }} noWrap>
                      {teamTag}{p.display_name}{isMe ? (vi ? ' (Bạn)' : ' (You)') : ''}
                    </Typography>
                    <Typography sx={{ fontSize: '0.62rem', fontWeight: 700, color: p.ready || p.is_host ? 'success.main' : 'text.secondary' }} noWrap>
                      {statusLabel}
                    </Typography>
                  </Box>
                </Box>
              );
            })}
          </Box>
        </Box>

        {isHost ? (
          <Button
            data-testid="bonkimals-start-match-btn"
            variant="contained"
            size="large"
            fullWidth
            onClick={onStart}
            disabled={busy !== null || (!isLocalBotRoom && !canStart)}
            sx={{ borderRadius: '999px', fontWeight: 800, py: 0.95 }}
          >
            {vi ? 'Bắt đầu trận' : 'Start match'}
          </Button>
        ) : (
          <Button
            data-testid="bonkimals-ready-btn"
            variant="contained"
            size="large"
            fullWidth
            onClick={() => onReady(!myReady)}
            disabled={busy !== null}
            sx={{ borderRadius: '999px', fontWeight: 800, py: 0.95 }}
          >
            {myReady ? (vi ? 'Hủy sẵn sàng' : 'Unready') : (vi ? 'Sẵn sàng' : 'Ready')}
          </Button>
        )}
      </Paper>
    </Box>
  );
}
