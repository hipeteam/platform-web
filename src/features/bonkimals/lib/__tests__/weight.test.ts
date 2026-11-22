import { describe, expect, it } from 'vitest';
import { PLUSHIES } from '../../theme';
import { sound } from '../sound';

describe('Weight class (Task: Weight Classes frontend)', () => {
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
});
