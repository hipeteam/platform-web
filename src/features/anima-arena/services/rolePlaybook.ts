import type { BeastElement, BeastRole, PlayerBeast } from '../types/beast.types';
import { BEAST_CATALOG } from './beastCatalog';
import { getElementMultiplier } from './combatDamageEngine';

export const ROLE_JOB_LINE: Record<string, string> = {
  tank: 'Tiên phong, hút đòn.',
  fighter: 'Cân máu + sát thương.',
  attacker: 'Dồn sát thương.',
  assassin: 'Hạ thú yếu.',
  ranged: 'Đánh xa.',
  support: 'Hồi máu / khiên.',
  controller: 'Choáng, làm chậm.',
  control: 'Choáng, làm chậm.',
};

export function getRoleJobLine(role: string): string {
  return ROLE_JOB_LINE[role] || 'Linh thú chiến đấu theo đội 4.';
}

const SUPPORT_ROLES: BeastRole[] = ['support'];
const FRONTLINE_ROLES: BeastRole[] = ['tank', 'fighter'];

export function suggestDefeatFix(
  team: PlayerBeast[],
  enemyElements: BeastElement[],
): string {
  if (team.length === 0) {
    return 'Ghép 4 thú ở tab Thú.';
  }

  const species = team.map((beast) => BEAST_CATALOG[beast.speciesId]).filter(Boolean);
  const roles = species.map((item) => item.role);
  const avgLevel = team.reduce((sum, beast) => sum + beast.level, 0) / team.length;
  const enemyLvHint = enemyElements.length;

  const hasSupport = roles.some((role) => SUPPORT_ROLES.includes(role));
  const hasFrontline = roles.some((role) => FRONTLINE_ROLES.includes(role));

  const resistedCount = species.reduce((count, item) => {
    const worst = enemyElements.some(
      (element) => getElementMultiplier(item.element, element).rating === 'resisted',
    );
    return count + (worst ? 1 : 0);
  }, 0);

  if (avgLevel <= 3 && enemyLvHint > 0) {
    const underleveled = team.every((beast) => beast.level <= 4);
    if (underleveled && !hasSupport) {
      return 'Đưa hỗ trợ vào hàng sau.';
    }
  }

  if (!hasSupport) {
    return 'Thiếu hỗ trợ. Đưa vào hàng sau.';
  }
  if (!hasFrontline) {
    return 'Thiếu tiên phong. Đưa tank/đấu sĩ lên hàng trước.';
  }
  if (resistedCount >= Math.max(2, species.length - 1) && enemyElements[0]) {
    return `Địch ${enemyElements[0]} kháng. Đổi thú khắc hệ.`;
  }
  if (avgLevel < 5) {
    return 'Nuôi cấp rồi đánh lại.';
  }
  return 'Đổi ô 3: hỗ trợ hoặc khắc hệ.';
}
