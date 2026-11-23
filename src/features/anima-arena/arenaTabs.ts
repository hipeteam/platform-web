export const ANIMA_ARENA_TABS = [
  'campaign',
  'sanctuary',
  'beasts',
  'gacha',
  'combat',
  'pvp',
] as const;

export type AnimaArenaTab = (typeof ANIMA_ARENA_TABS)[number];

export const LAST_BEAST_PATH_KEY = 'anima_arena_last_beast_path';

export function isBeastArenaPath(path: string): boolean {
  return (
    (path.startsWith('/anima-arena') || path.startsWith('/arena')) &&
    !path.includes('/slither')
  );
}

export function isSlitherPath(pathname: string): boolean {
  return pathname.replace(/\/$/, '').endsWith('/slither');
}

export function resolveArenaTab(pathname: string): AnimaArenaTab {
  const normalized = pathname.replace(/\/$/, '');
  if (normalized.endsWith('/gacha')) return 'gacha';
  if (normalized.endsWith('/beasts')) return 'beasts';
  if (normalized.endsWith('/pvp')) return 'pvp';
  if (normalized.endsWith('/sanctuary')) return 'sanctuary';
  if (normalized.endsWith('/combat') || normalized === '/arena') return 'combat';
  return 'campaign';
}

export function buildCombatRoute(
  stageIdx: number,
  mode: 'pve' | 'ai' = 'pve',
  aiChallengeIdx = 0
): string {
  const safeStage = Math.max(0, stageIdx);
  const safeAi = Math.max(0, aiChallengeIdx);
  return mode === 'ai'
    ? `/anima-arena/combat?stage=${safeStage}&mode=ai&ai=${safeAi}`
    : `/anima-arena/combat?stage=${safeStage}`;
}

export function getArenaTabPath(tab: Exclude<AnimaArenaTab, 'combat'>): string {
  if (tab === 'campaign') return '/anima-arena';
  return `/anima-arena/${tab}`;
}

export function clampStageIdx(
  requestedStageIdx: number,
  unlockedStageIdx: number,
  totalStages: number
): number {
  const maxStage = Math.max(0, totalStages - 1);
  const safeUnlocked = Math.max(0, Math.min(unlockedStageIdx, maxStage));
  if (
    Number.isInteger(requestedStageIdx) &&
    requestedStageIdx >= 0 &&
    requestedStageIdx <= safeUnlocked
  ) {
    return requestedStageIdx;
  }
  return safeUnlocked;
}
