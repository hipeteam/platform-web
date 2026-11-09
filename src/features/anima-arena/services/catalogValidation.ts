import type { BeastRarity, BeastSpeciesDef } from '../types/beast.types';
import { BEAST_CATALOG, GACHA_RARITY_RATES } from './beastCatalog';
import { hasSuitableBeastModel } from './beastModelCatalog';

export const EXPECTED_RARITY_COUNTS: Record<BeastRarity, number> = {
  Common: 58,
  Rare: 32,
  Epic: 18,
  Legendary: 9,
  Mythic: 5,
};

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
  const evolutionParents = new Map<string, string>();
  const evolutionStates = new Map<string, 'visiting' | 'visited'>();
  const rarityCounts: Record<BeastRarity, number> = {
    Common: 0,
    Rare: 0,
    Epic: 0,
    Legendary: 0,
    Mythic: 0,
  };

  const expectedSpeciesCount = Object.values(EXPECTED_RARITY_COUNTS).reduce((sum, count) => sum + count, 0);
  if (species.length !== expectedSpeciesCount) {
    issues.push({ level: 'error', message: `Catalog có ${species.length} loài; số lượng phải khớp phân bổ độ hiếm (${expectedSpeciesCount}).` });
  }

  const rateSum = GACHA_RARITY_RATES.reduce((sum, tier) => sum + tier.ratePercent, 0);
  if (rateSum !== 100) {
    issues.push({ level: 'error', message: `Tổng gacha rate là ${rateSum}, phải 100.` });
  }

  species.forEach((entry) => {
    rarityCounts[entry.rarity] += 1;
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
    if (entry.evolvesTo) {
      const target = catalog[entry.evolvesTo];
      if (!target) {
        issues.push({ level: 'error', message: `${entry.id} tiến hóa tới loài không tồn tại ${entry.evolvesTo}.` });
      } else {
        if (entry.element !== target.element) {
          issues.push({ level: 'error', message: `${entry.id} -> ${target.id} đổi hệ ${entry.element} sang ${target.element}.` });
        }
        if (entry.group !== target.group || entry.archetype !== target.archetype) {
          issues.push({ level: 'error', message: `${entry.id} -> ${target.id} không cùng nhóm hoặc loài.` });
        }
        if (target.stage !== entry.stage + 1) {
          issues.push({ level: 'error', message: `${entry.id} stage ${entry.stage} -> ${target.id} stage ${target.stage}, phải tăng đúng một giai đoạn.` });
        }
        const previousParent = evolutionParents.get(target.id);
        if (previousParent) {
          issues.push({ level: 'error', message: `${target.id} có nhiều loài tiến hóa cha: ${previousParent} và ${entry.id}.` });
        } else {
          evolutionParents.set(target.id, entry.id);
        }
      }
    }
  });

  const visitEvolution = (id: string): void => {
    const state = evolutionStates.get(id);
    if (state === 'visited') return;
    if (state === 'visiting') {
      issues.push({ level: 'error', message: `Phát hiện chu kỳ tiến hóa tại ${id}.` });
      return;
    }
    evolutionStates.set(id, 'visiting');
    const nextId = catalog[id]?.evolvesTo;
    if (nextId && catalog[nextId]) visitEvolution(nextId);
    evolutionStates.set(id, 'visited');
  };
  species.forEach((entry) => visitEvolution(entry.id));

  Object.entries(EXPECTED_RARITY_COUNTS).forEach(([rarity, expected]) => {
    const actual = rarityCounts[rarity as BeastRarity];
    if (actual !== expected) {
      issues.push({ level: 'error', message: `${rarity} có ${actual} loài; phân bổ hiện tại yêu cầu ${expected}.` });
    }
  });

  return issues;
}

export function catalogIsReleaseReady(): boolean {
  return validateBeastCatalog().every((issue) => issue.level !== 'error');
}
