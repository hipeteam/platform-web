import { GROUND_DIFF_URL } from '../../services/organicScenery';
import type { PropModelKey } from '../../services/threeModelCache';

export type HabitatBiome = 'volcano' | 'ocean' | 'forest' | 'thunder' | 'aurora' | 'celestial';

export interface BiomeVisualConfig {
  name: string;
  shortName: string;
  skyBg: string;
  groundBg: string;
  fenceColor: string;
  accentColor: string;
}

export const BIOME_CONFIG: Record<HabitatBiome, BiomeVisualConfig> = {
  forest: {
    name: '🌿 Chuồng Rừng Linh Mộc',
    shortName: 'Rừng',
    skyBg: 'linear-gradient(180deg, #7ec8f8 0%, #c9e7fb 42%, #d7ecc4 100%)',
    groundBg: `linear-gradient(180deg, rgba(134, 197, 120, 0.18) 0%, rgba(90, 140, 78, 0.28) 100%), url(${GROUND_DIFF_URL.moss})`,
    fenceColor: '#22c55e',
    accentColor: '#4ade80',
  },
  volcano: {
    name: '🌋 Chuồng Hỏa Sơn',
    shortName: 'Núi lửa',
    skyBg: 'linear-gradient(180deg, #f4c27a 0%, #e8a060 45%, #c45c3a 100%)',
    groundBg: `linear-gradient(180deg, rgba(196, 92, 58, 0.22) 0%, rgba(120, 48, 28, 0.32) 100%), url(${GROUND_DIFF_URL.lava})`,
    fenceColor: '#ef4444',
    accentColor: '#f87171',
  },
  ocean: {
    name: '🌊 Chuồng Thủy Cung',
    shortName: 'Biển',
    skyBg: 'linear-gradient(180deg, #7ec8f8 0%, #b9e0f4 48%, #e8d9b8 100%)',
    groundBg: `linear-gradient(180deg, rgba(214, 196, 150, 0.2) 0%, rgba(176, 150, 108, 0.3) 100%), url(${GROUND_DIFF_URL.sand})`,
    fenceColor: '#38bdf8',
    accentColor: '#7dd3fc',
  },
  thunder: {
    name: '⚡ Chuồng Đảo Thiên Lôi',
    shortName: 'Sấm',
    skyBg: 'linear-gradient(180deg, #9bb7e8 0%, #c5c0e8 48%, #d4c9a8 100%)',
    groundBg: `linear-gradient(180deg, rgba(180, 168, 140, 0.22) 0%, rgba(120, 110, 96, 0.3) 100%), url(${GROUND_DIFF_URL.pebble})`,
    fenceColor: '#eab308',
    accentColor: '#fde047',
  },
  aurora: {
    name: '❄️ Chuồng Cực Quang Băng Tuyết',
    shortName: 'Cực Quang',
    skyBg: 'linear-gradient(180deg, #0f172a 0%, #164e63 45%, #67e8f9 100%)',
    groundBg: `linear-gradient(180deg, rgba(103, 232, 249, 0.22) 0%, rgba(22, 78, 99, 0.32) 100%), url(${GROUND_DIFF_URL.sand})`,
    fenceColor: '#22d3ee',
    accentColor: '#67e8f9',
  },
  celestial: {
    name: '🌌 Chuồng Thiên Hà Tinh Tú',
    shortName: 'Thiên Hà',
    skyBg: 'linear-gradient(180deg, #090418 0%, #2e1065 48%, #c084fc 100%)',
    groundBg: `linear-gradient(180deg, rgba(192, 132, 252, 0.22) 0%, rgba(46, 16, 101, 0.35) 100%), url(${GROUND_DIFF_URL.pebble})`,
    fenceColor: '#c084fc',
    accentColor: '#e879f9',
  },
};

export const BIOME_3D_PALETTE: Record<
  HabitatBiome,
  { ground: number; rim: number; light: number; props: PropModelKey[] }
> = {
  forest: { ground: 0x064e3b, rim: 0x22c55e, light: 0x4ade80, props: ['tree', 'rock', 'tree', 'totem', 'rock'] },
  volcano: { ground: 0x450a0a, rim: 0xef4444, light: 0xf97316, props: ['rock', 'pillar', 'totem', 'rock', 'pillar'] },
  ocean: { ground: 0x0c4a6e, rim: 0x38bdf8, light: 0x7dd3fc, props: ['rock', 'pillar', 'tree', 'totem', 'rock'] },
  thunder: { ground: 0x3b0764, rim: 0xeab308, light: 0xfde047, props: ['totem', 'pillar', 'rock', 'tree', 'totem'] },
  aurora: { ground: 0x083344, rim: 0x22d3ee, light: 0x67e8f9, props: ['pillar', 'rock', 'totem', 'pillar', 'rock'] },
  celestial: { ground: 0x1e1b4b, rim: 0xc084fc, light: 0xe879f9, props: ['totem', 'pillar', 'totem', 'pillar', 'rock'] },
};

export const HABITAT_PREVIEW_ICON: Record<HabitatBiome, string> = {
  forest: '🌿',
  volcano: '🌋',
  ocean: '🪸',
  thunder: '⚡',
  aurora: '❄️',
  celestial: '🌌',
};

export const SANCTUARY_COLORS = {
  surfaceDark: '#090e17',
  surfaceNavy: '#0f172a',
  surfaceCodexBtnDark: '#0b1020',
  surfaceRoster: 'rgba(15, 23, 42, 0.8)',
  surfaceFooter: 'rgba(2, 6, 23, 0.96)',
  surfaceActionBar: 'rgba(2, 6, 23, 0.98)',
  cyan: '#38bdf8',
  cyanLight: '#7dd3fc',
  cyanDark: '#082f49',
  skyBorder: '#0ea5e9',
  violet: '#8b5cf6',
  violetLight: '#c4b5fd',
  purpleLight: '#a78bfa',
  yellow: '#fde047',
  amberLight: '#fde68a',
  gold: '#eab308',
  orange: '#f97316',
  orangeHover: '#ea580c',
  pink: '#ec4899',
  pinkHover: '#db2777',
  green: '#22c55e',
  greenLight: '#4ade80',
  greenMint: '#86efac',
  roseLight: '#fda4af',
  textPrimary: '#f8fafc',
  textLight: '#e2e8f0',
  textSecondary: '#cbd5e1',
  textMuted: '#94a3b8',
  textDim: '#64748b',
} as const;
