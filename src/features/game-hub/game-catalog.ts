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
] as const satisfies readonly GameCatalogEntry[];
