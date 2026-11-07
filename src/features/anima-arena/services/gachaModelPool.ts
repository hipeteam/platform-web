import type { BeastRarity, BeastSpeciesDef } from '../types/beast.types';
import { BEAST_CATALOG } from './beastCatalog';
import { resolveBeastModelUrl } from './beastModelCatalog';

export function getGachaEligibleSpecies(rarity: BeastRarity, catalog: Record<string, BeastSpeciesDef> = BEAST_CATALOG): BeastSpeciesDef[] {
  const evolvedIds = new Set(Object.values(catalog).map((species) => species.evolvesTo).filter((id): id is string => Boolean(id)));
  return Object.values(catalog).filter((species) => (
    species.rarity === rarity
    && !evolvedIds.has(species.id)
    && resolveBeastModelUrl(species.id) !== null
  ));
}
