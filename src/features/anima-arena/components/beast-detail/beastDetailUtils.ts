import type { BeastSkill, PlayerBeast } from '../../types/beast.types';
import { BEAST_CATALOG } from '../../services/beastCatalog';
import { resolveBeastModelUrl } from '../../services/beastModelCatalog';

export const OBTAIN_LABEL: Record<string, string> = {
  gacha: 'Triệu',
  shard: 'Mảnh',
  campaign: 'Ải',
};

export const STAT_ROWS: { key: 'hp' | 'atk' | 'def' | 'spd'; icon: string; label: string; hint: string }[] = [
  { key: 'hp', icon: '❤️', label: 'Máu', hint: 'Hết HP: ngất, mất lượt.' },
  { key: 'atk', icon: '⚔️', label: 'Đánh', hint: 'Tăng sát thương kỹ năng.' },
  { key: 'def', icon: '🛡️', label: 'Giáp', hint: 'Giáp giảm sát thương nhận vào.' },
  { key: 'spd', icon: '💨', label: 'Tốc', hint: 'Quyết định thứ tự hành động.' },
];

export function skillMark(skill: BeastSkill): { icon: string; label: string; hint: string } {
  switch (skill.effectType) {
    case 'burn':
      return { icon: '🔥', label: 'Thiêu', hint: 'Có thể thiêu đốt.' };
    case 'freeze':
      return { icon: '❄️', label: 'Đóng băng', hint: 'Có thể đóng băng.' };
    case 'stun':
      return { icon: '💫', label: 'Choáng', hint: 'Có thể làm choáng.' };
    case 'barrier':
      return { icon: '🛡️', label: 'Khiên', hint: 'Tạo khiên hấp thụ sát thương.' };
    case 'def_break':
      return { icon: '💔', label: 'Phá giáp', hint: 'Làm giảm giáp.' };
    case 'atk_up':
      return { icon: '⚔️', label: 'Tăng đánh', hint: 'Tăng sức đánh.' };
    case 'lifesteal':
      return { icon: '🩸', label: 'Hút máu', hint: 'Hút một phần sát thương thành máu.' };
    case 'cleanse':
      return { icon: '💧', label: 'Gột', hint: 'Gột hiệu ứng xấu.' };
    case 'taunt':
      return { icon: '📣', label: 'Khiêu khích', hint: 'Kéo đòn về phía mình.' };
    case 'mark':
      return { icon: '◎', label: 'Dấu ấn', hint: 'Đánh dấu, đòn sau nặng hơn.' };
    case 'counter':
      return { icon: '↩️', label: 'Phản đòn', hint: 'Phản lại một phần sát thương.' };
    default:
      break;
  }
  if (skill.healTarget || skill.healPercent) return { icon: '💚', label: 'Hồi máu', hint: 'Hồi máu cho đồng đội.' };
  if (skill.barrierPercent) return { icon: '🛡️', label: 'Khiên', hint: 'Tạo khiên hấp thụ sát thương.' };
  if (skill.power > 0 && skill.targeting === 'all_enemies') {
    return { icon: '💥', label: 'Cả hàng', hint: 'Trúng mọi địch còn sống.' };
  }
  if (skill.power === 0) return { icon: '✨', label: 'Hiệu ứng', hint: 'Không gây sát thương. Gắn hiệu ứng.' };
  if (skill.energyCost === 0) return { icon: '🐾', label: 'Đòn thường', hint: 'Đòn đánh thường, hồi năng lượng.' };
  return { icon: '✴️', label: 'Đòn đơn', hint: 'Hàng trước chặn đòn, trừ Xạ Thủ/Sát Thủ.' };
}

export function starAppearance(stars: number): { stage: 1 | 2 | 3; level: number } {
  if (stars >= 5) return { stage: 3, level: 16 };
  if (stars >= 4) return { stage: 2, level: 12 };
  if (stars >= 3) return { stage: 2, level: 8 };
  if (stars >= 2) return { stage: 1, level: 6 };
  return { stage: 1, level: 1 };
}

export function evolutionLine(speciesId: string): string[] {
  const previous = new Map<string, string>();
  for (const entry of Object.values(BEAST_CATALOG)) {
    if (entry.evolvesTo) previous.set(entry.evolvesTo, entry.id);
  }
  let root = speciesId;
  const guard = new Set<string>();
  while (previous.has(root) && !guard.has(root)) {
    guard.add(root);
    root = previous.get(root) || root;
  }
  const line = [root];
  const seen = new Set(line);
  let cursor = BEAST_CATALOG[root];
  while (cursor?.evolvesTo && !seen.has(cursor.evolvesTo)) {
    seen.add(cursor.evolvesTo);
    line.push(cursor.evolvesTo);
    cursor = BEAST_CATALOG[cursor.evolvesTo];
  }
  return line;
}

export function formSlides(speciesId: string) {
  return evolutionLine(speciesId)
    .filter((id) => resolveBeastModelUrl(id) !== null)
    .flatMap((id) => [1, 2, 3, 4, 5].map((stars) => ({ speciesId: id, stars, ...starAppearance(stars) })));
}

export function scaledStats(beast: PlayerBeast) {
  const species = BEAST_CATALOG[beast.speciesId] || BEAST_CATALOG.ember_lizard;
  const lv = 1 + (beast.level - 1) * 0.04;
  const st = 1 + (beast.stars - 1) * 0.15;
  const bondMult = 1 + (beast.bond / 100) * 0.1;
  const shinyMult = beast.isShiny || (beast.variant && beast.variant !== 'normal') ? 1.15 : 1;
  const rune = beast.equippedRune;
  return {
    hp: Math.round(species.baseStats.hp * lv * st * bondMult * shinyMult * (rune === 'vitality' ? 1.25 : 1)),
    atk: Math.round(
      species.baseStats.atk * lv * st * bondMult * shinyMult * (rune === 'fury' ? 1.25 : rune === 'vampire' ? 1.1 : 1),
    ),
    def: Math.round(species.baseStats.def * lv * st * bondMult * shinyMult * (rune === 'vitality' ? 1.15 : 1)),
    spd: Math.round((species.baseStats.spd + beast.level * 2 + (rune === 'swift' ? 22 : 0)) * (beast.isShiny ? 1.05 : 1)),
  };
}
