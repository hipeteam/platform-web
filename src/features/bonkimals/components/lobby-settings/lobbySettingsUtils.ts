import {
  PLAYABLE_PLUSHIES,
  PLUSHIE_COLOR_SWATCHES,
  SOCKET_ACCESSORIES,
  type HCSocketAccessoryId,
} from '../../theme';
import {
  HC_MAPS,
  HC_MIN_PLAYERS,
  type HCMapId,
  type HCRoomModeChoice,
  type HCRoomPlayer,
} from '../../types';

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

export function getMapsForLobbyMode(selectedLobbyMode: HCRoomModeChoice) {
  if (selectedLobbyMode === 'plushie_knockout' || selectedLobbyMode === 'party_cup') {
    return [
      ...HC_MAPS.filter((m) => ARENA_MAP_IDS.includes(m.id) && m.mode === 'plushie_knockout'),
      ...HC_MAPS.filter((m) => ARENA_MAP_IDS.includes(m.id) && m.mode !== 'plushie_knockout'),
    ];
  }
  return HC_MAPS.filter((m) => ARENA_MAP_IDS.includes(m.id) && m.mode === selectedLobbyMode);
}

export function loadLobbyPresets(storage?: Pick<Storage, 'getItem'>): LobbyPreset[] {
  const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!store) return [DEFAULT_LOBBY_PRESET];
  try {
    const raw = store.getItem(LOBBY_PRESET_STORAGE_KEY);
    if (!raw) return [DEFAULT_LOBBY_PRESET];
    const parsed = JSON.parse(raw) as LobbyPreset[];
    return Array.isArray(parsed) && parsed.length ? [DEFAULT_LOBBY_PRESET, ...parsed] : [DEFAULT_LOBBY_PRESET];
  } catch {
    return [DEFAULT_LOBBY_PRESET];
  }
}

export function saveLobbyPresets(
  next: LobbyPreset[],
  storage?: Pick<Storage, 'setItem'>,
): LobbyPreset[] {
  const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!store) return next;
  try {
    store.setItem(LOBBY_PRESET_STORAGE_KEY, JSON.stringify(next.slice(1)));
  } catch {
    // ignore storage errors
  }
  return next;
}
