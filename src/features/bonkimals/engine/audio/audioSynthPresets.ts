export const IMPACT_SFX_NAMES = [
  'plush_thud',
  'heavy_slap',
  'toy_hammer',
  'frying_pan_clang',
  'freeze_ray',
  'taser_zap',
  'bomb_boom',
  'bubble_pop',
  'water_splash',
  'grab_latch',
  'ko_ding',
  'crowd_cheer',
  'footstep_plush',
  'cloth_rustle',
  'ice_skid',
  'slime_squelch',
  'camera_shutter',
  'exhausted_pant',
] as const;

export type ImpactSfxName = (typeof IMPACT_SFX_NAMES)[number];

export type SpeciesId =
  | 'bo'
  | 'miu'
  | 'mochi'
  | 'bep'
  | 'com'
  | 'bong'
  | 'hatde'
  | 'bu'
  | 'bang'
  | 'suong'
  | 'gai'
  | 'bot'
  | 'li'
  | 'mai';
export type SpeciesVocalReaction = 'happy' | 'hurt' | 'effort' | 'ko' | 'skill';
export type BgmMode = 'lobby' | 'brawl';

export interface SpeciesVocalProfile {
  speciesId: SpeciesId;
  baseHz: number;
  pitchScale: number;
  waveform: OscillatorType;
  formantHz: number;
  durationSec: number;
  chirpRatio: number;
}

export const SPECIES_VOCAL_PROFILES: Record<SpeciesId, SpeciesVocalProfile> = {
  bo: {
    speciesId: 'bo',
    baseHz: 390,
    pitchScale: 1.0,
    waveform: 'triangle',
    formantHz: 1100,
    durationSec: 0.14,
    chirpRatio: 1.28,
  },
  miu: {
    speciesId: 'miu',
    baseHz: 560,
    pitchScale: 1.44,
    waveform: 'sine',
    formantHz: 1650,
    durationSec: 0.18,
    chirpRatio: 1.22,
  },
  mochi: {
    speciesId: 'mochi',
    baseHz: 660,
    pitchScale: 1.69,
    waveform: 'sine',
    formantHz: 1950,
    durationSec: 0.12,
    chirpRatio: 1.35,
  },
  bep: {
    speciesId: 'bep',
    baseHz: 440,
    pitchScale: 1.13,
    waveform: 'sawtooth',
    formantHz: 1320,
    durationSec: 0.15,
    chirpRatio: 0.92,
  },
  com: {
    speciesId: 'com',
    baseHz: 215,
    pitchScale: 0.55,
    waveform: 'triangle',
    formantHz: 680,
    durationSec: 0.16,
    chirpRatio: 1.32,
  },
  bong: {
    speciesId: 'bong',
    baseHz: 510,
    pitchScale: 1.31,
    waveform: 'sine',
    formantHz: 1480,
    durationSec: 0.16,
    chirpRatio: 1.18,
  },
  hatde: {
    speciesId: 'hatde',
    baseHz: 190,
    pitchScale: 0.49,
    waveform: 'sine',
    formantHz: 540,
    durationSec: 0.21,
    chirpRatio: 0.96,
  },
  bu: {
    speciesId: 'bu',
    baseHz: 155,
    pitchScale: 0.40,
    waveform: 'sawtooth',
    formantHz: 480,
    durationSec: 0.22,
    chirpRatio: 0.84,
  },
  bang: {
    speciesId: 'bang',
    baseHz: 330,
    pitchScale: 0.86,
    waveform: 'triangle',
    formantHz: 920,
    durationSec: 0.17,
    chirpRatio: 1.08,
  },
  suong: {
    speciesId: 'suong',
    baseHz: 520,
    pitchScale: 1.34,
    waveform: 'sine',
    formantHz: 1540,
    durationSec: 0.16,
    chirpRatio: 1.26,
  },
  gai: {
    speciesId: 'gai',
    baseHz: 270,
    pitchScale: 0.70,
    waveform: 'triangle',
    formantHz: 820,
    durationSec: 0.15,
    chirpRatio: 0.94,
  },
  bot: {
    speciesId: 'bot',
    baseHz: 360,
    pitchScale: 0.93,
    waveform: 'sine',
    formantHz: 1020,
    durationSec: 0.20,
    chirpRatio: 1.16,
  },
  li: {
    speciesId: 'li',
    baseHz: 470,
    pitchScale: 1.20,
    waveform: 'triangle',
    formantHz: 1390,
    durationSec: 0.15,
    chirpRatio: 1.30,
  },
  mai: {
    speciesId: 'mai',
    baseHz: 230,
    pitchScale: 0.60,
    waveform: 'sine',
    formantHz: 690,
    durationSec: 0.19,
    chirpRatio: 0.90,
  },
};

export function resolveSpeciesVocalProfile(speciesId: string): SpeciesVocalProfile {
  if (speciesId in SPECIES_VOCAL_PROFILES) {
    return SPECIES_VOCAL_PROFILES[speciesId as SpeciesId];
  }
  return SPECIES_VOCAL_PROFILES.bo;
}

export function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** Cozy toybox marimba-style lobby pattern (MIDI notes, 0 = rest). */
export const BGM_LOBBY_STEPS: ReadonlyArray<{ lead: number; bass: number }> = [
  { lead: 72, bass: 48 },
  { lead: 0, bass: 0 },
  { lead: 76, bass: 55 },
  { lead: 79, bass: 0 },
  { lead: 81, bass: 53 },
  { lead: 79, bass: 0 },
  { lead: 76, bass: 55 },
  { lead: 0, bass: 0 },
  { lead: 74, bass: 50 },
  { lead: 0, bass: 0 },
  { lead: 77, bass: 55 },
  { lead: 76, bass: 0 },
  { lead: 74, bass: 48 },
  { lead: 72, bass: 0 },
  { lead: 71, bass: 55 },
  { lead: 0, bass: 0 },
];

/** Energetic Party-Animals style brawl arcade loop (MIDI notes, 0 = rest). */
export const BGM_BRAWL_STEPS: ReadonlyArray<{ lead: number; bass: number; accent: boolean }> = [
  { lead: 72, bass: 48, accent: true },
  { lead: 76, bass: 0, accent: false },
  { lead: 79, bass: 48, accent: false },
  { lead: 84, bass: 55, accent: true },
  { lead: 81, bass: 53, accent: false },
  { lead: 79, bass: 0, accent: false },
  { lead: 76, bass: 53, accent: true },
  { lead: 79, bass: 55, accent: false },
  { lead: 74, bass: 50, accent: true },
  { lead: 77, bass: 0, accent: false },
  { lead: 81, bass: 50, accent: false },
  { lead: 83, bass: 55, accent: true },
  { lead: 84, bass: 48, accent: true },
  { lead: 79, bass: 55, accent: false },
  { lead: 76, bass: 52, accent: false },
  { lead: 72, bass: 55, accent: true },
];

export const BGM_BASE_BPM: Record<BgmMode, number> = {
  lobby: 104,
  brawl: 136,
};

export const FINAL_30S_TEMPO_MULTIPLIER = 1.22;
