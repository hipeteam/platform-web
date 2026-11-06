import { BEAST_CATALOG } from './beastCatalog';

export interface LiveOpsFeature {
  week: number;
  title: string;
  speciesIds: string[];
}

const ROTATION: string[][] = [
  ['aurora_wyrm', 'aurora_elk', 'lumen_hare'],
  ['eclipse_empress', 'umbral_ox', 'void_moth'],
  ['frost_bison', 'polar_bear', 'rime_priest'],
  ['eclipse_stag', 'gale_tortoise', 'quartz_golem'],
];

export function getIsoWeek(date = new Date()): number {
  const utc = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  return Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export function getLiveOpsFeature(date = new Date()): LiveOpsFeature {
  const week = getIsoWeek(date);
  const speciesIds = ROTATION[(week - 1) % ROTATION.length].filter((id) => BEAST_CATALOG[id]);
  const titles = ['Cực quang', 'Nhật thực', 'Băng 3', 'Phong–Thổ'];
  return {
    week,
    title: `Tuần ${week} · ${titles[(week - 1) % titles.length]}`,
    speciesIds,
  };
}
