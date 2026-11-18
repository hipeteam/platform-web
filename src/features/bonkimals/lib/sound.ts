// Lightweight WebAudio sound effects for Bonkimals Color Rush.
// - No assets: every SFX is synthesized from oscillators + gain envelopes.
// - The AudioContext is created lazily on the first user gesture (autoplay-safe).
// - Mute state persists in localStorage and broadcasts a `hc-sound-muted` event.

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
  | 'emote'
  | 'pickup'
  | 'throw'
  | 'dizzy'
  | 'exhausted'
  | 'victory'
  | 'squish'
  | 'pop'
  | 'hammer'
  | 'splash';

const MUTE_KEY = 'hc-muted';
const MUTE_EVENT = 'hc-sound-muted';

type AudioContextCtor = typeof AudioContext;

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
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

  get muted(): boolean {
    return this._muted;
  }

  setMuted(muted: boolean): void {
    this._muted = muted;
    writeMuted(muted);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(MUTE_EVENT, { detail: muted }));
    }
  }

  toggle(): void {
    this.setMuted(!this._muted);
  }

  /** Call from a click/keydown handler so browsers allow audio playback. */
  unlock(): void {
    this.ensureContext();
  }

  private ensureContext(): AudioContext | null {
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
    const bufferSize = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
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

  play(name: SfxName): void {
    if (this._muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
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
        case 'resolveHit':
          this.tone(ctx, 150, 0, 0.26, 'sawtooth', 0.16);
          this.tone(ctx, 90, 0.04, 0.28, 'square', 0.1);
          break;
        case 'finish':
          this.tone(ctx, 523, 0, 0.16, 'triangle', 0.2);
          this.tone(ctx, 659, 0.14, 0.16, 'triangle', 0.2);
          this.tone(ctx, 784, 0.28, 0.18, 'triangle', 0.2);
          this.tone(ctx, 1046, 0.42, 0.28, 'sine', 0.2);
          break;
        case 'join':
          this.tone(ctx, 520, 0, 0.08, 'sine', 0.14);
          this.tone(ctx, 780, 0.07, 0.1, 'sine', 0.14);
          break;
        case 'click':
          this.tone(ctx, 440, 0, 0.04, 'square', 0.08);
          break;

        // New Party Animals sounds
        case 'bump':
          // Heavy squishy impact
          this.tone(ctx, 180, 0, 0.12, 'sine', 0.25);
          this.tone(ctx, 120, 0.02, 0.15, 'triangle', 0.2);
          this.noiseBurst(ctx, 0, 0.08, 0.15, 200, 'lowpass');
          break;
        case 'slap':
          // Sharp bouncy slap
          this.tone(ctx, 320, 0, 0.06, 'square', 0.22);
          this.tone(ctx, 480, 0.01, 0.08, 'triangle', 0.18);
          this.noiseBurst(ctx, 0, 0.05, 0.12, 800, 'highpass');
          break;
        case 'emote':
          // Cheerful chime
          this.tone(ctx, 660, 0, 0.08, 'sine', 0.14);
          this.tone(ctx, 880, 0.06, 0.1, 'sine', 0.12);
          this.tone(ctx, 1100, 0.12, 0.12, 'sine', 0.1);
          break;
        case 'pickup':
          // Pop sound for grabbing item
          this.tone(ctx, 800, 0, 0.04, 'sine', 0.18);
          this.tone(ctx, 1200, 0.02, 0.06, 'sine', 0.14);
          break;
        case 'throw':
          // Whoosh + thud
          this.noiseBurst(ctx, 0, 0.15, 0.12, 400, 'lowpass');
          this.tone(ctx, 200, 0.15, 0.08, 'sine', 0.15);
          break;
        case 'dizzy':
          // Spiral wobble
          this.tone(ctx, 300, 0, 0.3, 'sawtooth', 0.1);
          this.tone(ctx, 280, 0.05, 0.35, 'triangle', 0.08);
          this.tone(ctx, 260, 0.1, 0.4, 'sine', 0.06);
          break;
        case 'exhausted':
          // Heavy breathing
          this.noiseBurst(ctx, 0, 0.4, 0.08, 200, 'lowpass');
          this.noiseBurst(ctx, 0.5, 0.4, 0.06, 180, 'lowpass');
          break;
        case 'victory':
          // Fanfare
          this.tone(ctx, 523, 0, 0.12, 'triangle', 0.2);
          this.tone(ctx, 659, 0.1, 0.12, 'triangle', 0.2);
          this.tone(ctx, 784, 0.2, 0.12, 'triangle', 0.2);
          this.tone(ctx, 1046, 0.3, 0.25, 'sine', 0.22);
          this.tone(ctx, 1318, 0.5, 0.3, 'sine', 0.18);
          break;
        case 'squish':
          // Soft squish for movement
          this.tone(ctx, 220, 0, 0.08, 'sine', 0.12);
          this.tone(ctx, 180, 0.03, 0.1, 'triangle', 0.1);
          break;
        case 'pop':
          // Bubble pop
          this.tone(ctx, 1000, 0, 0.03, 'sine', 0.2);
          this.tone(ctx, 1500, 0.01, 0.04, 'sine', 0.15);
          break;
        case 'hammer':
          // Squeaky heavy toy hammer bonk
          this.tone(ctx, 140, 0, 0.14, 'sine', 0.28);
          this.tone(ctx, 760, 0.02, 0.08, 'triangle', 0.16);
          this.noiseBurst(ctx, 0, 0.09, 0.18, 320, 'lowpass');
          break;
        case 'splash':
          // Water balloon / tub splash
          this.noiseBurst(ctx, 0, 0.18, 0.2, 1100, 'bandpass');
          this.tone(ctx, 360, 0.01, 0.12, 'sine', 0.14);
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