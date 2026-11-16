import { HCMapData, registerMap } from './mapSchema';

const map: HCMapData = {
  id: 'gummy_plains',
  name: 'Gummy Plains',
  description: 'Classic flat arena with gummy tiles and gentle hills. Perfect for Color Rush beginners.',
  mode: 'color_rush',
  width: 12,
  height: 8,
  tiles: [
    // Row 0 (top)
    [{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'cotton'},{type:'cotton'},{type:'gummy'},{type:'gummy'},{type:'cotton'},{type:'cotton'},{type:'gummy'},{type:'gummy'},{type:'gummy'}],
    // Row 1
    [{type:'gummy'},{type:'cotton'},{type:'cotton'},{type:'cotton'},{type:'cotton'},{type:'gummy'},{type:'gummy'},{type:'cotton'},{type:'cotton'},{type:'cotton'},{type:'cotton'},{type:'gummy'}],
    // Row 2
    [{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'}],
    // Row 3 (middle)
    [{type:'gummy'},{type:'gummy'},{type:'velvet'},{type:'velvet'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'velvet'},{type:'velvet'},{type:'gummy'},{type:'gummy'}],
    // Row 4
    [{type:'gummy'},{type:'gummy'},{type:'velvet'},{type:'velvet'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'velvet'},{type:'velvet'},{type:'gummy'},{type:'gummy'}],
    // Row 5
    [{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'}],
    // Row 6
    [{type:'gummy'},{type:'cotton'},{type:'cotton'},{type:'cotton'},{type:'cotton'},{type:'gummy'},{type:'gummy'},{type:'cotton'},{type:'cotton'},{type:'cotton'},{type:'cotton'},{type:'gummy'}],
    // Row 7 (bottom)
    [{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'cotton'},{type:'cotton'},{type:'gummy'},{type:'gummy'},{type:'cotton'},{type:'cotton'},{type:'gummy'},{type:'gummy'},{type:'gummy'}],
  ],
  spawnPoints: [
    { x: 1, y: 3, team: 0 }, { x: 2, y: 3, team: 0 }, { x: 1, y: 4, team: 0 }, { x: 2, y: 4, team: 0 },
    { x: 9, y: 3, team: 1 }, { x: 10, y: 3, team: 1 }, { x: 9, y: 4, team: 1 }, { x: 10, y: 4, team: 1 },
  ],
  metadata: {
    gravity: 1.0,
    friction: 0.85,
    bounce: 0.3,
    timeLimit: 120,
    teamCount: 2,
  },
};

registerMap(map);
export default map;