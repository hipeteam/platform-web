import { afterEach, describe, expect, it, vi } from 'vitest';
import { PLUSHIES } from '../../theme';
import { sound } from '../sound';
import { IMPACT_SFX_NAMES, spatialAudio, type ImpactSfxName } from '../../engine/audio';
import { synthesizeImpactSfx } from '../../engine/audio/impactSfxSynth';

describe('Weight class (Task: Weight Classes frontend)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('all 14 plushies have weightClass defined', () => {
    expect(PLUSHIES).toHaveLength(14);
    for (const p of PLUSHIES) {
      expect(['light', 'medium', 'heavy']).toContain(p.weightClass);
    }
  });

  it('heavy plushies have lower voice pitch than light plushies', () => {
    const heavy = PLUSHIES.filter((p) => p.weightClass === 'heavy');
    const light = PLUSHIES.filter((p) => p.weightClass === 'light');
    const heavyAvgPitch =
      heavy.reduce((sum, p) => sum + p.voicePitch, 0) / heavy.length;
    const lightAvgPitch =
      light.reduce((sum, p) => sum + p.voicePitch, 0) / light.length;
    expect(heavyAvgPitch).toBeLessThan(lightAvgPitch);
  });

  it('bu (Khủng Long) is heavy with low pitch', () => {
    const bu = PLUSHIES.find((p) => p.id === 'bu');
    expect(bu).toBeDefined();
    expect(bu!.weightClass).toBe('heavy');
    expect(bu!.voicePitch).toBeLessThan(1.0);
  });

  it('mochi (Thỏ) is light with high pitch', () => {
    const mochi = PLUSHIES.find((p) => p.id === 'mochi');
    expect(mochi).toBeDefined();
    expect(mochi!.weightClass).toBe('light');
    expect(mochi!.voicePitch).toBeGreaterThan(1.0);
  });

  it('playPlushieGrunt does not throw for any weight class', () => {
    for (const p of PLUSHIES) {
      expect(() => sound.playPlushieGrunt(p, 'hurt')).not.toThrow();
      expect(() => sound.playPlushieGrunt(p, 'happy')).not.toThrow();
      expect(() => sound.playPlushieGrunt(p, 'ko')).not.toThrow();
    }
  });

  it('playPlushieGrunt forwards effectivePitch > 1.0 for light plushies and < 1.0 for heavy plushies', () => {
    const spy = vi.spyOn(spatialAudio, 'playSpeciesVocal');
    const mochi = PLUSHIES.find((p) => p.id === 'mochi')!;
    const bu = PLUSHIES.find((p) => p.id === 'bu')!;

    sound.playPlushieGrunt(mochi, 'happy', { x: 1, y: 0, z: 2 });
    sound.playPlushieGrunt(bu, 'hurt', { x: -1, y: 0, z: 2 });

    expect(spy).toHaveBeenCalledTimes(2);
    const mochiPitch = spy.mock.calls[0]?.[3] as number | undefined;
    const buPitch = spy.mock.calls[1]?.[3] as number | undefined;

    expect(typeof mochiPitch).toBe('number');
    expect(typeof buPitch).toBe('number');
    expect(mochiPitch!).toBeGreaterThan(1.0);
    expect(buPitch!).toBeLessThan(1.0);
    expect(mochiPitch!).toBeCloseTo((mochi.voicePitch ?? 1.0) + 0.15, 5);
    expect(buPitch!).toBeCloseTo((bu.voicePitch ?? 1.0) - 0.15, 5);
  });

  it('supports all 6 new tactical Foley SFX cleanly via spatialAudio and sound facade', () => {
    const foleySfx: ImpactSfxName[] = [
      'footstep_plush',
      'cloth_rustle',
      'ice_skid',
      'slime_squelch',
      'camera_shutter',
      'exhausted_pant',
    ];
    for (const sfx of foleySfx) {
      expect(IMPACT_SFX_NAMES).toContain(sfx);
      expect(() => spatialAudio.playImpactSfx(sfx, { x: 0, y: 0.5, z: 0 })).not.toThrow();
      expect(() => sound.play(sfx, { x: 0, y: 0.5, z: 0 })).not.toThrow();

      const playTone = vi.fn();
      const playNoise = vi.fn();
      const mockCtx = { currentTime: 0 } as unknown as AudioContext;
      const mockTarget = {} as unknown as AudioNode;
      synthesizeImpactSfx(mockCtx, mockTarget, sfx, { playTone, playNoise });
      expect(playTone.mock.calls.length + playNoise.mock.calls.length).toBeGreaterThan(0);
    }
  });
});
