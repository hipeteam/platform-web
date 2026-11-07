import type { BeastSpeciesDef } from '../types/beast.types';
import { BEAST_CATALOG, GACHA_RARITY_RATES } from './beastCatalog';
import { hasSuitableBeastModel } from './beastModelCatalog';

export interface CatalogValidationIssue {
  level: 'error' | 'warning';
  message: string;
}

export function validateBeastCatalog(
  catalog: Record<string, BeastSpeciesDef> = BEAST_CATALOG,
): CatalogValidationIssue[] {
  const issues: CatalogValidationIssue[] = [];
  const species = Object.values(catalog);
  const ids = new Set<string>();
  const pokedex = new Set<number>();
  const skillIds = new Set<string>();

  if (species.length !== 103) {
    issues.push({ level: species.length > 103 ? 'warning' : 'error', message: `Catalog có ${species.length} loài, mốc hiện tại là 103.` });
  }

  const rateSum = GACHA_RARITY_RATES.reduce((sum, tier) => sum + tier.ratePercent, 0);
  if (rateSum !== 100) {
    issues.push({ level: 'error', message: `Tổng gacha rate là ${rateSum}, phải 100.` });
  }

  species.forEach((entry) => {
    if (!hasSuitableBeastModel(entry.id)) issues.push({ level: 'warning', message: `${entry.id} tạm ẩn: chưa có model phù hợp.` });
    if (ids.has(entry.id)) issues.push({ level: 'error', message: `Trùng id ${entry.id}.` });
    ids.add(entry.id);
    if (pokedex.has(entry.pokedexId)) issues.push({ level: 'error', message: `Trùng pokedex ${entry.pokedexId} (${entry.id}).` });
    pokedex.add(entry.pokedexId);
    if (entry.skills.length !== 3) {
      issues.push({ level: 'error', message: `${entry.id} không đủ 3 skill.` });
    }
    entry.skills.forEach((skill) => {
      if (skillIds.has(skill.id)) issues.push({ level: 'error', message: `Trùng skill id ${skill.id}.` });
      skillIds.add(skill.id);
      if (skill.element !== entry.element) {
        issues.push({ level: 'error', message: `${entry.id}.${skill.id} hệ ${skill.element}, thú hệ ${entry.element}.` });
      }
    });
  });

  return issues;
}

export function catalogIsReleaseReady(): boolean {
  return validateBeastCatalog().every((issue) => issue.level !== 'error');
}
