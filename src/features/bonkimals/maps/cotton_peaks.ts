import { HCMapData, registerMap } from './mapSchema';

const map: HCMapData = {
  id: 'cotton_peaks',
  name: 'Cotton Peaks',
  description: 'Wind-swept cotton highland with gust corridors and bouncy ridges. Hold your footing!',
  mode: 'plushie_knockout',
  width: 12,
  height: 8,
  tiles: [
    [{type:'cotton'},{type:'cotton'},{type:'bouncy'},{type:'cotton'},{type:'cotton'},{type:'cotton'},{type:'cotton'},{type:'cotton'},{type:'bouncy'},{type:'cotton'},{type:'cotton'},{type:'cotton'}],
    [{type:'cotton'},{type:'bouncy'},{type:'cotton'},{type:'cotton'},{type:'bouncy'},{type:'cotton'},{type:'cotton'},{type:'bouncy'},{type:'cotton'},{type:'cotton'},{type:'bouncy'},{type:'cotton'}],
    [{type:'bouncy'},{type:'cotton'},{type:'cotton'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'cotton'},{type:'bouncy'}],
    [{type:'cotton'},{type:'cotton'},{type:'gummy'},{type:'velvet'},{type:'velvet'},{type:'gummy'},{type:'gummy'},{type:'velvet'},{type:'velvet'},{type:'gummy'},{type:'cotton'},{type:'cotton'}],
    [{type:'cotton'},{type:'cotton'},{type:'gummy'},{type:'velvet'},{type:'velvet'},{type:'gummy'},{type:'gummy'},{type:'velvet'},{type:'velvet'},{type:'gummy'},{type:'cotton'},{type:'cotton'}],
    [{type:'bouncy'},{type:'cotton'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'cotton'},{type:'bouncy'}],
    [{type:'cotton'},{type:'bouncy'},{type:'cotton'},{type:'cotton'},{type:'bouncy'},{type:'cotton'},{type:'cotton'},{type:'bouncy'},{type:'cotton'},{type:'cotton'},{type:'bouncy'},{type:'cotton'}],
    [{type:'cotton'},{type:'cotton'},{type:'bouncy'},{type:'cotton'},{type:'cotton'},{type:'cotton'},{type:'cotton'},{type:'cotton'},{type:'bouncy'},{type:'cotton'},{type:'cotton'},{type:'cotton'}],
  ],
  spawnPoints: [
    { x: 1, y: 3, team: 0 }, { x: 2, y: 3, team: 0 }, { x: 1, y: 4, team: 0 }, { x: 2, y: 4, team: 0 },
    { x: 9, y: 3, team: 1 }, { x: 10, y: 3, team: 1 }, { x: 9, y: 4, team: 1 }, { x: 10, y: 4, team: 1 },
  ],
  metadata: {
    gravity: 0.95,
    friction: 0.75,
    bounce: 0.55,
    timeLimit: 120,
    teamCount: 2,
  },
};

registerMap(map);
export default map;