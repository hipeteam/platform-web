import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  BONKIMALS_TUTORIAL_STORAGE_KEY,
  BonkimalsTutorialModal,
  TUTORIAL_DURATION_SEC,
  TUTORIAL_STEPS,
  createInitialTutorialState,
  isTutorialCompleted,
  markTutorialCompleted,
  resolveAutoTutorialStep,
  tutorialReducer,
} from '../components/BonkimalsTutorialModal';

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };
}

describe('BonkimalsTutorialModal (Party Animals Physics Combat Guide)', () => {
  it('defines 5 interactive tutorial steps covering pure Party Animals physics combat with zero Color Rush / Chaos Card references', () => {
    expect(TUTORIAL_DURATION_SEC).toBe(45);
    expect(TUTORIAL_STEPS).toHaveLength(5);
    expect(TUTORIAL_STEPS.map((s) => s.id)).toEqual([
      'move_jump_dash',
      'combat_ko',
      'grab_carry',
      'weapons_arenas',
      'mash_ghost_settings',
    ]);

    const allCopy = TUTORIAL_STEPS.map((s) => `${s.titleVi} ${s.titleEn} ${s.descVi} ${s.descEn}`).join(' ').toLowerCase();
    expect(allCopy).not.toContain('color rush');
    expect(allCopy).not.toContain('chaos card');
    expect(allCopy).toContain('dropkick');
    expect(allCopy).toContain('ledge');
  });

  it('auto-advances steps across the 45s countdown and marks complete at 0s', () => {
    expect(resolveAutoTutorialStep(45)).toBe(0);
    expect(resolveAutoTutorialStep(36)).toBe(1);
    expect(resolveAutoTutorialStep(27)).toBe(2);
    expect(resolveAutoTutorialStep(18)).toBe(3);
    expect(resolveAutoTutorialStep(9)).toBe(4);

    let state = createInitialTutorialState();
    expect(state.remainingSec).toBe(45);
    expect(state.completed).toBe(false);

    for (let i = 0; i < 45; i += 1) {
      state = tutorialReducer(state, { type: 'TICK' });
    }
    expect(state.remainingSec).toBe(0);
    expect(state.stepIdx).toBe(4);
    expect(state.completed).toBe(true);
  });

  it('tracks interactive practice per step, navigates all 5 steps, and persists completion to localStorage', () => {
    let state = createInitialTutorialState();

    for (let i = 0; i < TUTORIAL_STEPS.length; i += 1) {
      state = tutorialReducer(state, { type: 'PRACTICE' });
      expect(state.practiced[TUTORIAL_STEPS[i].id]).toBe(true);
      state = tutorialReducer(state, { type: 'NEXT' });
    }
    expect(state.completed).toBe(true);

    const storage = createMemoryStorage();
    expect(isTutorialCompleted(storage)).toBe(false);
    markTutorialCompleted(storage);
    expect(storage.getItem(BONKIMALS_TUTORIAL_STORAGE_KEY)).toBe('1');
    expect(isTutorialCompleted(storage)).toBe(true);
  });

  it('renders cleanly when closed in SSR/Node without errors', () => {
    const html = renderToStaticMarkup(
      <BonkimalsTutorialModal open={false} vi={true} reducedMotion={true} onClose={() => undefined} />,
    );
    expect(html).not.toContain('bonkimals-tutorial-modal');
  });

  it('documents Party Animals PC controls & combos cleanly', () => {
    const allKeys = TUTORIAL_STEPS.flatMap((s) => s.keys).join(' | ');
    expect(allKeys).toContain('WASD');
    expect(allKeys).toContain('Shift');
    expect(allKeys).toContain('Space');
    expect(allKeys).toContain('LMB / J');
    expect(allKeys).toContain('Space + RMB / K');
    expect(allKeys).toContain('Giữ RMB / E');
    expect(allKeys).toContain('Cuộn chuột / L');
  });
});
