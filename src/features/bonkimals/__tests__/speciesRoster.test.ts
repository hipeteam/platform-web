import { describe, expect, it } from 'vitest';
import { PLUSHIES } from '../theme';
import { getPlushieStats } from '../engine/plushieStats';
import {
  resolveSpeciesVocalProfile,
} from '../engine/audio/audioSynthPresets';
import { getPlushieGlbUrl } from '../three/plushieGlbLoader';
import { resolveClipNameForAction } from '../three/rigPoseMath';
import { resolveSpeciesId, SPECIES_VISUAL_DEFAULTS } from '../three/plushieSculptMath';

const SPECIES_IDS = [
  'bo',
  'miu',
  'mochi',
  'bep',
  'com',
  'bong',
  'hatde',
  'bu',
  'bang',
  'suong',
  'gai',
  'bot',
  'li',
  'mai',
] as const;

const NEW_SPECIES_IDS = ['bang', 'suong', 'gai', 'bot', 'li', 'mai'] as const;

describe('Bonkimals species roster', () => {
  it('exposes all 14 playable species in stable roster order', () => {
    expect(PLUSHIES.map(({ id }) => id)).toEqual(SPECIES_IDS);
  });

  it('resolves model, visual, stats, voice, and skill data for each new species', () => {
    for (const id of NEW_SPECIES_IDS) {
      expect(resolveSpeciesId(id)).toBe(id);
      expect(Object.keys(SPECIES_VISUAL_DEFAULTS)).toContain(id);
      expect(getPlushieGlbUrl(id)).toBe(`/assets/bonkimals/models/${id}.glb`);
      expect(getPlushieStats(id).id).toBe(id);
      expect(resolveSpeciesVocalProfile(id).speciesId).toBe(id);
      expect(resolveClipNameForAction('skill', id, 0)).toEqual({
        clipName: `skill_${id}`,
        loop: false,
      });
    }
  });
});
