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
    id: 'rail-rush',
    title: 'Rail Rush',
    subtitle: 'Server-authoritative 2D co-op train builder',
    description:
      'Chop trees, mine rock, lay track, and deliver to the station before the train overheats. 2-6 players, 20 Hz server sim.',
    availability: 'prototype',
    href: '/games/rail-rush',
  },
  {
    id: 'fortress-chaos',
    title: 'Fortress Chaos',
    subtitle: 'Server-authoritative 2D co-op castle defense',
    description:
      'Load cannons, shoot enemies, repair walls, and revive teammates across 5 waves. 2-6 players, 20 Hz server sim.',
    availability: 'prototype',
    href: '/games/fortress-chaos',
  },
] as const satisfies readonly GameCatalogEntry[];
