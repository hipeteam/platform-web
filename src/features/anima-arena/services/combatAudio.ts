/**
 * Advanced Procedural Web Audio Engine for Anima Arena 3v3
 * - 100% Zero external audio files (0 KB network overhead, zero 404s, deterministic)
 * - 9-Element Specific Skill Sound Effects (Fire, Water, Ice, Lightning, Nature, Earth, Wind, Dark, Light)
 * - Dynamic Procedural Battle BGM (124 BPM battle pulse & rhythmic percussion)
 * - Victory / Defeat themes & Impact / Shield / Revive soundscapes
 * - Persistent Mute / Volume preferences in localStorage
 */

import type { BeastElement } from '../types/beast.types';

export interface AudioSettings {
  isMuted: boolean;
  sfxVolume: number; // 0.0 to 1.0
  bgmVolume: number; // 0.0 to 1.0
  bgmEnabled: boolean;
}

const STORAGE_KEY_AUDIO = 'anima_arena_audio_settings_v1';

export class CombatAudioEngine {
  private ctx: AudioContext | null = null;
  private sfxGainNode: GainNode | null = null;
  private bgmGainNode: GainNode | null = null;
  private masterGainNode: GainNode | null = null;

  private isMuted: boolean = false;
  private sfxVolume: number = 0.75;
  private bgmVolume: number = 0.40;
  private bgmEnabled: boolean = true;

  // BGM Loop State
  private bgmIntervalId: number | null = null;
  private bgmStep: number = 0;
  private isBgmPlaying: boolean = false;

  constructor() {
    this.loadSettings();
  }

  private loadSettings() {
    try {
      if (typeof localStorage === 'undefined') return;
      const saved = localStorage.getItem(STORAGE_KEY_AUDIO);
      if (saved) {
        const parsed: AudioSettings = JSON.parse(saved);
        if (typeof parsed.isMuted === 'boolean') this.isMuted = parsed.isMuted;
        if (typeof parsed.sfxVolume === 'number') this.sfxVolume = Math.max(0, Math.min(1, parsed.sfxVolume));
        if (typeof parsed.bgmVolume === 'number') this.bgmVolume = Math.max(0, Math.min(1, parsed.bgmVolume));
        if (typeof parsed.bgmEnabled === 'boolean') this.bgmEnabled = parsed.bgmEnabled;
      }
    } catch {
      // fallback to defaults
    }
  }

  public saveSettings() {
    try {
      if (typeof localStorage === 'undefined') return;
      const data: AudioSettings = {
        isMuted: this.isMuted,
        sfxVolume: this.sfxVolume,
        bgmVolume: this.bgmVolume,
        bgmEnabled: this.bgmEnabled,
      };
      localStorage.setItem(STORAGE_KEY_AUDIO, JSON.stringify(data));
    } catch {
      // ignore storage failure
    }
  }

  public getContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    if (typeof window === 'undefined') return null;

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      this.ctx = new AudioCtx();

      // Master Gain
      this.masterGainNode = this.ctx.createGain();
      this.masterGainNode.gain.setValueAtTime(this.isMuted ? 0 : 1, this.ctx.currentTime);
      this.masterGainNode.connect(this.ctx.destination);

      // SFX Bus
      this.sfxGainNode = this.ctx.createGain();
      this.sfxGainNode.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
      this.sfxGainNode.connect(this.masterGainNode);

      // BGM Bus
      this.bgmGainNode = this.ctx.createGain();
      this.bgmGainNode.gain.setValueAtTime(this.bgmVolume, this.ctx.currentTime);
      this.bgmGainNode.connect(this.masterGainNode);
    } catch {
      return null;
    }

    return this.ctx;
  }

  public resume() {
    const ctx = this.getContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  // =========================================================================
  // VOLUME & MUTE CONTROLS
  // =========================================================================

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGainNode && this.ctx) {
      this.masterGainNode.gain.setValueAtTime(muted ? 0 : 1, this.ctx.currentTime);
    }
    this.saveSettings();
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public toggleMute(): boolean {
    this.setMuted(!this.isMuted);
    return this.isMuted;
  }

  public setSfxVolume(vol: number) {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    if (this.sfxGainNode && this.ctx) {
      this.sfxGainNode.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
    }
    this.saveSettings();
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  public setBgmVolume(vol: number) {
    this.bgmVolume = Math.max(0, Math.min(1, vol));
    if (this.bgmGainNode && this.ctx) {
      this.bgmGainNode.gain.setValueAtTime(this.bgmVolume, this.ctx.currentTime);
    }
    this.saveSettings();
  }

  public getBgmVolume(): number {
    return this.bgmVolume;
  }

  public setBgmEnabled(enabled: boolean) {
    this.bgmEnabled = enabled;
    if (!enabled) {
      this.stopBattleBgm();
    } else {
      this.startBattleBgm();
    }
    this.saveSettings();
  }

  public getBgmEnabled(): boolean {
    return this.bgmEnabled;
  }

  // =========================================================================
  // 9 ELEMENT-SPECIFIC PROCEDURAL SOUND GENERATORS
  // =========================================================================

  /**
   * Play element-distinct skill audio:
   * Each element has a unique acoustic signature synthesized from oscillators & filters.
   */
  public playElementSkill(
    element: BeastElement,
    _category: 'physical' | 'special' | 'status' = 'special',
    isAoe: boolean = false
  ) {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;
    this.resume();

    const now = ctx.currentTime;
    const bus = this.sfxGainNode;

    try {
      switch (element) {
        // 🔥 HỎA: Cầu lửa nổ rền, sóng nhiệt nham thạch
        case 'fire': {
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const gain = ctx.createGain();

          osc.type = 'sawtooth';
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(1400, now);
          filter.frequency.exponentialRampToValueAtTime(120, now + (isAoe ? 0.48 : 0.28));

          osc.frequency.setValueAtTime(isAoe ? 180 : 320, now);
          osc.frequency.exponentialRampToValueAtTime(45, now + (isAoe ? 0.48 : 0.28));

          gain.gain.setValueAtTime(0.25, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + (isAoe ? 0.5 : 0.3));

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(bus);

          osc.start(now);
          osc.stop(now + (isAoe ? 0.52 : 0.32));
          break;
        }

        // 💧 THỦY: Thủy triều dâng, sóng nước cuộn trào
        case 'water': {
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const gain = ctx.createGain();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(320, now);
          osc.frequency.linearRampToValueAtTime(740, now + 0.12);
          osc.frequency.exponentialRampToValueAtTime(180, now + (isAoe ? 0.45 : 0.28));

          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(600, now);
          filter.Q.setValueAtTime(3, now);

          gain.gain.setValueAtTime(0.22, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + (isAoe ? 0.46 : 0.3));

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(bus);

          osc.start(now);
          osc.stop(now + (isAoe ? 0.48 : 0.32));
          break;
        }

        // ❄️ BĂNG: Tinh thể băng giá vỡ vụn, chông tuyết đanh thép
        case 'ice': {
          const osc1 = ctx.createOscillator();
          const osc2 = ctx.createOscillator();
          const gain = ctx.createGain();

          osc1.type = 'triangle';
          osc2.type = 'sine';

          // High crystalline harmonics (1600Hz + 2400Hz)
          osc1.frequency.setValueAtTime(1760, now);
          osc1.frequency.exponentialRampToValueAtTime(880, now + 0.25);
          osc2.frequency.setValueAtTime(2640, now);
          osc2.frequency.exponentialRampToValueAtTime(1320, now + 0.25);

          gain.gain.setValueAtTime(0.18, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

          osc1.connect(gain);
          osc2.connect(gain);
          gain.connect(bus);

          osc1.start(now);
          osc2.start(now);
          osc1.stop(now + 0.28);
          osc2.stop(now + 0.28);
          break;
        }

        // ⚡ LÔI: Sấm sét rạch trời, phóng điện cực nhanh
        case 'lightning': {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();

          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(1200, now);
          osc.frequency.setValueAtTime(240, now + 0.05);
          osc.frequency.setValueAtTime(980, now + 0.1);
          osc.frequency.exponentialRampToValueAtTime(40, now + (isAoe ? 0.42 : 0.26));

          gain.gain.setValueAtTime(0.3, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + (isAoe ? 0.44 : 0.28));

          osc.connect(gain);
          gain.connect(bus);

          osc.start(now);
          osc.stop(now + (isAoe ? 0.45 : 0.3));
          break;
        }

        // 🌿 MỘC: Rễ cây trồi lên, sinh mệnh thiên nhiên
        case 'nature': {
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const gain = ctx.createGain();

          osc.type = 'triangle';
          osc.frequency.setValueAtTime(260, now);
          osc.frequency.exponentialRampToValueAtTime(520, now + 0.15);
          osc.frequency.exponentialRampToValueAtTime(190, now + 0.35);

          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(800, now);

          gain.gain.setValueAtTime(0.2, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(bus);

          osc.start(now);
          osc.stop(now + 0.38);
          break;
        }

        // 🪨 THỔ: Trầm chấn mặt đất, cự thạch rơi nện
        case 'earth': {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();

          osc.type = 'square';
          osc.frequency.setValueAtTime(90, now);
          osc.frequency.exponentialRampToValueAtTime(32, now + (isAoe ? 0.45 : 0.3));

          gain.gain.setValueAtTime(0.28, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + (isAoe ? 0.46 : 0.32));

          osc.connect(gain);
          gain.connect(bus);

          osc.start(now);
          osc.stop(now + (isAoe ? 0.48 : 0.34));
          break;
        }

        // 🌪️ PHONG: Cuồng phong rít xoáy
        case 'wind': {
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const gain = ctx.createGain();

          osc.type = 'triangle';
          osc.frequency.setValueAtTime(440, now);
          osc.frequency.linearRampToValueAtTime(880, now + 0.1);
          osc.frequency.exponentialRampToValueAtTime(220, now + 0.28);

          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(750, now);
          filter.Q.setValueAtTime(4, now);

          gain.gain.setValueAtTime(0.22, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(bus);

          osc.start(now);
          osc.stop(now + 0.32);
          break;
        }

        // 🌑 ÁM: Hố đen hư không rền rĩ, âm u ma quái
        case 'dark': {
          const osc1 = ctx.createOscillator();
          const osc2 = ctx.createOscillator();
          const gain = ctx.createGain();

          osc1.type = 'sawtooth';
          osc2.type = 'sawtooth';

          // Twin detuned oscillators creating dark pulsating beat
          osc1.frequency.setValueAtTime(72, now);
          osc1.frequency.exponentialRampToValueAtTime(36, now + 0.4);
          osc2.frequency.setValueAtTime(75, now);
          osc2.frequency.exponentialRampToValueAtTime(38, now + 0.4);

          gain.gain.setValueAtTime(0.25, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

          osc1.connect(gain);
          osc2.connect(gain);
          gain.connect(bus);

          osc1.start(now);
          osc2.start(now);
          osc1.stop(now + 0.45);
          osc2.stop(now + 0.45);
          break;
        }

        // ☀️ QUANG: Thánh kiếm hoàng kim ngân vang trong trẻo
        case 'light': {
          const notes = [659.25, 987.77, 1318.51]; // E5, B5, E6 radiant chord
          notes.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + idx * 0.04);

            gain.gain.setValueAtTime(0.14, now + idx * 0.04);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.32);

            osc.connect(gain);
            gain.connect(bus);

            osc.start(now + idx * 0.04);
            osc.stop(now + idx * 0.04 + 0.35);
          });
          break;
        }
      }
    } catch {
      // Audio playback safety catch
    }
  }

  // =========================================================================
  // GENERAL COMBAT SOUND EFFECTS (Hit, Crit, Buff, Shield, Revive)
  // =========================================================================

  public playImpact(isCrit: boolean = false) {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;
    this.resume();

    const now = ctx.currentTime;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = isCrit ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(isCrit ? 220 : 140, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + (isCrit ? 0.22 : 0.14));

      gain.gain.setValueAtTime(isCrit ? 0.32 : 0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (isCrit ? 0.23 : 0.15));

      osc.connect(gain);
      gain.connect(this.sfxGainNode);

      osc.start(now);
      osc.stop(now + (isCrit ? 0.25 : 0.16));
    } catch {
      // ignore
    }
  }

  public playWhoosh() {
    this.playElementSkill('wind', 'physical');
  }

  public playHit(isCrit: boolean = false) {
    this.playImpact(isCrit);
  }

  public playFire() {
    this.playElementSkill('fire', 'special');
  }

  public playLightning() {
    this.playElementSkill('lightning', 'special');
  }

  public playWaterIce() {
    this.playElementSkill('water', 'special');
  }

  public playShield() {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;
    this.resume();

    const now = ctx.currentTime;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(580, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.2);

      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      osc.connect(gain);
      gain.connect(this.sfxGainNode);

      osc.start(now);
      osc.stop(now + 0.24);
    } catch {
      // ignore
    }
  }

  public playBuff() {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;
    this.resume();

    const now = ctx.currentTime;
    try {
      const notes = [440, 554.37, 659.25]; // A4, C#5, E5
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        const t = now + idx * 0.06;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);

        gain.gain.setValueAtTime(0.12, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

        osc.connect(gain);
        gain.connect(this.sfxGainNode!);

        osc.start(t);
        osc.stop(t + 0.24);
      });
    } catch {
      // ignore
    }
  }

  public playRevive() {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;
    this.resume();

    const now = ctx.currentTime;
    try {
      // Ascending celestial revive chime (Niết Bàn / Trùng Sinh)
      const notes = [440, 554.37, 659.25, 880, 1108.73];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        const t = now + idx * 0.08;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);

        gain.gain.setValueAtTime(0.16, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);

        osc.connect(gain);
        gain.connect(this.sfxGainNode!);

        osc.start(t);
        osc.stop(t + 0.4);
      });
    } catch {
      // ignore
    }
  }

  public playVictory() {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;
    this.resume();

    const now = ctx.currentTime;
    try {
      // Grand victory fanfare: C5, E5, G5, C6 (major chord triumph)
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        const t = now + idx * 0.12;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);

        gain.gain.setValueAtTime(0.2, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);

        osc.connect(gain);
        gain.connect(this.sfxGainNode!);

        osc.start(t);
        osc.stop(t + 0.48);
      });
    } catch {
      // ignore
    }
  }

  public playDefeat() {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;
    this.resume();

    const now = ctx.currentTime;
    try {
      // Somber descending minor tones: A4, F4, D4
      const notes = [440, 349.23, 293.66];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        const t = now + idx * 0.18;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);

        gain.gain.setValueAtTime(0.16, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);

        osc.connect(gain);
        gain.connect(this.sfxGainNode!);

        osc.start(t);
        osc.stop(t + 0.42);
      });
    } catch {
      // ignore
    }
  }

  // =========================================================================
  // DYNAMIC PROCEDURAL BATTLE BGM (Zero-Asset Web Audio Music Generator)
  // =========================================================================

  /**
   * Starts a procedural rhythmic battle BGM track.
   * Generates a 124 BPM battle pulse (Kick, Synth Bass, Shaker) that loops smoothly.
   */
  public startBattleBgm(isBossPhase: boolean = false) {
    if (!this.bgmEnabled || this.isBgmPlaying) return;
    const ctx = this.getContext();
    if (!ctx || !this.bgmGainNode) return;
    this.resume();

    this.isBgmPlaying = true;
    this.bgmStep = 0;

    const tempoBpm = isBossPhase ? 136 : 124;
    const stepIntervalMs = Math.round((60000 / tempoBpm) / 2); // 8th note steps

    // Clear any previous timer
    if (this.bgmIntervalId !== null) {
      clearInterval(this.bgmIntervalId);
      this.bgmIntervalId = null;
    }

    // Baseline chords in D minor (D3, F3, A3, G3)
    const bassNotes = [146.83, 146.83, 174.61, 146.83, 220.0, 196.0, 174.61, 146.83];

    this.bgmIntervalId = window.setInterval(() => {
      if (this.isMuted || !this.bgmEnabled || !this.ctx || !this.bgmGainNode) return;

      const now = this.ctx.currentTime;
      const step = this.bgmStep % 8;

      try {
        // 1. Kick Drum on beats 0 & 4
        if (step === 0 || step === 4) {
          const kickOsc = this.ctx.createOscillator();
          const kickGain = this.ctx.createGain();

          kickOsc.type = 'sine';
          kickOsc.frequency.setValueAtTime(110, now);
          kickOsc.frequency.exponentialRampToValueAtTime(32, now + 0.12);

          kickGain.gain.setValueAtTime(0.24, now);
          kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

          kickOsc.connect(kickGain);
          kickGain.connect(this.bgmGainNode);

          kickOsc.start(now);
          kickOsc.stop(now + 0.14);
        }

        // 2. Hi-Hat Shaker on every odd step (1, 3, 5, 7)
        if (step % 2 === 1) {
          const hatOsc = this.ctx.createOscillator();
          const hatGain = this.ctx.createGain();
          const hatFilter = this.ctx.createBiquadFilter();

          hatFilter.type = 'highpass';
          hatFilter.frequency.setValueAtTime(6000, now);

          hatOsc.type = 'sawtooth';
          hatOsc.frequency.setValueAtTime(8000, now);

          hatGain.gain.setValueAtTime(0.03, now);
          hatGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

          hatOsc.connect(hatFilter);
          hatFilter.connect(hatGain);
          hatGain.connect(this.bgmGainNode);

          hatOsc.start(now);
          hatOsc.stop(now + 0.06);
        }

        // 3. Synth Bass Groove
        const bassFreq = bassNotes[step];
        const bassOsc = this.ctx.createOscillator();
        const bassGain = this.ctx.createGain();

        bassOsc.type = isBossPhase ? 'sawtooth' : 'triangle';
        bassOsc.frequency.setValueAtTime(bassFreq, now);

        bassGain.gain.setValueAtTime(0.09, now);
        bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

        bassOsc.connect(bassGain);
        bassGain.connect(this.bgmGainNode);

        bassOsc.start(now);
        bassOsc.stop(now + 0.19);
      } catch {
        // audio timing catch
      }

      this.bgmStep = (this.bgmStep + 1) % 16;
    }, stepIntervalMs);
  }

  public stopBattleBgm() {
    this.isBgmPlaying = false;
    if (this.bgmIntervalId !== null) {
      clearInterval(this.bgmIntervalId);
      this.bgmIntervalId = null;
    }
  }

  public isBgmActive(): boolean {
    return this.isBgmPlaying;
  }
}

export const combatAudio = new CombatAudioEngine();
