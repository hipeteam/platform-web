import { FIRST_CLEAR_GEMS } from '../services/beastEconomy';
import { resolveBeastModelUrl } from '../services/beastModelCatalog';


export type CampaignTheme = 'forest' | 'ocean' | 'volcano' | 'void';
export type CampaignStageKind = 'normal' | 'elite' | 'boss' | 'final';

export interface CampaignEnemyPreview {
  speciesId: string;
  name: string;
  level: number;
  stage: number;
  rarity: 'Common' | 'Rare' | 'Epic' | 'Legendary' | 'Mythic';
}

export interface CampaignStage {
  id: number;
  shortLabel: string;
  title: string;
  landmark: string;
  objective: string;
  encounterType: string;
  theme: CampaignTheme;
  kind: CampaignStageKind;
  rewardGold: number;
  rewardGems: number;
  team: CampaignEnemyPreview[];
}

function stage(
  partial: Omit<CampaignStage, 'shortLabel' | 'title' | 'rewardGems'> & { name: string; lv: number }
): CampaignStage {
  const { name, lv, ...rest } = partial;
  void lv;
  return {
    ...rest,
    rewardGems: FIRST_CLEAR_GEMS[rest.kind],
    shortLabel: `Ải ${rest.id + 1}`,
    title: name,
  };
}

export const CAMPAIGN_STAGES: CampaignStage[] = [
  stage({
    id: 0, name: 'Bìa rừng', lv: 1, kind: 'normal', theme: 'forest',
    landmark: 'Cổng gỗ', objective: 'Hạ đội tuần tra.', encounterType: 'Hướng dẫn',
    rewardGold: 280,
    team: [
      { speciesId: 'rabbit_moon', name: 'Tiểu Ngọc Thố', level: 1, stage: 1, rarity: 'Common' },
      { speciesId: 'ember_lizard', name: 'Tiểu Hỏa Tích', level: 1, stage: 1, rarity: 'Common' },
      { speciesId: 'aqua_turtle', name: 'Tiểu Thủy Quy', level: 1, stage: 1, rarity: 'Common' },
    ],
  }),
  stage({
    id: 1, name: 'Suối rêu', lv: 3, kind: 'normal', theme: 'forest',
    landmark: 'Suối nhỏ', objective: 'Chọn mục tiêu hộ vệ trước.', encounterType: 'Giao tranh',
    rewardGold: 340,
    team: [
      { speciesId: 'seed_sprout', name: 'Mầm Xanh', level: 3, stage: 1, rarity: 'Common' },
      { speciesId: 'fox_spirit', name: 'Tiểu Linh Hồ', level: 3, stage: 1, rarity: 'Common' },
      { speciesId: 'slime_hydro', name: 'Lam Slime', level: 3, stage: 1, rarity: 'Common' },
    ],
  }),
  stage({
    id: 2, name: 'Gốc cổ thụ', lv: 5, kind: 'elite', theme: 'forest',
    landmark: 'Thân cây lớn', objective: 'Đọc khiên đầu trận.', encounterType: 'Tinh anh',
    rewardGold: 420,
    team: [
      { speciesId: 'bloom_beast', name: 'Cự Thảo', level: 5, stage: 2, rarity: 'Rare' },
      { speciesId: 'rabbit_battle', name: 'Chiến Thố', level: 5, stage: 2, rarity: 'Rare' },
      { speciesId: 'fox_spirit', name: 'Linh Hồ', level: 4, stage: 1, rarity: 'Common' },
    ],
  }),
  stage({
    id: 3, name: 'Đồng cỏ gió', lv: 7, kind: 'normal', theme: 'forest',
    landmark: 'Cánh đồng', objective: 'Ưu tiên sát thủ tốc độ.', encounterType: 'Giao tranh',
    rewardGold: 500,
    team: [
      { speciesId: 'static_finch', name: 'Tước Tĩnh Điện', level: 7, stage: 1, rarity: 'Common' },
      { speciesId: 'gale_hare', name: 'Phong Thố', level: 6, stage: 1, rarity: 'Common' },
      { speciesId: 'dew_moth', name: 'Bướm Sương', level: 6, stage: 1, rarity: 'Common' },
    ],
  }),
  stage({
    id: 4, name: 'Bãi đá cổ', lv: 9, kind: 'normal', theme: 'ocean',
    landmark: 'Cột đá', objective: 'Phá khiên rồi dồn sát thương.', encounterType: 'Giao tranh',
    rewardGold: 580,
    team: [
      { speciesId: 'golem_rune', name: 'Nham Ma', level: 9, stage: 2, rarity: 'Rare' },
      { speciesId: 'aqua_turtle', name: 'Thủy Quy', level: 8, stage: 1, rarity: 'Common' },
      { speciesId: 'fox_flame', name: 'Hỏa Hồ', level: 8, stage: 2, rarity: 'Rare' },
    ],
  }),
  stage({
    id: 5, name: 'Đầm sương', lv: 11, kind: 'elite', theme: 'ocean',
    landmark: 'Cầu gỗ', objective: 'Chờ hết khống chế rồi đánh.', encounterType: 'Khống chế',
    rewardGold: 680,
    team: [
      { speciesId: 'slime_crystal', name: 'Băng Slime', level: 11, stage: 2, rarity: 'Rare' },
      { speciesId: 'raptor_frost', name: 'Băng Raptor', level: 10, stage: 2, rarity: 'Rare' },
      { speciesId: 'tidal_tortoise', name: 'Hải Quy', level: 10, stage: 2, rarity: 'Rare' },
    ],
  }),
  stage({
    id: 6, name: 'Vịnh san hô', lv: 13, kind: 'normal', theme: 'ocean',
    landmark: 'Bãi san hô', objective: 'Giữ hồi máu cho hàng trước.', encounterType: 'Giao tranh',
    rewardGold: 760,
    team: [
      { speciesId: 'marsh_leviathan', name: 'Thủy Tể Đầm', level: 13, stage: 3, rarity: 'Legendary' },
      { speciesId: 'peat_toad', name: 'Thiềm Thán', level: 12, stage: 2, rarity: 'Rare' },
      { speciesId: 'bog_newt', name: 'Kỳ Nhông Bùn', level: 12, stage: 1, rarity: 'Common' },
    ],
  }),
  stage({
    id: 7, name: 'Đền thủy', lv: 16, kind: 'boss', theme: 'ocean',
    landmark: 'Cổng đền', objective: 'Hạ thủ lĩnh đền.', encounterType: 'Trùm vùng',
    rewardGold: 980,
    team: [
      { speciesId: 'leviathan_cannon', name: 'Huyền Vũ', level: 16, stage: 3, rarity: 'Epic' },
      { speciesId: 'golem_rune', name: 'Nham Ma', level: 15, stage: 2, rarity: 'Rare' },
      { speciesId: 'slime_crystal', name: 'Băng Slime', level: 15, stage: 2, rarity: 'Rare' },
    ],
  }),
  stage({
    id: 8, name: 'Lò rễ', lv: 18, kind: 'normal', theme: 'volcano',
    landmark: 'Khe dung nham', objective: 'Né đòn diện rộng nếu có.', encounterType: 'Giao tranh',
    rewardGold: 1100,
    team: [
      { speciesId: 'flame_raptor', name: 'Hỏa Khủng Long', level: 18, stage: 1, rarity: 'Rare' },
      { speciesId: 'ember_lizard', name: 'Hỏa Tích', level: 17, stage: 1, rarity: 'Common' },
      { speciesId: 'fox_flame', name: 'Tam Vĩ', level: 17, stage: 2, rarity: 'Rare' },
    ],
  }),
  stage({
    id: 9, name: 'Sườn bazan', lv: 21, kind: 'normal', theme: 'volcano',
    landmark: 'Vách đá', objective: 'Dồn sát thương ổn định.', encounterType: 'Giao tranh',
    rewardGold: 1250,
    team: [
      { speciesId: 'granite_boar', name: 'Thạch Trư', level: 21, stage: 2, rarity: 'Common' },
      { speciesId: 'halo_bison', name: 'Quang Ngưu Khiên', level: 20, stage: 1, rarity: 'Rare' },
      { speciesId: 'golem_rune', name: 'Nham Ma', level: 20, stage: 2, rarity: 'Rare' },
    ],
  }),
  stage({
    id: 10, name: 'Miệng núi lửa', lv: 24, kind: 'elite', theme: 'volcano',
    landmark: 'Caldera', objective: 'Ưu tiên thú gây bỏng.', encounterType: 'Tinh anh',
    rewardGold: 1420,
    team: [
      { speciesId: 'caldera_tyrant', name: 'Bạo Chúa Caldera', level: 24, stage: 3, rarity: 'Epic' },
      { speciesId: 'magma_boar', name: 'Trư Nham', level: 23, stage: 1, rarity: 'Common' },
      { speciesId: 'ash_hopper', name: 'Nhảy Tro', level: 23, stage: 1, rarity: 'Common' },
    ],
  }),
  stage({
    id: 11, name: 'Rừng sấm', lv: 28, kind: 'normal', theme: 'forest',
    landmark: 'Cây gãy sét', objective: 'Ngắt buff tốc nếu có.', encounterType: 'Giao tranh',
    rewardGold: 1600,
    team: [
      { speciesId: 'volt_osprey', name: 'Lôi Ưng Dương', level: 28, stage: 1, rarity: 'Rare' },
      { speciesId: 'zephyr_lynx', name: 'Phong Ly Xạ', level: 26, stage: 1, rarity: 'Common' },
      { speciesId: 'rime_weasel', name: 'Băng Điêu', level: 26, stage: 1, rarity: 'Common' },
    ],
  }),
  stage({
    id: 12, name: 'Mây tích điện', lv: 32, kind: 'elite', theme: 'void',
    landmark: 'Đảo mây', objective: 'Giữ khiên trước burst.', encounterType: 'Tinh anh',
    rewardGold: 1850,
    team: [
      { speciesId: 'tempest_hydra', name: 'Hydra Phong Lôi', level: 32, stage: 3, rarity: 'Mythic' },
      { speciesId: 'thunder_stag', name: 'Lộc Sấm', level: 31, stage: 2, rarity: 'Rare' },
      { speciesId: 'nimbus_fox', name: 'Hồ Mây', level: 30, stage: 1, rarity: 'Common' },
    ],
  }),
  stage({
    id: 13, name: 'Cổng hư không', lv: 36, kind: 'boss', theme: 'void',
    landmark: 'Cổng tím', objective: 'Hạ đội gác cổng.', encounterType: 'Trùm vùng',
    rewardGold: 2200,
    team: [
      { speciesId: 'aberrant_wolf', name: 'Ma Lang', level: 36, stage: 1, rarity: 'Rare' },
      { speciesId: 'phoenix_solar', name: 'Chu Tước', level: 35, stage: 2, rarity: 'Legendary' },
      { speciesId: 'obsidian_lynx', name: 'Bạch Hổ', level: 35, stage: 2, rarity: 'Legendary' },
    ],
  }),
  stage({
    id: 14, name: 'Vực cuối trời', lv: 42, kind: 'elite', theme: 'void',
    landmark: 'Miệng vực', objective: 'Chuẩn bị cho trùm cuối.', encounterType: 'Tinh anh',
    rewardGold: 2600,
    team: [
      { speciesId: 'rex_primordial', name: 'Bạo Long', level: 42, stage: 2, rarity: 'Legendary' },
      { speciesId: 'gaia_titan', name: 'Gaia', level: 40, stage: 3, rarity: 'Epic' },
      { speciesId: 'leviathan_cannon', name: 'Huyền Vũ', level: 40, stage: 3, rarity: 'Epic' },
    ],
  }),
  stage({
    id: 15, name: 'Điện tâm mộc', lv: 40, kind: 'elite', theme: 'forest',
    landmark: 'Cây cổ', objective: 'Giữ đội hình trước hồi máu địch.', encounterType: 'Tinh anh',
    rewardGold: 2400,
    team: [
      { speciesId: 'gaia_titan', name: 'Gaia', level: 40, stage: 3, rarity: 'Epic' },
      { speciesId: 'bloom_beast', name: 'Cự Thảo', level: 38, stage: 2, rarity: 'Rare' },
      { speciesId: 'rabbit_battle', name: 'Chiến Thố Hộ Vệ', level: 38, stage: 2, rarity: 'Rare' },
    ],
  }),
  stage({
    id: 16, name: 'Bãi muối', lv: 42, kind: 'normal', theme: 'ocean',
    landmark: 'Cồn cát', objective: 'Phá khiên rồi dồn sát thương.', encounterType: 'Giao tranh',
    rewardGold: 2550,
    team: [
      { speciesId: 'tidal_tortoise', name: 'Hải Quy', level: 42, stage: 2, rarity: 'Rare' },
      { speciesId: 'aqua_turtle', name: 'Thủy Quy', level: 40, stage: 1, rarity: 'Common' },
      { speciesId: 'golem_rune', name: 'Nham Ma', level: 41, stage: 2, rarity: 'Rare' },
    ],
  }),
  stage({
    id: 17, name: 'Hang ngọc', lv: 44, kind: 'normal', theme: 'ocean',
    landmark: 'Hang tối', objective: 'Ưu tiên hỗ trợ trước.', encounterType: 'Giao tranh',
    rewardGold: 2700,
    team: [
      { speciesId: 'slime_crystal', name: 'Băng Slime', level: 44, stage: 2, rarity: 'Rare' },
      { speciesId: 'fox_spirit', name: 'Linh Hồ', level: 42, stage: 1, rarity: 'Common' },
      { speciesId: 'raptor_frost', name: 'Băng Raptor', level: 43, stage: 2, rarity: 'Rare' },
    ],
  }),
  stage({
    id: 18, name: 'Thác đêm', lv: 46, kind: 'elite', theme: 'ocean',
    landmark: 'Thác cao', objective: 'Chờ hết khống chế.', encounterType: 'Tinh anh',
    rewardGold: 2900,
    team: [
      { speciesId: 'leviathan_cannon', name: 'Huyền Vũ', level: 46, stage: 3, rarity: 'Epic' },
      { speciesId: 'slime_hydro', name: 'Lam Slime', level: 44, stage: 1, rarity: 'Common' },
      { speciesId: 'tidal_tortoise', name: 'Hải Quy', level: 45, stage: 2, rarity: 'Rare' },
    ],
  }),
  stage({
    id: 19, name: 'Cung lạnh', lv: 48, kind: 'boss', theme: 'ocean',
    landmark: 'Cung băng', objective: 'Hạ thủ lĩnh băng.', encounterType: 'Trùm vùng',
    rewardGold: 3200,
    team: [
      { speciesId: 'aurora_wyrm', name: 'Long Cực Quang', level: 48, stage: 3, rarity: 'Mythic' },
      { speciesId: 'polar_bear', name: 'Mamút Lông', level: 47, stage: 1, rarity: 'Common' },
      { speciesId: 'rime_priest', name: 'Sương Tế', level: 47, stage: 1, rarity: 'Common' },
    ],
  }),
  stage({
    id: 20, name: 'Sườn lôi', lv: 49, kind: 'normal', theme: 'forest',
    landmark: 'Sườn núi', objective: 'Ngắt buff tốc.', encounterType: 'Giao tranh',
    rewardGold: 3400,
    team: [
      { speciesId: 'spark_rodent', name: 'Tinh Nhoáng', level: 49, stage: 1, rarity: 'Common' },
      { speciesId: 'thunder_monarch', name: 'Lôi Thú', level: 49, stage: 2, rarity: 'Rare' },
      { speciesId: 'seed_sprout', name: 'Mầm Xanh', level: 47, stage: 1, rarity: 'Common' },
    ],
  }),
  stage({
    id: 21, name: 'Đỉnh gió', lv: 51, kind: 'normal', theme: 'forest',
    landmark: 'Đỉnh đá', objective: 'Giữ hàng trước.', encounterType: 'Giao tranh',
    rewardGold: 3600,
    team: [
      { speciesId: 'eclipse_stag', name: 'Lộc Nguyệt Thực', level: 51, stage: 1, rarity: 'Common' },
      { speciesId: 'gale_tortoise', name: 'Phong Quy', level: 49, stage: 3, rarity: 'Epic' },
      { speciesId: 'quartz_golem', name: 'Thạch Anh Ma', level: 49, stage: 3, rarity: 'Epic' },
    ],
  }),
  stage({
    id: 22, name: 'Lò thép', lv: 53, kind: 'elite', theme: 'volcano',
    landmark: 'Lò rèn', objective: 'Ưu tiên thú gây bỏng.', encounterType: 'Tinh anh',
    rewardGold: 3850,
    team: [
      { speciesId: 'inferno_dragon', name: 'Hỏa Long', level: 53, stage: 1, rarity: 'Epic' },
      { speciesId: 'flame_raptor', name: 'Hỏa Khủng Long', level: 51, stage: 1, rarity: 'Rare' },
      { speciesId: 'golem_rune', name: 'Nham Ma', level: 51, stage: 2, rarity: 'Rare' },
    ],
  }),
  stage({
    id: 23, name: 'Miệng dung nham', lv: 55, kind: 'boss', theme: 'volcano',
    landmark: 'Caldera lớn', objective: 'Hạ thủ lĩnh núi lửa.', encounterType: 'Trùm vùng',
    rewardGold: 4200,
    team: [
      { speciesId: 'rex_primordial', name: 'Bạo Long', level: 55, stage: 2, rarity: 'Legendary' },
      { speciesId: 'fox_flame', name: 'Tam Vĩ', level: 53, stage: 2, rarity: 'Rare' },
      { speciesId: 'ember_lizard', name: 'Hỏa Tích', level: 51, stage: 1, rarity: 'Common' },
    ],
  }),
  stage({
    id: 24, name: 'Sương tím', lv: 56, kind: 'normal', theme: 'void',
    landmark: 'Sương', objective: 'Giữ khiên trước burst.', encounterType: 'Giao tranh',
    rewardGold: 4500,
    team: [
      { speciesId: 'aberrant_wolf', name: 'Ma Lang', level: 56, stage: 1, rarity: 'Rare' },
      { speciesId: 'obsidian_lynx', name: 'Bạch Hổ', level: 55, stage: 2, rarity: 'Legendary' },
      { speciesId: 'slime_hydro', name: 'Lam Slime', level: 53, stage: 1, rarity: 'Common' },
    ],
  }),
  stage({
    id: 25, name: 'Cầu xương', lv: 58, kind: 'normal', theme: 'void',
    landmark: 'Cầu đá', objective: 'Dồn sát thương ổn định.', encounterType: 'Giao tranh',
    rewardGold: 4800,
    team: [
      { speciesId: 'phoenix_solar', name: 'Chu Tước', level: 58, stage: 2, rarity: 'Legendary' },
      { speciesId: 'aberrant_wolf', name: 'Ma Lang', level: 56, stage: 1, rarity: 'Rare' },
      { speciesId: 'raptor_ancient', name: 'Raptor', level: 54, stage: 1, rarity: 'Rare' },
    ],
  }),
  stage({
    id: 26, name: 'Đài nhật thực', lv: 60, kind: 'elite', theme: 'void',
    landmark: 'Đài đá', objective: 'Chuẩn bị năng lượng cho trùm.', encounterType: 'Tinh anh',
    rewardGold: 5200,
    team: [
      { speciesId: 'eclipse_empress', name: 'Nữ Hoàng Nhật Thực', level: 60, stage: 1, rarity: 'Epic' },
      { speciesId: 'umbral_ox', name: 'Ám Ngưu', level: 59, stage: 1, rarity: 'Common' },
      { speciesId: 'void_moth', name: 'Bướm Hư', level: 58, stage: 1, rarity: 'Common' },
    ],
  }),
  stage({
    id: 27, name: 'Cổng cuối', lv: 62, kind: 'boss', theme: 'void',
    landmark: 'Cổng kép', objective: 'Hạ đội gác cổng cuối.', encounterType: 'Trùm vùng',
    rewardGold: 5600,
    team: [
      { speciesId: 'phoenix_solar', name: 'Chu Tước', level: 62, stage: 2, rarity: 'Legendary' },
      { speciesId: 'rex_primordial', name: 'Bạo Long', level: 61, stage: 2, rarity: 'Legendary' },
      { speciesId: 'leviathan_cannon', name: 'Huyền Vũ', level: 60, stage: 3, rarity: 'Epic' },
    ],
  }),
  stage({
    id: 28, name: 'Hành lang hư', lv: 63, kind: 'elite', theme: 'void',
    landmark: 'Hành lang', objective: 'Giữ đội sống tới lượt nộ.', encounterType: 'Tinh anh',
    rewardGold: 6000,
    team: [
      { speciesId: 'dawn_lion', name: 'Sư Tử Bình Minh', level: 63, stage: 2, rarity: 'Legendary' },
      { speciesId: 'aberrant_wolf', name: 'Ma Lang', level: 62, stage: 1, rarity: 'Rare' },
      { speciesId: 'rabbit_battle', name: 'Chiến Thố Hộ Vệ', level: 61, stage: 2, rarity: 'Rare' },
    ],
  }),
  stage({
    id: 29, name: 'Hư không tận cùng', lv: 65, kind: 'final', theme: 'void',
    landmark: 'Điện cuối', objective: 'Hạ Hư Không Siêu Thần.', encounterType: 'Trùm cuối',
    rewardGold: 8000,
    team: [
      { speciesId: 'void_emperor', name: 'Hư Không Siêu Thần', level: 65, stage: 1, rarity: 'Mythic' },
      { speciesId: 'sky_dragon', name: 'Long Thần', level: 64, stage: 3, rarity: 'Epic' },
      { speciesId: 'phoenix_solar', name: 'Chu Tước', level: 64, stage: 2, rarity: 'Legendary' },
    ],
  }),
];

/** How many foes stand on a stage, and where the boss sits. */
export function stageEncounter(stage: CampaignStage): Array<CampaignEnemyPreview & { formationSlot: number; visualScale: number }> {
  if (stage.kind === 'boss' || stage.kind === 'final') {
    return stage.team.slice(0, 4).map((unit, index) => ({
      ...unit,
      formationSlot: index === 0 ? 1 : 3 + index,
      visualScale: index === 0 ? 1.55 : 0.9,
    }));
  }
  const count =
    stage.id <= 1
      ? 1
      : stage.id <= 3
        ? 2
        : stage.id <= 5
          ? Math.min(3, stage.team.length)
          : Math.min(4, stage.team.length);
  const slots =
    count === 1
      ? [1]
      : count === 2
        ? [0, 2]
        : count === 3
          ? [0, 1, 2]
          : [1, 2, 4, 7];
  return stage.team.slice(0, count).map((unit, index) => ({
    ...unit,
    formationSlot: ('formationSlot' in unit && typeof (unit as { formationSlot?: number }).formationSlot === 'number') ? (unit as { formationSlot: number }).formationSlot : (slots[index] ?? index),
    visualScale: 1,
  }));
}

export const CAMPAIGN_SPECIES_IDS = new Set(
  CAMPAIGN_STAGES.flatMap((stage) => stage.team.map((unit) => unit.speciesId)).filter((speciesId) => {
    return resolveBeastModelUrl(speciesId);
  }),
);

export const CAMPAIGN_STAGE_LAST_IDX = CAMPAIGN_STAGES.length - 1;
export const CAMPAIGN_FINAL_BOSS_IDX = CAMPAIGN_STAGES.findIndex((s) => s.kind === 'final');

export const CAMPAIGN_REGIONS = [
  { name: 'Rừng khởi nguyên', color: '#4ade80', from: 0, to: 3, story: 'Ba thú khởi đầu học đường rừng trước khi thấy cửa nước.' },
  { name: 'Đồng cỏ & vịnh', color: '#38bdf8', from: 4, to: 7, story: 'Đầm mở. Cuối vịnh là đền của Huyền Vũ, quy phía Bắc.' },
  { name: 'Hỏa sơn', color: '#f97316', from: 8, to: 11, story: 'Lò tro. Bạo chúa núi lửa thử những đoàn vừa qua đầm.' },
  { name: 'Rừng sấm', color: '#facc15', from: 12, to: 15, story: 'Cầu mây. Kỳ Lân đi trước, hydra chia tia sấm phía sau.' },
  { name: 'Cung lạnh', color: '#67e8f9', from: 16, to: 19, story: 'Đàn sáng. Mamút và hổ răng kiếm giữ băng, hạc vầng khóa trời.' },
  { name: 'Đỉnh gió', color: '#86efac', from: 20, to: 23, story: 'Gió sau cực quang. Bạch Hổ phía Tây đứng ở rìa sáng.' },
  { name: 'Sương tím', color: '#c084fc', from: 24, to: 26, story: 'Đàn đêm kéo màn. Bạch Trạch báo điềm trước đài nhật thực.' },
  { name: 'Hư không', color: '#a855f7', from: 27, to: 29, story: 'Hai đàn khép lại. Hư Không Siêu Thần đứng sau long và phụng.' },
];
