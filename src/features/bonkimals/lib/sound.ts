// Sound facade bridging legacy `sound.play(...)` call-sites onto
// `engine/audio/SpatialAudioEngine.ts` (`spatialAudio`) for unified BGM,
// mute persistence, 12 weapon/impact SFX, and species-specific voice pitches.

import {
  getAudioContext,
  spatialAudio,
  type BgmMode,
  type ImpactSfxName,
  type SpatialVec3,
  type SpeciesVocalReaction,
} from '../engine/audio';
import type { PlushieDef } from '../theme';

export type SfxName =
  | 'countdown'
  | 'go'
  | 'safe'
  | 'resolveSafe'
  | 'resolveHit'
  | 'finish'
  | 'join'
  | 'click'
  | 'bump'
  | 'slap'
  | 'punch'
  | 'kick'
  | 'headbutt'
  | 'dropWeapon'
  | 'climb'
  | 'commandoRoll'
  | 'emote'
  | 'pickup'
  | 'throw'
  | 'dizzy'
  | 'exhausted'
  | 'victory'
  | 'squish'
  | 'pop'
  | 'hammer'
  | 'splash'
  | ImpactSfxName;

const MUTE_KEY = 'hc-muted';
const MUTE_EVENT = 'hc-sound-muted';

type AudioContextCtor = typeof AudioContext;

const IMPACT_SFX_MAP: Partial<Record<SfxName, ImpactSfxName>> = {
  bump: 'plush_thud',
  slap: 'heavy_slap',
  punch: 'heavy_slap',
  headbutt: 'plush_thud',
  hammer: 'toy_hammer',
  splash: 'water_splash',
  pop: 'bubble_pop',
  pickup: 'grab_latch',
  resolveHit: 'ko_ding',
  finish: 'crowd_cheer',
  victory: 'crowd_cheer',
  plush_thud: 'plush_thud',
  heavy_slap: 'heavy_slap',
  toy_hammer: 'toy_hammer',
  frying_pan_clang: 'frying_pan_clang',
  freeze_ray: 'freeze_ray',
  taser_zap: 'taser_zap',
  bomb_boom: 'bomb_boom',
  bubble_pop: 'bubble_pop',
  water_splash: 'water_splash',
  grab_latch: 'grab_latch',
  ko_ding: 'ko_ding',
  crowd_cheer: 'crowd_cheer',
  footstep_plush: 'footstep_plush',
  cloth_rustle: 'cloth_rustle',
  ice_skid: 'ice_skid',
  slime_squelch: 'slime_squelch',
  camera_shutter: 'camera_shutter',
  exhausted_pant: 'exhausted_pant',
};

function readMuted(): boolean {
  try {
    const legacy = localStorage.getItem(MUTE_KEY);
    if (legacy === '1') return true;
    if (legacy === '0') return false;
  } catch {
    // ignore storage failures
  }
  return spatialAudio.isMuted;
}

function writeMuted(muted: boolean): void {
  try {
    localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
  } catch {
    // ignore storage failures
  }
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private _muted: boolean = readMuted();

  constructor() {
    if (this._muted !== spatialAudio.isMuted) {
      spatialAudio.setMuted(this._muted);
    }
  }

  get muted(): boolean {
    return this._muted;
  }

  setMuted(muted: boolean): void {
    this._muted = muted;
    writeMuted(muted);
    spatialAudio.setMuted(muted);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(MUTE_EVENT, { detail: muted }));
    }
  }

  toggle(): void {
    this.setMuted(!this._muted);
  }

  /** Call from a click/keydown handler so browsers allow audio playback. */
  unlock(): void {
    void spatialAudio.unlock();
    this.ensureContext();
  }

  startBgm(mode: BgmMode): void {
    spatialAudio.startBgm(mode);
  }

  stopBgm(): void {
    spatialAudio.stopBgm();
  }

  setFinalSeconds(remainingSeconds: number | null | undefined): void {
    spatialAudio.setFinalSeconds(remainingSeconds);
  }

  playSpeciesVocal(
    speciesId: string,
    reaction: SpeciesVocalReaction,
    pos?: SpatialVec3,
    pitchMultiplier?: number,
  ): void {
    spatialAudio.playSpeciesVocal(speciesId, reaction, pos, pitchMultiplier);
  }

  /** Play a species-specific vocal grunt/reaction using the plushie's voice pitch. */
  playPlushieGrunt(plushieDef: PlushieDef, reaction: SpeciesVocalReaction, pos?: SpatialVec3): void {
    const speciesId = plushieDef.id;
    const pitch = plushieDef.voicePitch ?? 1.0;
    // Weight class shifts pitch: heavier plushies sound lower, lighter higher.
    const weightPitchShift =
      plushieDef.weightClass === 'heavy' ? -0.15 : plushieDef.weightClass === 'light' ? 0.15 : 0.0;
    const effectivePitch = pitch + weightPitchShift;
    spatialAudio.playSpeciesVocal(speciesId, reaction, pos, effectivePitch);
  }

  private ensureContext(): AudioContext | null {
    const shared = getAudioContext();
    if (shared && shared.state !== 'closed') return shared;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor: AudioContextCtor | undefined =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext;
      if (!Ctor) return null;
      try {
        this.ctx = new Ctor();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private tone(
    ctx: AudioContext,
    freq: number,
    startOffset: number,
    duration: number,
    type: OscillatorType,
    peak: number,
  ): void {
    const start = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  private noiseBurst(
    ctx: AudioContext,
    startOffset: number,
    duration: number,
    peak: number,
    filterFreq: number,
    filterType: BiquadFilterType = 'bandpass',
  ): void {
    const start = ctx.currentTime + startOffset;
    const bufferSize = Math.max(256, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(start);
    source.stop(start + duration + 0.02);
  }

  play(name: SfxName, pos?: SpatialVec3): void {
    if (this._muted) return;
    try {
      const impact = IMPACT_SFX_MAP[name];
      if (impact) {
        if (getAudioContext()) {
          spatialAudio.playImpactSfx(impact, pos);
          return;
        }
        void spatialAudio.unlock().then((readyCtx) => {
          if (readyCtx) spatialAudio.playImpactSfx(impact, pos);
        });
        return;
      }

      const ctx = this.ensureContext();
      if (!ctx) return;

      switch (name) {
        case 'countdown':
          this.tone(ctx, 660, 0, 0.09, 'triangle', 0.18);
          break;
        case 'go':
          this.tone(ctx, 880, 0, 0.16, 'triangle', 0.22);
          this.tone(ctx, 1320, 0.02, 0.18, 'sine', 0.16);
          break;
        case 'safe':
          this.tone(ctx, 740, 0, 0.1, 'sine', 0.16);
          this.tone(ctx, 988, 0.08, 0.12, 'sine', 0.16);
          break;
        case 'resolveSafe':
          this.tone(ctx, 660, 0, 0.14, 'sine', 0.18);
          this.tone(ctx, 880, 0.09, 0.16, 'sine', 0.18);
          this.tone(ctx, 1320, 0.18, 0.2, 'sine', 0.16);
          break;
        case 'join':
          this.tone(ctx, 520, 0, 0.08, 'sine', 0.14);
          this.tone(ctx, 780, 0.07, 0.1, 'sine', 0.14);
          break;
        case 'click':
          this.tone(ctx, 440, 0, 0.04, 'square', 0.08);
          break;
        case 'emote':
          this.tone(ctx, 660, 0, 0.08, 'sine', 0.14);
          this.tone(ctx, 880, 0.06, 0.1, 'sine', 0.12);
          this.tone(ctx, 1100, 0.12, 0.12, 'sine', 0.1);
          break;
        case 'throw':
          this.noiseBurst(ctx, 0, 0.15, 0.12, 400, 'lowpass');
          this.tone(ctx, 200, 0.15, 0.08, 'sine', 0.15);
          break;
        case 'kick':
          this.noiseBurst(ctx, 0, 0.11, 0.14, 520, 'bandpass');
          this.tone(ctx, 185, 0, 0.10, 'triangle', 0.18);
          break;
        case 'dropWeapon':
          this.tone(ctx, 360, 0, 0.06, 'triangle', 0.12);
          this.tone(ctx, 240, 0.05, 0.08, 'sine', 0.14);
          break;
        case 'climb':
          this.tone(ctx, 320, 0, 0.07, 'sine', 0.14);
          this.tone(ctx, 480, 0.06, 0.09, 'triangle', 0.16);
          break;
        case 'commandoRoll':
          this.noiseBurst(ctx, 0, 0.18, 0.12, 340, 'lowpass');
          this.tone(ctx, 260, 0.02, 0.12, 'sine', 0.14);
          break;
        case 'dizzy':
          this.tone(ctx, 300, 0, 0.3, 'sawtooth', 0.1);
          this.tone(ctx, 280, 0.05, 0.35, 'triangle', 0.08);
          break;
        case 'exhausted':
          this.noiseBurst(ctx, 0, 0.4, 0.08, 200, 'lowpass');
          break;
        case 'squish':
          this.tone(ctx, 220, 0, 0.08, 'sine', 0.12);
          this.tone(ctx, 180, 0.03, 0.1, 'triangle', 0.1);
          break;
        default:
          break;
      }
    } catch {
      // Audio is best-effort; never let it break gameplay.
    }
  }
}

export const sound = new SoundEngine();
export const SOUND_MUTE_EVENT = MUTE_EVENT;
