import type { HCPlushieId } from '../types';

export interface PlushieStatProfile {
  id: HCPlushieId;
  speed: number;            // 1..5 display rating
  weight: number;           // 1..5 display rating
  power: number;            // 1..5 display rating
  reach: number;            // 1..5 display rating
  speedMul: number;         // 0.94..1.08
  weightMul: number;        // 0.90..1.12
  powerMul: number;         // 0.94..1.08
  reachMul: number;         // 0.95..1.08
  skillCooldownSec: number;
}

export const PLUSHIE_STATS: Record<HCPlushieId, PlushieStatProfile> = {
  // Bơ (Corgi): Balanced brawler with Hip Bump 180° knockback
  bo: {
    id: 'bo',
    speed: 3,
    weight: 4,
    power: 4,
    reach: 3,
    speedMul: 1.00,
    weightMul: 1.04,
    powerMul: 1.04,
    reachMul: 1.00,
    skillCooldownSec: 5.5,
  },
  // Miu (Cat): Agile striker with Quick Pounce lunge
  miu: {
    id: 'miu',
    speed: 5,
    weight: 2,
    power: 3,
    reach: 4,
    speedMul: 1.08,
    weightMul: 0.92,
    powerMul: 0.98,
    reachMul: 1.04,
    skillCooldownSec: 5.0,
  },
  // Mochi (Rabbit): High-mobility jumper with Bunny Hop shockwave
  mochi: {
    id: 'mochi',
    speed: 5,
    weight: 2,
    power: 3,
    reach: 3,
    speedMul: 1.07,
    weightMul: 0.90,
    powerMul: 0.96,
    reachMul: 1.00,
    skillCooldownSec: 5.0,
  },
  // Bép (Duck): Wide-reach disruptor with Sonic Quack 360° push
  bep: {
    id: 'bep',
    speed: 3,
    weight: 3,
    power: 3,
    reach: 5,
    speedMul: 1.01,
    weightMul: 0.98,
    powerMul: 1.00,
    reachMul: 1.08,
    skillCooldownSec: 6.0,
  },
  // Cốm (Frog): Counter-specialist with Puff Shield reflect/pull
  com: {
    id: 'com',
    speed: 4,
    weight: 3,
    power: 3,
    reach: 4,
    speedMul: 1.03,
    weightMul: 0.99,
    powerMul: 0.99,
    reachMul: 1.06,
    skillCooldownSec: 5.5,
  },
  // Bông (Red Panda): Sturdy rusher with Fluff Roll bowling charge
  bong: {
    id: 'bong',
    speed: 4,
    weight: 3,
    power: 4,
    reach: 3,
    speedMul: 1.04,
    weightMul: 1.00,
    powerMul: 1.03,
    reachMul: 0.99,
    skillCooldownSec: 5.5,
  },
  // Hạt Dẻ (Capybara): Steady anchor with Tangerine Drop hazard peel
  hatde: {
    id: 'hatde',
    speed: 2,
    weight: 5,
    power: 4,
    reach: 3,
    speedMul: 0.95,
    weightMul: 1.10,
    powerMul: 1.02,
    reachMul: 0.98,
    skillCooldownSec: 6.0,
  },
  // Bự (Dino): Heavy powerhouse with Dino Stomp AoE stun
  bu: {
    id: 'bu',
    speed: 2,
    weight: 5,
    power: 5,
    reach: 4,
    speedMul: 0.94,
    weightMul: 1.12,
    powerMul: 1.08,
    reachMul: 1.03,
    skillCooldownSec: 6.5,
  },
  bang: {
    id: 'bang',
    speed: 4,
    weight: 3,
    power: 3,
    reach: 4,
    speedMul: 1.04,
    weightMul: 0.99,
    powerMul: 1.00,
    reachMul: 1.04,
    skillCooldownSec: 5.5,
  },
  suong: {
    id: 'suong',
    speed: 5,
    weight: 2,
    power: 3,
    reach: 4,
    speedMul: 1.08,
    weightMul: 0.92,
    powerMul: 0.98,
    reachMul: 1.03,
    skillCooldownSec: 5.0,
  },
  gai: {
    id: 'gai',
    speed: 2,
    weight: 5,
    power: 4,
    reach: 3,
    speedMul: 0.95,
    weightMul: 1.10,
    powerMul: 1.03,
    reachMul: 0.98,
    skillCooldownSec: 6.0,
  },
  bot: {
    id: 'bot',
    speed: 3,
    weight: 4,
    power: 3,
    reach: 4,
    speedMul: 1.00,
    weightMul: 1.04,
    powerMul: 0.99,
    reachMul: 1.04,
    skillCooldownSec: 5.5,
  },
  li: {
    id: 'li',
    speed: 5,
    weight: 2,
    power: 3,
    reach: 3,
    speedMul: 1.08,
    weightMul: 0.92,
    powerMul: 1.00,
    reachMul: 1.00,
    skillCooldownSec: 5.0,
  },
  mai: {
    id: 'mai',
    speed: 2,
    weight: 5,
    power: 4,
    reach: 4,
    speedMul: 0.94,
    weightMul: 1.10,
    powerMul: 1.02,
    reachMul: 1.06,
    skillCooldownSec: 6.0,
  },
};

export function getPlushieStats(id: string): PlushieStatProfile {
  const key = (id || 'bo').toLowerCase() as HCPlushieId;
  return PLUSHIE_STATS[key] ?? PLUSHIE_STATS.bo;
}
