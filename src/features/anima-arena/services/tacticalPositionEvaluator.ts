import type { BeastSpeciesDef, PlayerBeast } from '../types/beast.types';
import { BEAST_CATALOG } from './beastCatalog';

export interface PositionRecommendation {
  recommendedRow: 'front' | 'back';
  recommendedSlotsText: string;
  roleTitle: string;
  tacticalRoleDesc: string;
  badgeColor: string;
}

export interface SlotEvaluation {
  isOptimal: boolean;
  isWarning: boolean;
  statusText: string;
  advice: string;
  badgeColor: string;
}

export interface DetailedPassiveTrait {
  name: string;
  trigger: string;
  effect: string;
  tacticalTip: string;
}

/**
 * Returns structured tactical advice for where a species should be positioned.
 */
export function getRecommendedPosition(species: BeastSpeciesDef): PositionRecommendation {
  const role = species.role;

  switch (role) {
    case 'tank':
      return {
        recommendedRow: 'front',
        recommendedSlotsText: 'Hàng Trước (Ô 1 hoặc Ô 2)',
        roleTitle: 'Hộ Vệ Tuyến Đầu',
        tacticalRoleDesc: 'Đứng hàng trước để che chắn và hút toàn bộ đòn đánh thường cho hàng sau.',
        badgeColor: '#38bdf8',
      };
    case 'fighter':
      return {
        recommendedRow: 'front',
        recommendedSlotsText: 'Hàng Trước (Ô 3 hoặc Ô 4)',
        roleTitle: 'Đấu Sĩ Tiền Tuyến',
        tacticalRoleDesc: 'Đứng cạnh Hộ Vệ để chia lửa, chịu đòn và lập tức phản kích sát thương lớn.',
        badgeColor: '#fb7185',
      };
    case 'assassin':
      return {
        recommendedRow: 'back',
        recommendedSlotsText: 'Hàng Sau hoặc Lệch Cánh (Ô 4 hoặc Ô 8)',
        roleTitle: 'Sát Thủ Đột Kích',
        tacticalRoleDesc: 'Có khả năng bỏ qua hàng chắn để ám sát thẳng chủ lực hàng sau đối phương.',
        badgeColor: '#be123c',
      };
    case 'ranged':
      return {
        recommendedRow: 'back',
        recommendedSlotsText: 'Hàng Sau (Ô 5, 6, 7 hoặc 8)',
        roleTitle: 'Xạ Thủ Dồn Sát Thương',
        tacticalRoleDesc: 'Cần hàng trước che chở để an toàn dồn sát thương tầm xa liên tục.',
        badgeColor: '#818cf8',
      };
    case 'support':
      return {
        recommendedRow: 'back',
        recommendedSlotsText: 'Hàng Sau (Ô 5, 6, 7 hoặc 8)',
        roleTitle: 'Hỗ Trợ / Hồi Máu',
        tacticalRoleDesc: 'Đứng an toàn tuyến sau để giải trừ hiệu ứng xấu và hồi phục sinh lực đồng đội.',
        badgeColor: '#34d399',
      };
    case 'controller':
    case 'control':
      return {
        recommendedRow: 'back',
        recommendedSlotsText: 'Hàng Sau (Ô 5 – 8)',
        roleTitle: 'Khống Chế Trận Địa',
        tacticalRoleDesc: 'Tung chiêu choáng, làm chậm từ xa để phá vỡ nhịp tấn công của địch.',
        badgeColor: '#c084fc',
      };
    default:
      return {
        recommendedRow: 'front',
        recommendedSlotsText: 'Hàng Trước',
        roleTitle: 'Linh Thú Chiến Đấu',
        tacticalRoleDesc: 'Bố trí tùy theo chiến thuật tổng thể của đội.',
        badgeColor: '#94a3b8',
      };
  }
}

/**
 * Evaluates whether placing this beast in `slotIndex` (0..7) is optimal or risky.
 * Slots 0..3: Front row (Hàng trước).
 * Slots 4..7: Back row (Hàng sau).
 */
export function evaluateSlotPlacement(species: BeastSpeciesDef, slotIndex: number): SlotEvaluation {
  const isFront = slotIndex < 4;
  const role = species.role;

  if (role === 'tank') {
    if (isFront) {
      return {
        isOptimal: true,
        isWarning: false,
        statusText: '✅ Vị Trí Xuất Sắc',
        advice: 'Đứng tuyến đầu che chắn hoàn hảo cho toàn bộ đồng đội phía sau.',
        badgeColor: '#4ade80',
      };
    }
    return {
      isOptimal: false,
      isWarning: true,
      statusText: '⚠️ Lãng Phí Che Chắn',
      advice: 'Hộ Vệ đứng hàng sau sẽ không che được đòn đánh thường cho đồng đội. Nên đưa lên Hàng Trước!',
      badgeColor: '#f59e0b',
    };
  }

  if (role === 'fighter') {
    if (isFront) {
      return {
        isOptimal: true,
        isWarning: false,
        statusText: '✅ Vị Trí Chuẩn',
        advice: 'Đấu sĩ đứng hàng trước nhận đòn và kích hoạt phản kích mạnh mẽ.',
        badgeColor: '#4ade80',
      };
    }
    return {
      isOptimal: false,
      isWarning: false,
      statusText: 'ℹ️ Hậu Phương An Toàn',
      advice: 'Đứng hàng sau được bảo vệ nhưng sẽ phản công ít hơn. Có thể đưa lên Hàng Trước nếu thiếu Tank.',
      badgeColor: '#94a3b8',
    };
  }

  if (role === 'ranged') {
    if (!isFront) {
      return {
        isOptimal: true,
        isWarning: false,
        statusText: '✅ Vị Trí Tối Ưu',
        advice: 'Được hàng trước che chở, tự do xả hỏa lực tầm xa không lo bị sốc sát thương.',
        badgeColor: '#4ade80',
      };
    }
    return {
      isOptimal: false,
      isWarning: true,
      statusText: '🚨 Nguy Hiểm: Dễ Tử Trận',
      advice: 'Xạ thủ máu mỏng đứng hàng trước rất dễ bị sốc chết trong 1 lượt. Hãy lùi về Hàng Sau!',
      badgeColor: '#ef4444',
    };
  }

  if (role === 'support') {
    if (!isFront) {
      return {
        isOptimal: true,
        isWarning: false,
        statusText: '✅ Tuyến Sau An Toàn',
        advice: 'Bảo toàn mạng sống để liên tục hồi máu và hỗ trợ đồng đội.',
        badgeColor: '#4ade80',
      };
    }
    return {
      isOptimal: false,
      isWarning: true,
      statusText: '⚠️ Nguy Cơ Bị Hạ Gục Sớm',
      advice: 'Hỗ trợ không nên đứng tiền tuyến chịu đòn trực tiếp. Nên lùi về Hàng Sau!',
      badgeColor: '#f59e0b',
    };
  }

  if (role === 'assassin') {
    return {
      isOptimal: true,
      isWarning: false,
      statusText: '✅ Vị Trí Linh Hoạt',
      advice: 'Sát thủ tự động vượt rào chắn để săn chủ lực đối phương từ bất kỳ vị trí nào.',
      badgeColor: '#a855f7',
    };
  }

  return {
    isOptimal: true,
    isWarning: false,
    statusText: '✅ Hợp Lệ',
    advice: 'Vị trí ổn định cho đội hình.',
    badgeColor: '#94a3b8',
  };
}

/**
 * 1-Click Auto-Arrange algorithm:
 * Intelligently organizes active beasts into optimal tactical positions:
 * - 2-2 Formation: 2 Front at Center (slots 1 & 2 / Ô 2 & Ô 3), 2 Back at Flanks (slots 4 & 7 / Ô 5 & Ô 8)
 * - 1-3 Formation: 1 Front at Center (slot 1 / Ô 2), 3 Back at Flanks + Center (slots 4, 7, 5)
 * - 3-1 Formation: 3 Front at Center + Wing (slots 1, 2, 0), 1 Back at Center (slot 5)
 * - 4-0 / 0-4 Formations: Well balanced across rows with minimum frontline requirement met.
 */
export function autoArrangeTeam(slots: (PlayerBeast | null)[]): (PlayerBeast | null)[] {
  const activeBeasts = slots.filter((b): b is PlayerBeast => Boolean(b));
  if (activeBeasts.length === 0) return slots;

  const result: (PlayerBeast | null)[] = Array(8).fill(null);

  // Group beasts by role priority
  const tanks: PlayerBeast[] = [];
  const fighters: PlayerBeast[] = [];
  const ranged: PlayerBeast[] = [];
  const supports: PlayerBeast[] = [];
  const others: PlayerBeast[] = [];

  activeBeasts.forEach((b) => {
    const sp = BEAST_CATALOG[b.speciesId];
    if (!sp) {
      others.push(b);
      return;
    }
    if (sp.role === 'tank') tanks.push(b);
    else if (sp.role === 'fighter') fighters.push(b);
    else if (sp.role === 'ranged') ranged.push(b);
    else if (sp.role === 'support' || sp.role === 'controller' || sp.role === 'control') supports.push(b);
    else others.push(b);
  });

  // Sort each group by level/stat power descending
  const byPower = (a: PlayerBeast, b: PlayerBeast) => (b.level * 100 + b.stars * 20) - (a.level * 100 + a.stars * 20);
  tanks.sort(byPower);
  fighters.sort(byPower);
  ranged.sort(byPower);
  supports.sort(byPower);
  others.sort(byPower);

  const frontQueue = [...tanks, ...fighters];
  const backQueue = [...ranged, ...supports, ...others];

  // If no frontliners exist at all, move sturdiest units from backQueue to front for minimum frontline requirement
  if (frontQueue.length === 0 && backQueue.length > 2) {
    const toFront = backQueue.length >= 4 ? 2 : 1;
    frontQueue.push(...backQueue.splice(0, toFront));
  } else if (frontQueue.length === 0 && backQueue.length > 0) {
    frontQueue.push(backQueue.shift()!);
  }

  const frontUnits: PlayerBeast[] = [];
  const backUnits: PlayerBeast[] = [];

  // Fill up to 4 front units
  while (frontQueue.length > 0 && frontUnits.length < 4) {
    frontUnits.push(frontQueue.shift()!);
  }

  // Fill up to 4 back units
  while (backQueue.length > 0 && backUnits.length < 4) {
    backUnits.push(backQueue.shift()!);
  }

  // Handle overflow if any
  while (backQueue.length > 0 && frontUnits.length < 4) {
    frontUnits.push(backQueue.shift()!);
  }
  while (frontQueue.length > 0 && backUnits.length < 4) {
    backUnits.push(frontQueue.shift()!);
  }

  // Slot placement priority mappings:
  // Front row: 0 (Ô 1), 1 (Ô 2), 2 (Ô 3), 3 (Ô 4)
  // 2 front units go to [1, 2] (Center: Ô 2 & Ô 3)
  const FRONT_SLOTS_BY_COUNT: Record<number, number[]> = {
    1: [1],
    2: [1, 2],
    3: [1, 2, 0],
    4: [1, 2, 0, 3],
  };

  // Back row: 4 (Ô 5), 5 (Ô 6), 6 (Ô 7), 7 (Ô 8)
  // 2 back units go to [4, 7] (Flanks: Ô 5 Sát trái & Ô 8 Sát phải)
  const BACK_SLOTS_BY_COUNT: Record<number, number[]> = {
    1: [5],
    2: [4, 7],
    3: [4, 7, 5],
    4: [4, 7, 5, 6],
  };

  const frontSlots = FRONT_SLOTS_BY_COUNT[frontUnits.length] || [0, 1, 2, 3];
  frontUnits.forEach((beast, idx) => {
    const targetSlot = frontSlots[idx];
    if (targetSlot !== undefined) {
      result[targetSlot] = beast;
    }
  });

  const backSlots = BACK_SLOTS_BY_COUNT[backUnits.length] || [4, 5, 6, 7];
  backUnits.forEach((beast, idx) => {
    const targetSlot = backSlots[idx];
    if (targetSlot !== undefined) {
      result[targetSlot] = beast;
    }
  });

  return result;
}

/**
 * Returns complete, actionable explanation of a beast's passive trait:
 * - Trigger condition
 * - Real mechanical effect
 * - Tactical usage recommendation
 */
export function getDetailedPassiveInfo(species: BeastSpeciesDef): DetailedPassiveTrait {
  const p = species.passiveTrait;
  const name = p.name || 'Nội Tại';
  const id = p.id;

  // Specific bespoke explanations for key archetypes & species
  if (id === 'stone_hide' || species.id.includes('boar')) {
    return {
      name,
      trigger: '⚡ Khi nhận sát thương',
      effect: 'Phản 25% sát thương nhận lên kẻ tấn công, xuyên giáp.',
      tacticalTip: '💡 Hàng trước để hút đòn và phản sát thương.',
    };
  }

  if (id === 'torrent_1' || species.id.includes('turtle') || species.id.includes('tortoise')) {
    return {
      name,
      trigger: '⚡ Luôn kích hoạt',
      effect: 'Giảm 12% sát thương nhận từ mọi nguồn.',
      tacticalTip: '💡 Hàng trước để chắn đòn cho đội.',
    };
  }

  if (id === 'blaze_1' || species.id.includes('lizard') || species.id.includes('raptor')) {
    return {
      name,
      trigger: '⚡ Khi HP dưới 40%',
      effect: 'Đòn Hỏa gây thêm 20% sát thương.',
      tacticalTip: '💡 Hợp với đấu sĩ tiền tuyến.',
    };
  }

  if (id === 'swift_hop' || species.id.includes('rabbit') || species.id.includes('hare')) {
    return {
      name,
      trigger: '⚡ Tự kích hoạt đầu trận',
      effect: 'Né tránh +15%; tăng tốc độ ra chiêu.',
      tacticalTip: '💡 Ra chiêu sớm để buff giáp, hồi máu.',
    };
  }

  if (id === 'static_chirp' || species.id.includes('finch') || species.id.includes('osprey')) {
    return {
      name,
      trigger: '⚡ Đòn thường và kỹ năng tầm xa',
      effect: 'Bỏ qua 20% DEF mục tiêu.',
      tacticalTip: '💡 Hàng sau để bắn xuyên giáp an toàn.',
    };
  }

  if (id === 'soot_veil' || species.id.includes('bat')) {
    return {
      name,
      trigger: '⚡ Đầu mỗi lượt',
      effect: 'Xóa bỏng, choáng và hồi HP cho đồng minh yếu máu nhất.',
      tacticalTip: '💡 Hỗ trợ hàng sau, tẩy khống chế.',
    };
  }

  if (id === 'fox_cunning' || species.id.includes('fox')) {
    return {
      name,
      trigger: '⚡ Đánh mục tiêu dưới 50% HP',
      effect: '+20% tỉ lệ chí mạng, +25% sát thương chí mạng.',
      tacticalTip: '💡 Sát thủ kết liễu mục tiêu yếu máu.',
    };
  }

  if (id === 'dew_wash' || species.id.includes('moth')) {
    return {
      name,
      trigger: '⚡ Khi xuất trận hoặc đồng đội bị khống chế',
      effect: 'Tẩy bỏng, đóng băng và ấn thương tổn cho cả đội.',
      tacticalTip: '💡 Hàng sau để sẵn sàng giải hiệu ứng.',
    };
  }

  // Fallback parsed from description
  return {
    name,
    trigger: '',
    effect: p.description || 'Gia tăng hiệu quả chiến đấu đặc trưng của loài.',
    tacticalTip: '',
  };
}
