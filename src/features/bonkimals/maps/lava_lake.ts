import { HCMapData, registerMap } from './mapSchema';

const map: HCMapData = {
  id: 'lava_lake',
  name: 'Lava Lake',
  description: 'Volcanic arena with hazard tiles that damage players standing on them. High bounce, low friction.',
  mode: 'plushie_knockout',
  width: 12,
  height: 8,
  tiles: [
    // Row 0
    [{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'}],
    // Row 1
    [{type:'gummy'},{type:'hazard',hazardDamage:1},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'hazard',hazardDamage:1},{type:'gummy'}],
    // Row 2
    [{type:'gummy'},{type:'gummy'},{type:'velvet'},{type:'velvet'},{type:'velvet'},{type:'velvet'},{type:'velvet'},{type:'velvet'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'}],
    // Row 3
    [{type:'gummy'},{type:'hazard',hazardDamage:1},{type:'velvet'},{type:'hazard',hazardDamage:1},{type:'gummy'},{type:'gummy'},{type:'hazard',hazardDamage:1},{type:'velvet'},{type:'hazard',hazardDamage:1},{type:'gummy'},{type:'hazard',hazardDamage:1},{type:'gummy'}],
    // Row 4
    [{type:'gummy'},{type:'gummy'},{type:'velvet'},{type:'velvet'},{type:'velvet'},{type:'velvet'},{type:'velvet'},{type:'velvet'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'}],
    // Row 5
    [{type:'gummy'},{type:'hazard',hazardDamage:1},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'hazard',hazardDamage:1},{type:'gummy'}],
    // Row 6
    [{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'}],
    // Row 7
    [{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'}],
  ],
  spawnPoints: [
    { x: 1, y: 3, team: 0 }, { x: 2, y: 3, team: 0 },
    { x: 9, y: 4, team: 1 }, { x: 10, y: 4, team: 1 },
  ],
  metadata: {
    gravity: 1.1,
    friction: 0.6,
    bounce: 0.5,
    timeLimit: 90,
    teamCount: 2,
  },
};

registerMap(map);
export default map;
