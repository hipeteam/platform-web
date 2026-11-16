import { HCMapData, registerMap } from './mapSchema';

const map: HCMapData = {
  id: 'sweet_canyon',
  name: 'Sweet Canyon',
  description: 'Candy-laden canyon with narrow paths. Collect sweets, avoid the sticky traps!',
  mode: 'gummy_candy_rush',
  width: 12,
  height: 8,
  tiles: [
    [{type:'candy'},{type:'candy'},{type:'candy'},{type:'candy'},{type:'candy'},{type:'candy'},{type:'candy'},{type:'candy'},{type:'candy'},{type:'candy'},{type:'candy'},{type:'candy'}],
    [{type:'candy'},{type:'gummy'},{type:'velvet'},{type:'gummy'},{type:'candy'},{type:'hazard',hazardDamage:10},{type:'hazard',hazardDamage:10},{type:'candy'},{type:'gummy'},{type:'velvet'},{type:'gummy'},{type:'candy'}],
    [{type:'candy'},{type:'velvet'},{type:'marshmallow'},{type:'velvet'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'velvet'},{type:'marshmallow'},{type:'velvet'},{type:'candy'}],
    [{type:'candy'},{type:'gummy'},{type:'velvet'},{type:'cotton'},{type:'conveyor',conveyorDir:{x:1,y:0}},{type:'candy'},{type:'candy'},{type:'conveyor',conveyorDir:{x:-1,y:0}},{type:'cotton'},{type:'velvet'},{type:'gummy'},{type:'candy'}],
    [{type:'candy'},{type:'gummy'},{type:'cotton'},{type:'conveyor',conveyorDir:{x:-1,y:0}},{type:'candy'},{type:'candy'},{type:'candy'},{type:'candy'},{type:'conveyor',conveyorDir:{x:1,y:0}},{type:'cotton'},{type:'gummy'},{type:'candy'}],
    [{type:'candy'},{type:'velvet'},{type:'marshmallow'},{type:'velvet'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'velvet'},{type:'marshmallow'},{type:'velvet'},{type:'candy'}],
    [{type:'candy'},{type:'gummy'},{type:'velvet'},{type:'gummy'},{type:'candy'},{type:'hazard',hazardDamage:15},{type:'hazard',hazardDamage:15},{type:'candy'},{type:'gummy'},{type:'velvet'},{type:'gummy'},{type:'candy'}],
    [{type:'candy'},{type:'candy'},{type:'candy'},{type:'candy'},{type:'candy'},{type:'candy'},{type:'candy'},{type:'candy'},{type:'candy'},{type:'candy'},{type:'candy'},{type:'candy'}],
  ],
  spawnPoints: [
    { x: 1, y: 1, team: 0 }, { x: 2, y: 1, team: 0 }, { x: 1, y: 2, team: 0 }, { x: 2, y: 2, team: 0 },
    { x: 9, y: 1, team: 1 }, { x: 10, y: 1, team: 1 }, { x: 9, y: 2, team: 1 }, { x: 10, y: 2, team: 1 },
  ],
  metadata: {
    gravity: 1.0,
    friction: 0.8,
    bounce: 0.25,
    timeLimit: 150,
    teamCount: 2,
  },
};

registerMap(map);
export default map;