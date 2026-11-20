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

describe('BonkimalsTutorialModal (45s quick tutorial)', () => {
  it('defines 6 interactive tutorial steps covering move, combat/KO, dual grab, weapons/ghost, arena/chaos, and settings/remap', () => {
    expect(TUTORIAL_DURATION_SEC).toBe(45);
    expect(TUTORIAL_STEPS).toHaveLength(6);
    expect(TUTORIAL_STEPS.map((s) => s.id)).toEqual([
      'move_jump_dash',
      'combat_ko',
      'grab_carry',
      'weapons_ghost',
      'arena_chaos',
      'settings_remap',
    ]);
  });

  it('auto-advances steps across the 45s countdown and marks complete at 0s', () => {
    expect(resolveAutoTutorialStep(45)).toBe(0);
    expect(resolveAutoTutorialStep(38)).toBe(1);
    expect(resolveAutoTutorialStep(31)).toBe(2);
    expect(resolveAutoTutorialStep(24)).toBe(3);
    expect(resolveAutoTutorialStep(17)).toBe(4);
    expect(resolveAutoTutorialStep(10)).toBe(5);

    let state = createInitialTutorialState();
    expect(state.remainingSec).toBe(45);
    expect(state.completed).toBe(false);

    for (let i = 0; i < 45; i += 1) {
      state = tutorialReducer(state, { type: 'TICK' });
    }
    expect(state.remainingSec).toBe(0);
    expect(state.stepIdx).toBe(5);
    expect(state.completed).toBe(true);
  });

  it('tracks interactive practice per step, navigates all 6 steps, and persists completion to localStorage', () => {
    let state = createInitialTutorialState();

    // Practice step 1 & move next
    state = tutorialReducer(state, { type: 'PRACTICE' });
    expect(state.practiced.move_jump_dash).toBe(true);
    state = tutorialReducer(state, { type: 'NEXT' });
    expect(state.stepIdx).toBe(1);

    // Practice step 2 & move next
    state = tutorialReducer(state, { type: 'PRACTICE' });
    expect(state.practiced.combat_ko).toBe(true);
    state = tutorialReducer(state, { type: 'NEXT' });
    expect(state.stepIdx).toBe(2);

    // Step 3 -> Step 4
    state = tutorialReducer(state, { type: 'PRACTICE' });
    expect(state.practiced.grab_carry).toBe(true);
    state = tutorialReducer(state, { type: 'NEXT' });
    expect(state.stepIdx).toBe(3);

    // Practice step 4 -> step 5
    state = tutorialReducer(state, { type: 'PRACTICE' });
    expect(state.practiced.weapons_ghost).toBe(true);
    state = tutorialReducer(state, { type: 'NEXT' });
    expect(state.stepIdx).toBe(4);

    // Practice step 5 -> step 6
    state = tutorialReducer(state, { type: 'PRACTICE' });
    expect(state.practiced.arena_chaos).toBe(true);
    state = tutorialReducer(state, { type: 'NEXT' });
    expect(state.stepIdx).toBe(5);

    // Practice step 6 & finish
    state = tutorialReducer(state, { type: 'PRACTICE' });
    expect(state.practiced.settings_remap).toBe(true);
    state = tutorialReducer(state, { type: 'NEXT' });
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

  it('documents official Party Animals PC controls & combos without click-button instructions', () => {
    const allKeys = TUTORIAL_STEPS.flatMap((s) => s.keys).join(' | ');
    expect(allKeys).toContain('WASD');
    expect(allKeys).toContain('Space (Jump)');
    expect(allKeys).toContain('Left Shift (Run)');
    expect(allKeys).toContain('Shift + MMB/Wheel (Commando Roll)');
    expect(allKeys).toContain('LMB Tap (Punch)');
    expect(allKeys).toContain('RMB Click (Kick)');
    expect(allKeys).toContain('MMB / Wheel / C (Headbutt)');
    expect(allKeys).toContain('Space + RMB (Drop Kick)');
    expect(allKeys).toContain('Hold LMB (Grab)');
    expect(allKeys).toContain('Hold LMB + Space (Climb)');
    expect(allKeys).toContain('Hold LMB + RMB (Throw)');
    expect(allKeys).toContain('F (Drop Weapon)');
    expect(allKeys).toContain('R (Skill)');
    expect(allKeys).toContain('V / Tab');

    const allCopy = TUTORIAL_STEPS.map((s) => `${s.descVi} ${s.descEn}`).join(' ');
    expect(allCopy.toLowerCase()).not.toContain('click nút');
    expect(allCopy.toLowerCase()).not.toContain('joystick');
  });
});
