export type GameAvailability = 'available' | 'prototype' | 'planned';

export interface GameCatalogEntry {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  availability: GameAvailability;
  href?: string;
  externalUrl?: string;
}

export const gameCatalog = [
  {
    id: 'anima-arena',
    title: 'Anima Arena',
    subtitle: 'Online creature arena',
    description:
      'Explore, train and battle with your beasts across the existing Anima Arena modes.',
    availability: 'available',
    href: '/anima-arena',
  },
  {
    id: 'happy-club',
    title: 'Happy Club',
    subtitle: 'Realtime party mini-games',
    description:
      'Create or join a room and play server-authoritative Color Rush with friends in real time.',
    availability: 'available',
    href: '/happy-club',
  },
  {
    id: 'birdie-bash',
    title: 'Birdie Bash',
    subtitle: 'Cute 3D badminton game in your browser',
    description:
      'Cute 3D badminton game playable directly in your browser at birdiebash.pro.vn with vibrant cartoon graphics.',
    availability: 'available',
    href: '/games/birdie-bash',
    externalUrl: 'https://birdiebash.pro.vn/',
  },
  {
    id: 'faction-survival',
    title: 'Faction Survival Warfare',
    subtitle: 'PvPvE siege survival',
    description:
      'A multiplayer realtime prototype with an authoritative lobby, match state and movement test client. Gameplay, art and recovery are not production-ready.',
    availability: 'prototype',
    href: '/games/faction-survival',
  },
] as const satisfies readonly GameCatalogEntry[];
