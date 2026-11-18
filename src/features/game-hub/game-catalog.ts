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
    id: 'bonkimals',
    title: 'Bonkimals',
    subtitle: '3D plushie party arena',
    description:
      'Create or join a 3D physics party room, pick your plushie, and compete across Party Cup, Color Rush, Plushie Knockout, and Candy Rush with friends or bots.',
    availability: 'available',
    href: '/bonkimals',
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
] as const satisfies readonly GameCatalogEntry[];
