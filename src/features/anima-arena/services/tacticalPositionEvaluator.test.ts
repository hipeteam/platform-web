import { describe, it, expect } from 'vitest';
import { createStarterBeast } from './beastInventoryService';
import {
  getRecommendedPosition,
  evaluateSlotPlacement,
  autoArrangeTeam,
  getDetailedPassiveInfo,
} from './tacticalPositionEvaluator';
import { BEAST_CATALOG } from './beastCatalog';
import type { PlayerBeast } from '../types/beast.types';

describe('tacticalPositionEvaluator', () => {
  it('correctly recommends front row for tanks and fighters', () => {
    const turtle = BEAST_CATALOG.aqua_turtle;
    const boar = BEAST_CATALOG.granite_boar;
    expect(getRecommendedPosition(turtle).recommendedRow).toBe('front');
    expect(getRecommendedPosition(boar).recommendedRow).toBe('front');
  });

  it('correctly recommends back row for ranged and support units', () => {
    const finch = BEAST_CATALOG.static_finch;
    const rabbit = BEAST_CATALOG.rabbit_moon;
    expect(getRecommendedPosition(finch).recommendedRow).toBe('back');
    expect(getRecommendedPosition(rabbit).recommendedRow).toBe('back');
  });

  it('warns when a fragile ranged unit is placed in front row', () => {
    const finch = BEAST_CATALOG.static_finch;
    const frontEval = evaluateSlotPlacement(finch, 0); // Slot 0 is Front Row
    expect(frontEval.isWarning).toBe(true);
    expect(frontEval.statusText).toContain('Nguy Hiểm');

    const backEval = evaluateSlotPlacement(finch, 4); // Slot 4 is Back Row
    expect(backEval.isOptimal).toBe(true);
    expect(backEval.isWarning).toBe(false);
  });

  it('warns when a tank is placed in the back row', () => {
    const turtle = BEAST_CATALOG.aqua_turtle;
    const backEval = evaluateSlotPlacement(turtle, 5); // Slot 5 is Back Row
    expect(backEval.isWarning).toBe(true);
    expect(backEval.statusText).toContain('Lãng Phí');
  });

  it('intelligently auto-arranges a mixed team with tanks front and ranged back', () => {
    const fakeTank: PlayerBeast = createStarterBeast('aqua_turtle', 'Rùa'); fakeTank.instanceId = 'tank-1';
    const fakeFighter: PlayerBeast = createStarterBeast('granite_boar', 'Lợn'); fakeFighter.instanceId = 'fighter-1';
    const fakeRanged: PlayerBeast = createStarterBeast('static_finch', 'Chim'); fakeRanged.instanceId = 'ranged-1';
    const fakeSupport: PlayerBeast = createStarterBeast('rabbit_moon', 'Thỏ'); fakeSupport.instanceId = 'support-1';

    // Messed up order: Ranged & Support in front, Tank & Fighter in back
    const messyTeam: (PlayerBeast | null)[] = [
      fakeRanged,
      fakeSupport,
      null,
      null,
      fakeTank,
      fakeFighter,
      null,
      null,
    ];

    const arranged = autoArrangeTeam(messyTeam);

    // Front row (slots 0..3) must hold Tank and Fighter
    const frontIds = arranged.slice(0, 4).map((b) => b?.instanceId).filter(Boolean);
    expect(frontIds).toContain('tank-1');
    expect(frontIds).toContain('fighter-1');

    // Back row (slots 4..7) must hold Ranged and Support
    const backIds = arranged.slice(4, 8).map((b) => b?.instanceId).filter(Boolean);
    expect(backIds).toContain('ranged-1');
    expect(backIds).toContain('support-1');

    // Optimal 2-2 layout checks:
    // 2 Front beasts at CENTER: Slot 1 (Ô 2) and Slot 2 (Ô 3)
    expect(arranged[1]?.instanceId).toBe('tank-1');
    expect(arranged[2]?.instanceId).toBe('fighter-1');
    expect(arranged[0]).toBeNull();
    expect(arranged[3]).toBeNull();

    // 2 Back beasts at FLANKS: Slot 4 (Ô 5 Sát trái) and Slot 7 (Ô 8 Sát phải)
    expect(arranged[4]?.instanceId).toBe('ranged-1');
    expect(arranged[7]?.instanceId).toBe('support-1');
    expect(arranged[5]).toBeNull();
    expect(arranged[6]).toBeNull();
  });

  it('returns detailed trigger, effect, and tactical tip for passives', () => {
    const boarInfo = getDetailedPassiveInfo(BEAST_CATALOG.granite_boar);
    expect(boarInfo.trigger).toContain('nhận sát thương');
    expect(boarInfo.effect).toContain('25%');
    expect(boarInfo.tacticalTip).toContain('Hàng trước');

    const turtleInfo = getDetailedPassiveInfo(BEAST_CATALOG.aqua_turtle);
    expect(turtleInfo.effect).toContain('12%');
    expect(turtleInfo.tacticalTip).toContain('Hàng trước');
  });
});
