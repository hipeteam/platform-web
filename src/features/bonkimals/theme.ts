// Bonkimals visual tokens — code-generated, theme-agnostic.
// Player colors are intentionally distinct from tile colors and always rendered
// with a light ring + initials so color is never the sole identifier.

/** Gummy Tile Palette — Cozy Toybox Theme (dịu mắt, tương phản rõ, có bevel 3D). */
export const GUMMY_TILE_COLORS: Record<string, { surface: string; bevel: string; label: string; icon: string }> = {
  red:     { surface: '#FF6B6B', bevel: '#C92A2A', label: '♥ R', icon: '♥' },  // Dâu Đỏ
  blue:    { surface: '#4DABF7', bevel: '#1864AB', label: '◆ B', icon: '◆' },  // Biển Xanh
  green:   { surface: '#51CF66', bevel: '#2B8A3E', label: '♣ G', icon: '♣' },  // Bạc Hà
  yellow:  { surface: '#FFD43B', bevel: '#E67700', label: '★ Y', icon: '★' },  // Mật Ong
  purple:  { surface: '#B197FC', bevel: '#5F3DC4', label: '● P', icon: '●' },  // Khoai Môn
  orange:  { surface: '#FF922B', bevel: '#D9480F', label: '▲ O', icon: '▲' },  // Cam Đào
};

/** Ten high-contrast player token colors (jewel tones, distinct from tiles). */
export const PLAYER_COLORS: readonly string[] = [
  '#6366f1', // indigo
  '#0ea5e9', // sky
  '#14b8a6', // teal
  '#d946ef', // fuchsia
  '#f43f5e', // rose
  '#a3e635', // lime
  '#f59e0b', // amber
  '#8b5cf6', // violet
  '#f97316', // orange
  '#10b981', // emerald
];

export const MEDAL_COLORS: Record<number, string> = {
  1: '#fbbf24', // gold
  2: '#cbd5e1', // silver
  3: '#d97706', // bronze
};

/** 14 Bonkimals Plushie Characters — each with unique personality & visual identity. */
export const PLUSHIES: readonly PlushieDef[] = [
  { id: 'bo',    name: 'Bơ',     species: 'Corgi',       emoji: '🐶', color: '#D4A574', accent: '#8B5E3C', personality: 'bouncy',    desc: 'Tai cụp nảy tưng tưng, mông lắc khi chạy',      skinType: 'fur',     voicePitch: 0.92, weightClass: 'medium' },
  { id: 'miu',   name: 'Miu',    species: 'Mèo Tam Thể', emoji: '🐱', color: '#F5D6BA', accent: '#D4A574', personality: 'sly',       desc: 'Đuôi dài uốn lượn, mắt tinh nghịch',            skinType: 'fur',     voicePitch: 1.05, weightClass: 'light' },
  { id: 'mochi', name: 'Mochi',  species: 'Thỏ Trắng',   emoji: '🐰', color: '#FFFFFF', accent: '#FFB3D9', personality: 'energetic', desc: 'Hai tai dài vẫy trễ theo quán tính',             skinType: 'fur',     voicePitch: 1.35, weightClass: 'light' },
  { id: 'bep',   name: 'Bếp',    species: 'Vịt Vàng',    emoji: '🐥', color: '#FFD43B', accent: '#E67700', personality: 'waddler',   desc: 'Bước đi lạch bạch nghiêng trái/phải',           skinType: 'feather', voicePitch: 1.25, weightClass: 'light' },
  { id: 'com',   name: 'Cốm',    species: 'Ếch Xanh',    emoji: '🐸', color: '#51CF66', accent: '#2B8A3E', personality: 'panicker',  desc: 'Phồng má khi lấy đà húc bụng',                  skinType: 'smooth',  voicePitch: 1.15, weightClass: 'medium' },
  { id: 'bong',  name: 'Xù',     species: 'Gấu Trúc Đỏ', emoji: '🐼', color: '#E87A5C', accent: '#C92A2A', personality: 'fluffy',    desc: 'Đuôi xù kẻ sọc rất dễ nhận diện',               skinType: 'fur',     voicePitch: 0.85, weightClass: 'heavy' },
  { id: 'hatde', name: 'Hạt Dẻ', species: 'Capybara',    emoji: '🐹', color: '#B8956A', accent: '#8B6B4A', personality: 'chill',     desc: 'Đợi đội quả quýt trên đầu, biểu cảm ngơ ngác',  skinType: 'fur',     voicePitch: 0.75, weightClass: 'heavy' },
  { id: 'bu',    name: 'Bự',     species: 'Khủng Long',  emoji: '🦖', color: '#74C0FC', accent: '#4DABF7', personality: 'gentle',    desc: 'Hàng gai lưng bằng vải nỉ tròn',                skinType: 'smooth',  voicePitch: 0.65, weightClass: 'heavy' },
  { id: 'bang',  name: 'Băng',   species: 'Chim Cánh Cụt', emoji: '🐧', color: '#72C7E5', accent: '#315A7D', personality: 'waddler',   desc: 'Bụng trắng, cánh ngắn và mỏ cam mềm',           skinType: 'feather', voicePitch: 1.0,  weightClass: 'medium' },
  { id: 'suong', name: 'Sương',  species: 'Cáo Tuyết',   emoji: '🦊', color: '#D9E5F0', accent: '#8198B0', personality: 'swift',     desc: 'Tai nhọn, mõm sáng và đuôi bông lớn',           skinType: 'fur',     voicePitch: 1.1,  weightClass: 'light' },
  { id: 'gai',   name: 'Gai',    species: 'Nhím',        emoji: '🦔', color: '#D8B182', accent: '#6B4E3D', personality: 'guarded',   desc: 'Lưng phủ gai nỉ tròn, mặt kem hiền',            skinType: 'fur',     voicePitch: 0.95, weightClass: 'medium' },
  { id: 'bot',   name: 'Bọt',    species: 'Hải Cẩu',     emoji: '🦭', color: '#CFEAF0', accent: '#5795A5', personality: 'bubbly',   desc: 'Thân tròn mượt, ria ngắn và vây mềm',           skinType: 'smooth', voicePitch: 1.2, weightClass: 'light' },
  { id: 'li',    name: 'Lì',     species: 'Rái Cá',      emoji: '🦦', color: '#9A674A', accent: '#F0D1A8', personality: 'playful',   desc: 'Yếm kem, tai nhỏ và chiếc đuôi dài',            skinType: 'fur',     voicePitch: 1.05, weightClass: 'medium' },
  { id: 'mai',   name: 'Mai',    species: 'Rùa',         emoji: '🐢', color: '#6FBC9A', accent: '#3D7058', personality: 'steady',    desc: 'Mai xanh bo tròn, chân ngắn và đầu nhỏ',        skinType: 'smooth',  voicePitch: 0.8,  weightClass: 'heavy' },
];

/** Strictly bipedal, quality-gated plushies (8 original SDF + Sketchfab bipedal penguin bang). */
export const APPROVED_PLUSHIE_IDS = new Set<string>([
  'bo', 'miu', 'mochi', 'bep', 'com', 'bong', 'hatde', 'bu', 'bang',
]);

export const PLAYABLE_PLUSHIES: readonly PlushieDef[] = PLUSHIES.filter((p) => APPROVED_PLUSHIE_IDS.has(p.id));

export const PLUSHIE_COLOR_SWATCHES: ReadonlyArray<{ id: string; label: string; viLabel: string; color: string | null }> = [
  { id: 'default', label: 'Original', viLabel: 'Mặc định', color: null },
  { id: 'berry',   label: 'Berry',    viLabel: 'Dâu Đỏ',   color: '#FF6B6B' },
  { id: 'sky',     label: 'Sky',      viLabel: 'Biển Xanh', color: '#4DABF7' },
  { id: 'mint',    label: 'Mint',     viLabel: 'Bạc Hà',   color: '#51CF66' },
  { id: 'honey',   label: 'Honey',    viLabel: 'Mật Ong',  color: '#FFD43B' },
  { id: 'taro',    label: 'Taro',     viLabel: 'Khoai Môn', color: '#B197FC' },
  { id: 'peach',   label: 'Peach',    viLabel: 'Cam Đào',  color: '#FF922B' },
  { id: 'sakura',  label: 'Sakura',   viLabel: 'Hồng Phấn', color: '#F472B6' },
];

export interface PlushieDef {
  id: string;
  name: string;
  species: string;
  emoji: string;
  color: string;      // main body color
  accent: string;     // accent color (ears, paws, cheeks)
  personality: PlushiePersonality;
  desc: string;
  /** Skin type controls fur/feather shell rendering in 3D geometric mode. */
  skinType: 'fur' | 'smooth' | 'feather';
  /** Voice pitch multiplier for species-specific vocal reactions (1.0 = neutral). */
  voicePitch: number;
  /** Weight class — affects knockback resistance, jump height, throw difficulty. */
  weightClass: 'light' | 'medium' | 'heavy';
}

export type PlushiePersonality =
  | 'bouncy'
  | 'sly'
  | 'energetic'
  | 'waddler'
  | 'panicker'
  | 'fluffy'
  | 'chill'
  | 'gentle'
  | 'swift'
  | 'guarded'
  | 'bubbly'
  | 'playful'
  | 'steady';

/** Stable hash → non-negative integer. */
function hashString(value: string): number {
  let h = 0;
  for (let i = 0; i < value.length; i += 1) {
    h = (h * 31 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

/** Deterministic plushie assignment from a stable id (player_id). */
export function plushieForPlayer(playerId: string): PlushieDef {
  if (!playerId) return PLUSHIES[0];
  return PLUSHIES[hashString(playerId) % PLUSHIES.length];
}

/** Deterministic player color from a stable id. */
export function colorForPlayer(playerId: string): string {
  if (!playerId) return PLAYER_COLORS[0];
  return PLAYER_COLORS[hashString(playerId) % PLAYER_COLORS.length];
}

/** Up to two-letter uppercase initials for avatar chips. */
export function initials(name: string): string {
  const clean = (name ?? '').trim();
  if (!clean) return '?';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

/** Get gummy tile color data by name. */
export function gummyTile(name: string | null | undefined): { surface: string; bevel: string; label: string; icon: string } | null {
  if (!name) return null;
  return GUMMY_TILE_COLORS[name.toLowerCase()] ?? null;
}

/** Hex for a safe color name (legacy compatibility). */
export function safeColorHex(name: string | null | undefined): string | null {
  const tile = gummyTile(name);
  return tile?.surface ?? null;
}

/** Legacy SAFE_COLOR_HEX for backward compatibility during migration. */
export const SAFE_COLOR_HEX: Record<string, string> = Object.fromEntries(
  Object.entries(GUMMY_TILE_COLORS).map(([k, v]) => [k, v.surface])
);

/** Tile color function (legacy compatibility). */
export function tileColor(name: string | null | undefined, _isDark: boolean): string {
  return gummyTile(name)?.surface ?? '#94a3b8';
}

/** Tile label function (legacy compatibility). */
export function tileLabel(name: string | null | undefined): string {
  return gummyTile(name)?.label ?? name?.slice(0, 1).toUpperCase() ?? '';
}

/** Tile icon for accessible display. */
export function tileIcon(name: string | null | undefined): string {
  return gummyTile(name)?.icon ?? '?';
}

/** Accessory definitions for plushie customization. */
export type HCPlushieAccessory = 'none' | 'crown' | 'sunglasses' | 'headphones' | 'sprout' | 'ribbon';
export type HCSocketAccessoryId = 'none' | 'crown' | 'bowtie' | 'headphones' | 'sprout' | 'sunglasses';

export const PLUSHIE_ACCESSORIES: ReadonlyArray<{
  id: HCPlushieAccessory;
  label: string;
  viLabel: string;
  icon: string;
}> = [
  { id: 'none', label: 'None', viLabel: 'Không', icon: '✕' },
  { id: 'crown', label: 'Crown', viLabel: 'Vương Miện', icon: '👑' },
  { id: 'sunglasses', label: 'Sunglasses', viLabel: 'Kính Râm', icon: '🕶️' },
  { id: 'headphones', label: 'Headphones', viLabel: 'Tai Nghe', icon: '🎧' },
  { id: 'sprout', label: 'Sprout', viLabel: 'Mầm Non', icon: '🌱' },
  { id: 'ribbon', label: 'Ribbon', viLabel: 'Ruy Băng', icon: '🎀' },
];

/** Canonical 5 socket accessories matching GLB rig sockets + 'none'. */
export const SOCKET_ACCESSORIES: ReadonlyArray<{
  id: HCSocketAccessoryId;
  label: string;
  viLabel: string;
  icon: string;
}> = [
  { id: 'none', label: 'None', viLabel: 'Không', icon: '✕' },
  { id: 'crown', label: 'Crown', viLabel: 'Vương Miện', icon: '👑' },
  { id: 'bowtie', label: 'Bowtie', viLabel: 'Nơ Cổ', icon: '🎀' },
  { id: 'headphones', label: 'Headphones', viLabel: 'Tai Nghe', icon: '🎧' },
  { id: 'sprout', label: 'Sprout', viLabel: 'Mầm Non', icon: '🌱' },
  { id: 'sunglasses', label: 'Sunglasses', viLabel: 'Kính Râm', icon: '🕶️' },
];

export function normalizeAccessoryForAvatar(acc: string | null | undefined): HCPlushieAccessory {
  if (!acc || acc === 'none') return 'none';
  if (acc === 'bowtie') return 'ribbon';
  if (acc === 'crown' || acc === 'sunglasses' || acc === 'headphones' || acc === 'sprout' || acc === 'ribbon') {
    return acc;
  }
  return 'none';
}

export const COLOR_RUSH_SHAPE_ICONS: Record<string, { glyph: string; label: string; viLabel: string; colorKey: string }> = {
  heart: { glyph: '♥', label: 'Heart', viLabel: 'Trái Tim', colorKey: 'red' },
  diamond: { glyph: '◆', label: 'Diamond', viLabel: 'Hình Thoi', colorKey: 'blue' },
  leaf: { glyph: '♣', label: 'Leaf', viLabel: 'Lá Cây', colorKey: 'green' },
  star: { glyph: '★', label: 'Star', viLabel: 'Ngôi Sao', colorKey: 'yellow' },
  moon: { glyph: '●', label: 'Moon', viLabel: 'Tròn / Trăng', colorKey: 'purple' },
  cloud: { glyph: '▲', label: 'Cloud', viLabel: 'Tam Giác / Mây', colorKey: 'orange' },
};