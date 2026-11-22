import { getAudioContext, initializeAudioContext } from './AudioContextManager';
import {
  BGM_BASE_BPM,
  BGM_BRAWL_STEPS,
  BGM_LOBBY_STEPS,
  FINAL_30S_TEMPO_MULTIPLIER,
  midiToHz,
  resolveSpeciesVocalProfile,
  type BgmMode,
  type ImpactSfxName,
  type SpeciesVocalReaction,
} from './audioSynthPresets';
import { synthesizeImpactSfx } from './impactSfxSynth';

export interface SpatialVec3 {
  x: number;
  y: number;
  z: number;
}

const MUTED_STORAGE_KEY = 'bonkimals_muted';
const VOLUME_STORAGE_KEY = 'bonkimals_volume';

function readStoredMuted(): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    const raw = localStorage.getItem(MUTED_STORAGE_KEY);
    return raw === '1' || raw === 'true';
  } catch {
    return false;
  }
}

function writeStoredMuted(muted: boolean): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(MUTED_STORAGE_KEY, muted ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

function readStoredVolume(): number {
  try {
    if (typeof localStorage === 'undefined') return 0.78;
    const raw = localStorage.getItem(VOLUME_STORAGE_KEY);
    if (raw === null) return 0.78;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? Math.max(0, Math.min(1, parsed)) : 0.78;
  } catch {
    return 0.78;
  }
}

function writeStoredVolume(volume: number): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(VOLUME_STORAGE_KEY, volume.toFixed(3));
  } catch {
    // ignore storage errors
  }
}

export class SpatialAudioEngine {
  private muted: boolean = readStoredMuted();
  private volume: number = readStoredVolume();
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private bgmMode: BgmMode | null = null;
  private bgmTimer: ReturnType<typeof setTimeout> | null = null;
  private bgmStep = 0;
  private tempoMultiplier = 1.0;
  private listenerPos: SpatialVec3 = { x: 0, y: 8, z: 10 };

  get isMuted(): boolean { return this.muted; }
  get masterVolume(): number { return this.volume; }
  get currentTempoMultiplier(): number { return this.tempoMultiplier; }
  get activeBgmMode(): BgmMode | null { return this.bgmMode; }

  setMuted(muted: boolean): void {
    this.muted = muted;
    writeStoredMuted(muted);
    this.syncMasterGain();
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  setVolume(volume: number): void {
    const clamped = Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : 0.78;
    this.volume = clamped;
    writeStoredVolume(clamped);
    this.syncMasterGain();
  }

  setFinalSeconds(remainingSeconds: number | null | undefined): void {
    const speedUp =
      typeof remainingSeconds === 'number' &&
      Number.isFinite(remainingSeconds) &&
      remainingSeconds > 0 &&
      remainingSeconds <= 30;
    this.tempoMultiplier = speedUp ? FINAL_30S_TEMPO_MULTIPLIER : 1.0;
  }

  setTempoMultiplier(multiplier: number): void {
    this.tempoMultiplier = Number.isFinite(multiplier) ? Math.max(0.5, Math.min(2.0, multiplier)) : 1.0;
  }

  async unlock(): Promise<AudioContext | null> {
    if (typeof window === 'undefined') return null;
    try {
      const ctx = await initializeAudioContext();
      if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
      this.ensureGraph(ctx);
      return ctx;
    } catch {
      return null;
    }
  }

  setListenerPosition(x: number, y: number, z: number, forwardX = 0, forwardY = -0.5, forwardZ = -0.866): void {
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return;
    const fx = Number.isFinite(forwardX) ? forwardX : 0;
    const fy = Number.isFinite(forwardY) ? forwardY : -0.5;
    const fz = Number.isFinite(forwardZ) ? forwardZ : -0.866;
    this.listenerPos = { x, y, z };
    const ctx = getAudioContext();
    if (!ctx?.listener) return;
    const listener = ctx.listener;
    const t = Number.isFinite(ctx.currentTime) ? ctx.currentTime : 0;
    if ('positionX' in listener && listener.positionX) {
      listener.positionX.setValueAtTime(x, t);
      listener.positionY.setValueAtTime(y, t);
      listener.positionZ.setValueAtTime(z, t);
      if (listener.forwardX) {
        listener.forwardX.setValueAtTime(fx, t);
        listener.forwardY.setValueAtTime(fy, t);
        listener.forwardZ.setValueAtTime(fz, t);
      }
      if (listener.upX) {
        listener.upX.setValueAtTime(0, t);
        listener.upY.setValueAtTime(1, t);
        listener.upZ.setValueAtTime(0, t);
      }
    } else if (typeof (listener as unknown as { setPosition?: (a: number, b: number, c: number) => void }).setPosition === 'function') {
      (listener as unknown as { setPosition: (a: number, b: number, c: number) => void }).setPosition(x, y, z);
    }
  }

  getListenerPosition(): SpatialVec3 {
    return { ...this.listenerPos };
  }

  playImpactSfx(name: ImpactSfxName, pos?: SpatialVec3): void {
    if (this.muted) return;
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const target = this.createSpatialTarget(ctx, pos);
    synthesizeImpactSfx(ctx, target, name, {
      playTone: this.playTone.bind(this),
      playNoise: this.playNoise.bind(this),
    });
  }

  playSpeciesVocal(
    speciesId: string,
    reaction: SpeciesVocalReaction,
    pos?: SpatialVec3,
    pitchMultiplier = 1.0,
  ): void {
    if (this.muted) return;
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const profile = resolveSpeciesVocalProfile(speciesId);
    const target = this.createSpatialTarget(ctx, pos);
    const now = ctx.currentTime;
    const clampedPitch = Number.isFinite(pitchMultiplier)
      ? Math.max(0.5, Math.min(1.6, pitchMultiplier))
      : 1.0;

    let startHz = profile.baseHz * clampedPitch;
    let endHz = profile.baseHz * profile.chirpRatio * clampedPitch;
    let dur = profile.durationSec;

    if (reaction === 'hurt') {
      startHz *= 1.18;
      endHz = startHz * 0.72;
      dur *= 0.85;
    } else if (reaction === 'ko') {
      startHz *= 0.96;
      endHz = startHz * 0.56;
      dur *= 1.4;
    } else if (reaction === 'happy') {
      endHz = startHz * 1.42;
      this.playTone(ctx, target, endHz * 0.92, endHz * 1.15, now + dur * 0.75, dur * 0.7, profile.waveform, 0.16);
    } else if (reaction === 'skill') {
      startHz *= 1.08;
      endHz = startHz * 1.32;
      dur *= 1.15;
      this.playTone(ctx, target, startHz * 1.5, endHz * 1.5, now + 0.015, dur * 0.8, 'sine', 0.09);
    }

    const osc = ctx.createOscillator();
    osc.type = profile.waveform;
    osc.frequency.setValueAtTime(Math.max(40, startHz), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endHz), now + dur);

    // Dual-formant vocal tract filters (F1 body resonance + F2 upper plushie squeak harmonic)
    const f1Hz = Math.min(7500, Math.max(180, profile.formantHz * clampedPitch));
    const f2Hz = Math.min(9500, Math.max(380, profile.formantHz * 2.15 * clampedPitch));

    const filter1 = ctx.createBiquadFilter();
    filter1.type = 'bandpass';
    filter1.frequency.setValueAtTime(f1Hz, now);
    filter1.Q.value = 1.8;

    const gain1 = ctx.createGain();
    gain1.gain.setValueAtTime(0.0001, now);
    gain1.gain.exponentialRampToValueAtTime(0.2, now + 0.015);
    gain1.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const filter2 = ctx.createBiquadFilter();
    filter2.type = 'bandpass';
    filter2.frequency.setValueAtTime(f2Hz, now);
    filter2.Q.value = 2.6;

    const gain2 = ctx.createGain();
    gain2.gain.setValueAtTime(0.0001, now);
    gain2.gain.exponentialRampToValueAtTime(0.11, now + 0.012);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.92);

    osc.connect(filter1);
    filter1.connect(gain1);
    gain1.connect(target);

    osc.connect(filter2);
    filter2.connect(gain2);
    gain2.connect(target);

    if (reaction === 'effort' || reaction === 'hurt' || reaction === 'ko') {
      this.playNoise(ctx, target, now, Math.min(0.12, dur * 0.65), 0.065, f1Hz * 1.15, 'bandpass');
    }

    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  startBgm(mode: BgmMode): void {
    if (this.bgmMode === mode && this.bgmTimer !== null) return;
    this.stopBgm();
    this.bgmMode = mode;
    this.bgmStep = 0;

    const scheduleNext = () => {
      if (this.bgmMode !== mode) return;
      const effectiveBpm = BGM_BASE_BPM[mode] * this.tempoMultiplier;
      const stepMs = (60 / effectiveBpm / 2) * 1000;
      if (!this.muted) {
        const ctx = this.getReadyContext();
        if (ctx && this.bgmGain) this.playBgmStep(ctx, mode, this.bgmStep);
      }
      this.bgmStep = (this.bgmStep + 1) % 16;
      this.bgmTimer = setTimeout(scheduleNext, stepMs);
    };
    scheduleNext();
  }

  stopBgm(): void {
    this.bgmMode = null;
    if (this.bgmTimer !== null) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  dispose(): void {
    this.stopBgm();
    this.masterGain?.disconnect();
    this.sfxGain?.disconnect();
    this.bgmGain?.disconnect();
    this.masterGain = null;
    this.sfxGain = null;
    this.bgmGain = null;
    this.noiseBuffer = null;
  }

  private getReadyContext(): AudioContext | null {
    const ctx = getAudioContext();
    if (!ctx || ctx.state === 'closed') return null;
    this.ensureGraph(ctx);
    return ctx;
  }

  private ensureGraph(ctx: AudioContext): void {
    if (this.masterGain && this.sfxGain && this.bgmGain) return;
    this.masterGain = ctx.createGain();
    this.sfxGain = ctx.createGain();
    this.bgmGain = ctx.createGain();
    this.sfxGain.gain.value = 0.85;
    this.bgmGain.gain.value = 0.24;
    this.syncMasterGain();
    this.sfxGain.connect(this.masterGain);
    this.bgmGain.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);
  }

  private syncMasterGain(): void {
    if (this.masterGain) this.masterGain.gain.value = this.muted ? 0 : this.volume;
  }

  private createSpatialTarget(ctx: AudioContext, pos?: SpatialVec3): AudioNode {
    const dest = this.sfxGain ?? ctx.destination;
    if (
      !pos ||
      !Number.isFinite(pos.x) ||
      !Number.isFinite(pos.y) ||
      !Number.isFinite(pos.z) ||
      typeof ctx.createPanner !== 'function'
    ) {
      return dest;
    }
    const panner = ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 2.5;
    panner.maxDistance = 32;
    panner.rolloffFactor = 0.9;
    const t = Number.isFinite(ctx.currentTime) ? ctx.currentTime : 0;
    if ('positionX' in panner && panner.positionX) {
      panner.positionX.setValueAtTime(pos.x, t);
      panner.positionY.setValueAtTime(pos.y, t);
      panner.positionZ.setValueAtTime(pos.z, t);
    } else if (typeof (panner as unknown as { setPosition?: (a: number, b: number, c: number) => void }).setPosition === 'function') {
      (panner as unknown as { setPosition: (a: number, b: number, c: number) => void }).setPosition(pos.x, pos.y, pos.z);
    }
    panner.connect(dest);
    return panner;
  }

  private playTone(
    ctx: AudioContext,
    target: AudioNode,
    startHz: number,
    endHz: number,
    startAt: number,
    durationSec: number,
    type: OscillatorType,
    peak: number,
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, startHz), startAt);
    if (Math.abs(endHz - startHz) > 0.5) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endHz), startAt + durationSec);
    }
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), startAt + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSec);
    osc.connect(gain);
    gain.connect(target);
    osc.start(startAt);
    osc.stop(startAt + durationSec + 0.02);
  }

  private playNoise(
    ctx: AudioContext,
    target: AudioNode,
    startAt: number,
    durationSec: number,
    peak: number,
    filterHz: number,
    filterType: BiquadFilterType,
  ): void {
    if (!this.noiseBuffer || this.noiseBuffer.sampleRate !== ctx.sampleRate) {
      const len = Math.max(1024, Math.floor(ctx.sampleRate * 0.75));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buf;
    }
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = filterHz;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), startAt + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSec);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(target);
    src.start(startAt);
    src.stop(startAt + durationSec + 0.02);
  }

  private playBgmStep(ctx: AudioContext, mode: BgmMode, step: number): void {
    const dest = this.bgmGain;
    if (!dest) return;
    const now = ctx.currentTime;
    if (mode === 'lobby') {
      const entry = BGM_LOBBY_STEPS[step % BGM_LOBBY_STEPS.length];
      if (entry.lead > 0) this.playTone(ctx, dest, midiToHz(entry.lead), midiToHz(entry.lead), now, 0.18, 'sine', 0.14);
      if (entry.bass > 0) this.playTone(ctx, dest, midiToHz(entry.bass), midiToHz(entry.bass), now, 0.24, 'triangle', 0.12);
    } else {
      const entry = BGM_BRAWL_STEPS[step % BGM_BRAWL_STEPS.length];
      if (entry.lead > 0) this.playTone(ctx, dest, midiToHz(entry.lead), midiToHz(entry.lead), now, 0.13, 'triangle', entry.accent ? 0.18 : 0.12);
      if (entry.bass > 0) this.playTone(ctx, dest, midiToHz(entry.bass), midiToHz(entry.bass), now, 0.15, 'sawtooth', 0.08);
    }
  }
}

export const spatialAudio = new SpatialAudioEngine();
