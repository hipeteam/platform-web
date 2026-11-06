import type { BeastElement, CreatureGroup } from '../types/beast.types';
import { GROUP_CONFIG } from './beastCatalog';

export interface TeamSynergy {
  name: string;
  atkMult: number;
  hpMult: number;
  bonusEnergy: number;
  startBarrierPercent: number;
  factionTier: 0 | 2 | 3;
  factionGroup: CreatureGroup | null;
}

type SquadUnit = { group?: CreatureGroup; element: BeastElement | string };

function majorityGroup(units: SquadUnit[]): { group: CreatureGroup | null; count: number } {
  const counts: Partial<Record<CreatureGroup, number>> = {};
  units.forEach((unit) => {
    if (!unit.group) return;
    counts[unit.group] = (counts[unit.group] || 0) + 1;
  });
  let group: CreatureGroup | null = null;
  let count = 0;
  (Object.entries(counts) as [CreatureGroup, number][]).forEach(([key, value]) => {
    if (value > count) {
      group = key;
      count = value;
    }
  });
  return { group, count };
}

/** TFT-style origin 2/3: soft bonuses, not a PvP win condition. */
export function resolveTeamSynergy(units: SquadUnit[]): TeamSynergy {
  const { group, count } = majorityGroup(units);
  const elements = new Set(units.map((unit) => unit.element));
  const factionTier: 0 | 2 | 3 = count >= 3 ? 3 : count >= 2 ? 2 : 0;

  let atkMult = 1.04;
  let hpMult = 1.04;
  let bonusEnergy = 0;
  let startBarrierPercent = 0;
  const bits: string[] = [];

  if (factionTier === 2 && group) {
    atkMult *= 1.06;
    hpMult *= 1.06;
    bits.push(`${GROUP_CONFIG[group].label} 2`);
  }
  if (factionTier === 3 && group) {
    atkMult *= 1.08;
    hpMult *= 1.1;
    bits.push(`${GROUP_CONFIG[group].label} 3`);
    if (group === 'beast') hpMult *= 1.04;
    if (group === 'ancient') startBarrierPercent = 0.08;
    if (group === 'mythic') atkMult *= 1.04;
    if (group === 'arcane') bonusEnergy = 1;
    if (group === 'aberrant') atkMult *= 1.04;
  }

  if (units.length >= 3 && elements.size >= 3) {
    atkMult *= 1.05;
    bits.push('Tam hệ');
  } else if (units.length >= 3 && elements.size === 1) {
    atkMult *= 1.06;
    bits.push('Đồng hệ');
  }

  const name = bits.length > 0 ? bits.join(' · ') : 'Không tộc';
  return {
    name,
    atkMult: Math.round(atkMult * 1000) / 1000,
    hpMult: Math.round(hpMult * 1000) / 1000,
    bonusEnergy,
    startBarrierPercent,
    factionTier,
    factionGroup: factionTier >= 2 ? group : null,
  };
}

export function getSquadSynergyMultiplier(units: SquadUnit[]): number {
  return resolveTeamSynergy(units).atkMult;
}
