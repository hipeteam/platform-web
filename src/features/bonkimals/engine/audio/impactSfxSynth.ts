import type { ImpactSfxName } from './audioSynthPresets';

export interface SynthOps {
  playTone: (
    ctx: AudioContext,
    target: AudioNode,
    startHz: number,
    endHz: number,
    startAt: number,
    durationSec: number,
    type: OscillatorType,
    peak: number,
  ) => void;
  playNoise: (
    ctx: AudioContext,
    target: AudioNode,
    startAt: number,
    durationSec: number,
    peak: number,
    filterHz: number,
    filterType: BiquadFilterType,
  ) => void;
}

export function synthesizeImpactSfx(
  ctx: AudioContext,
  target: AudioNode,
  name: ImpactSfxName,
  ops: SynthOps,
): void {
  const now = ctx.currentTime;
  switch (name) {
    case 'plush_thud':
      ops.playTone(ctx, target, 145, 72, now, 0.14, 'sine', 0.34);
      ops.playNoise(ctx, target, now, 0.09, 0.16, 260, 'lowpass');
      break;
    case 'heavy_slap':
      ops.playTone(ctx, target, 360, 140, now, 0.09, 'triangle', 0.32);
      ops.playNoise(ctx, target, now, 0.06, 0.24, 1300, 'bandpass');
      break;
    case 'toy_hammer':
      ops.playTone(ctx, target, 130, 58, now, 0.17, 'sine', 0.38);
      ops.playTone(ctx, target, 820, 620, now + 0.015, 0.09, 'triangle', 0.22);
      ops.playNoise(ctx, target, now, 0.1, 0.2, 420, 'lowpass');
      break;
    case 'frying_pan_clang':
      [520, 795, 1180, 1690].forEach((freq, idx) => {
        ops.playTone(ctx, target, freq, freq * 0.99, now, 0.26 - idx * 0.03, 'triangle', 0.18 / (idx + 1));
      });
      ops.playNoise(ctx, target, now, 0.04, 0.18, 2400, 'highpass');
      break;
    case 'freeze_ray':
      ops.playTone(ctx, target, 1480, 760, now, 0.22, 'sine', 0.18);
      ops.playTone(ctx, target, 2240, 1820, now + 0.04, 0.2, 'triangle', 0.12);
      ops.playNoise(ctx, target, now, 0.2, 0.12, 3400, 'highpass');
      break;
    case 'taser_zap':
      ops.playTone(ctx, target, 620, 440, now, 0.14, 'sawtooth', 0.16);
      ops.playTone(ctx, target, 980, 710, now + 0.03, 0.12, 'square', 0.11);
      ops.playNoise(ctx, target, now, 0.14, 0.15, 2800, 'bandpass');
      break;
    case 'bomb_boom':
      ops.playTone(ctx, target, 115, 34, now, 0.36, 'sine', 0.48);
      ops.playNoise(ctx, target, now, 0.38, 0.36, 360, 'lowpass');
      break;
    case 'bubble_pop':
      ops.playTone(ctx, target, 520, 1380, now, 0.055, 'sine', 0.25);
      break;
    case 'water_splash':
      ops.playNoise(ctx, target, now, 0.24, 0.24, 1150, 'bandpass');
      ops.playTone(ctx, target, 380, 210, now + 0.02, 0.11, 'sine', 0.14);
      break;
    case 'grab_latch':
      ops.playTone(ctx, target, 320, 520, now, 0.05, 'triangle', 0.2);
      break;
    case 'ko_ding':
      ops.playTone(ctx, target, 1046.5, 1046.5, now, 0.38, 'sine', 0.28);
      ops.playTone(ctx, target, 1568.0, 1568.0, now + 0.08, 0.36, 'sine', 0.2);
      break;
    case 'crowd_cheer':
      ops.playNoise(ctx, target, now, 0.65, 0.22, 1400, 'bandpass');
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        ops.playTone(ctx, target, freq, freq, now + idx * 0.04, 0.35, 'triangle', 0.12);
      });
      break;
    case 'footstep_plush':
      ops.playTone(ctx, target, 118, 62, now, 0.065, 'sine', 0.14);
      ops.playNoise(ctx, target, now, 0.05, 0.1, 340, 'lowpass');
      break;
    case 'cloth_rustle':
      ops.playNoise(ctx, target, now, 0.075, 0.13, 1900, 'bandpass');
      ops.playNoise(ctx, target, now + 0.035, 0.065, 0.1, 2650, 'bandpass');
      break;
    case 'ice_skid':
      ops.playNoise(ctx, target, now, 0.22, 0.15, 3600, 'highpass');
      ops.playTone(ctx, target, 1680, 1120, now + 0.01, 0.18, 'sine', 0.07);
      break;
    case 'slime_squelch':
      ops.playTone(ctx, target, 190, 470, now, 0.11, 'sine', 0.2);
      ops.playNoise(ctx, target, now, 0.12, 0.16, 720, 'bandpass');
      ops.playTone(ctx, target, 520, 310, now + 0.07, 0.06, 'triangle', 0.12);
      break;
    case 'camera_shutter':
      ops.playNoise(ctx, target, now, 0.03, 0.22, 2800, 'highpass');
      ops.playTone(ctx, target, 1480, 680, now, 0.025, 'square', 0.14);
      ops.playTone(ctx, target, 920, 440, now + 0.045, 0.04, 'triangle', 0.15);
      break;
    case 'exhausted_pant':
      ops.playNoise(ctx, target, now, 0.11, 0.13, 540, 'bandpass');
      ops.playTone(ctx, target, 210, 165, now, 0.09, 'sine', 0.07);
      ops.playNoise(ctx, target, now + 0.17, 0.11, 0.11, 480, 'bandpass');
      ops.playTone(ctx, target, 195, 150, now + 0.17, 0.09, 'sine', 0.06);
      break;
  }
}
