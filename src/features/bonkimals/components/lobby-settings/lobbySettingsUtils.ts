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

/** Official 4 Signature Party Animals Last Stand Arenas. */
export const ARENA_MAP_IDS: ReadonlyArray<HCMapId> = [
  'steaming_dimsum_table',
  'cotton_peaks',
  'floating_ducky_tub',
  'bouncy_arena',
];

export const ROOM_MODE_OPTIONS: ReadonlyArray<{ id: HCRoomModeChoice; label: string; viLabel: string }> = [
  { id: 'plushie_knockout', label: 'Last Stand (First to 3 👑)', viLabel: 'Đấu Trường (Đua 3 👑)' },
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
    case 'cotton_peaks':
      return vi ? '🧊 Băng trơn · Nước dâng' : '🧊 Slippery Ice · Rising Water';
    case 'floating_ducky_tub':
      return vi ? '🌊 Sóng bập bênh' : '🌊 Rocking Waves';
    case 'bouncy_arena':
      return vi ? '🎈 Đệm nhún · Mưa vũ khí' : '🎈 Bouncy Pads · Weapon Rain';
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

export const ROUND_COUNT_OPTIONS: readonly number[] = [3];
export const ROUND_DURATION_OPTIONS: readonly number[] = [60, 90, 120];

export const BOT_DIFFICULTY_OPTIONS: ReadonlyArray<{ id: 'chill' | 'normal' | 'chaotic'; label: string; viLabel: string }> = [
  { id: 'chill', label: 'Chill', viLabel: 'Dễ' },
  { id: 'normal', label: 'Normal', viLabel: 'Vừa' },
  { id: 'chaotic', label: 'Chaotic', viLabel: 'Hỗn loạn' },
];

export const PLUSHIE_SKILLS: Record<string, { name: string; viName: string; viDesc: string; desc: string }> = {
  bo: { name: 'Hip Bump', viName: 'Lướt Mông 180°', desc: 'Knocks rivals behind & beside', viDesc: 'Xoay người hất văng đối thủ' },
  miu: { name: 'Quick Pounce', viName: 'Vồ Nhanh', desc: 'Lunges forward fast', viDesc: 'Lao vồ tới phá nhịp đối thủ' },
  mochi: { name: 'Bunny Hop', viName: 'Nhảy Lò Xo', desc: 'Leaps high over traps', viDesc: 'Bật cao vượt bẫy & đòn đánh' },
  bep: { name: 'Sonic Quack', viName: 'Quác Sóng Âm', desc: 'Pushes rivals in 360°', viDesc: 'Phát sóng âm đẩy xung quanh' },
  com: { name: 'Puff Shield', viName: 'Phồng Má Đẩy', desc: 'Pulls items or reflects bumps', viDesc: 'Phồng má đẩy lùi đối thủ' },
  bong: { name: 'Fluff Roll', viName: 'Cuộn Tròn', desc: 'Rolls fast knocking rivals', viDesc: 'Lăn nhanh hất ngã đối thủ' },
  hatde: { name: 'Tangerine Drop', viName: 'Quýt May Mắn', desc: 'Drops slippery peel', viDesc: 'Thả vỏ quýt trơn trượt' },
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
  const botPool = PLAYABLE_PLUSHIES;
  for (let i = 0; i < missingBots; i += 1) {
    const sp = botPool[(existingBots + i + 1) % botPool.length] ?? botPool[0];
    result.push({
      player_id: `preview-bot-${i + 1}`,
      display_name: `${sp.name} Bot`,
      plushie_type: sp.id,
      color: sp.color,
      accessory: 'none',
      is_host: false,
      ready: true,
      connected: true,
      is_bot: true,
      team_id: teamMode ? (result.length % 2) : null,
    });
  }
  return result;
}

export function getMapsForLobbyMode(_selectedLobbyMode?: HCRoomModeChoice) {
  return HC_MAPS.filter((m) => ARENA_MAP_IDS.includes(m.id));
}
