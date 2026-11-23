import type { CombatRole, ConnectionStatus, Creature, ElementType } from '../../types';
import type { PlayerBeast } from '../../types/beast.types';
import { BEAST_CATALOG } from '../../services/beastCatalog';
import { createCombatantState } from '../../services/combatDamageEngine';

export function playerBeastToCreature(beast: PlayerBeast): Creature {
  const species = BEAST_CATALOG[beast.speciesId] || BEAST_CATALOG.ember_lizard;
  const combatUnit = createCombatantState(beast);
  return {
    id: beast.instanceId,
    species_id: beast.speciesId,
    name: species.name,
    title: species.title,
    nickname: beast.nickname || species.name,
    element: species.element as ElementType,
    role: species.role as CombatRole,
    level: beast.level,
    xp: beast.xp,
    evolution_tier: species.stage,
    evolution_line: [species.name],
    max_hp: combatUnit.maxHp,
    current_hp: combatUnit.currentHp,
    attack: Math.round(
      species.baseStats.atk *
        (1 + (beast.level - 1) * 0.04) *
        (1 + (beast.stars - 1) * 0.15) *
        (1 + (beast.bond / 100) * 0.1) *
        (beast.isShiny ? 1.15 : 1.0) *
        (beast.equippedRune === 'fury' ? 1.25 : beast.equippedRune === 'vampire' ? 1.1 : 1),
    ),
    defense: Math.round(
      species.baseStats.def *
        (1 + (beast.level - 1) * 0.04) *
        (1 + (beast.stars - 1) * 0.15) *
        (1 + (beast.bond / 100) * 0.1) *
        (beast.isShiny ? 1.15 : 1.0) *
        (beast.equippedRune === 'vitality' ? 1.15 : 1),
    ),
    speed: Math.round(
      (species.baseStats.spd + beast.level * 2 + (beast.equippedRune === 'swift' ? 22 : 0)) *
        (beast.isShiny ? 1.05 : 1),
    ),
    bond: beast.bond,
    stars: beast.stars,
    is_shiny: beast.isShiny,
    equipped_rune: beast.equippedRune,
    is_in_team: true,
    skills: species.skills.map((s) => ({
      id: s.id,
      name: s.name,
      type: s.category,
      power: s.power,
      energyCost: s.energyCost,
      desc: s.description,
    })),
  };
}

export function normalizeRoomCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 16);
}

export function isValidRoomCode(raw: string): boolean {
  const normalized = normalizeRoomCode(raw);
  return normalized.length >= 3 && normalized.length <= 16;
}

export function clampPercentage(value: number, max: number): number {
  if (max <= 0 || !Number.isFinite(value) || !Number.isFinite(max)) return 0;
  return Math.min(100, Math.max(0, Math.round((value / max) * 100)));
}

export function computeWinRatePercent(wins: number, losses: number): number {
  const total = Math.max(0, wins) + Math.max(0, losses);
  if (total === 0) return 0;
  return clampPercentage(Math.max(0, wins), total);
}

export function resolveConnectionMeta(status: ConnectionStatus): {
  isConnected: boolean;
  isConnecting: boolean;
  color: string;
  label: string;
} {
  const isConnected = status === 'CONNECTED';
  const isConnecting = status === 'CONNECTING';
  const color = status === 'OFFLINE' ? '#fb7185' : '#94a3b8';
  const label = isConnected
    ? 'PvP đã kết nối'
    : isConnecting
      ? 'Đang kết nối PvP'
      : status === 'OFFLINE'
        ? 'Lỗi kết nối PvP'
        : 'Chưa kết nối PvP';
  return { isConnected, isConnecting, color, label };
}
