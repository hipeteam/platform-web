import { HCMapData, registerMap } from './mapSchema';

const map: HCMapData = {
  id: 'marshmallow_maze',
  name: 'Marshmallow Maze',
  description: 'Soft marshmallow bounce blocks and center belts turn close-quarters brawls into pinball chaos!',
  mode: 'plushie_knockout',
  width: 12,
  height: 8,
  tiles: [
    [{type:'marshmallow'},{type:'marshmallow'},{type:'marshmallow'},{type:'marshmallow'},{type:'marshmallow'},{type:'marshmallow'},{type:'marshmallow'},{type:'marshmallow'},{type:'marshmallow'},{type:'marshmallow'},{type:'marshmallow'},{type:'marshmallow'}],
    [{type:'marshmallow'},{type:'gummy'},{type:'gummy'},{type:'marshmallow'},{type:'candy'},{type:'candy'},{type:'candy'},{type:'candy'},{type:'marshmallow'},{type:'gummy'},{type:'gummy'},{type:'marshmallow'}],
    [{type:'marshmallow'},{type:'gummy'},{type:'velvet'},{type:'marshmallow'},{type:'marshmallow'},{type:'hazard',hazardDamage:10},{type:'hazard',hazardDamage:10},{type:'marshmallow'},{type:'marshmallow'},{type:'velvet'},{type:'gummy'},{type:'marshmallow'}],
    [{type:'marshmallow'},{type:'velvet'},{type:'velvet'},{type:'marshmallow'},{type:'cotton'},{type:'gummy'},{type:'gummy'},{type:'cotton'},{type:'marshmallow'},{type:'velvet'},{type:'velvet'},{type:'marshmallow'}],
    [{type:'marshmallow'},{type:'velvet'},{type:'cotton'},{type:'marshmallow'},{type:'gummy'},{type:'conveyor',conveyorDir:{x:1,y:0}},{type:'conveyor',conveyorDir:{x:-1,y:0}},{type:'gummy'},{type:'marshmallow'},{type:'cotton'},{type:'velvet'},{type:'marshmallow'}],
    [{type:'marshmallow'},{type:'gummy'},{type:'velvet'},{type:'marshmallow'},{type:'marshmallow'},{type:'hazard',hazardDamage:15},{type:'hazard',hazardDamage:15},{type:'marshmallow'},{type:'marshmallow'},{type:'velvet'},{type:'gummy'},{type:'marshmallow'}],
    [{type:'marshmallow'},{type:'gummy'},{type:'gummy'},{type:'marshmallow'},{type:'candy'},{type:'candy'},{type:'candy'},{type:'candy'},{type:'marshmallow'},{type:'gummy'},{type:'gummy'},{type:'marshmallow'}],
    [{type:'marshmallow'},{type:'marshmallow'},{type:'marshmallow'},{type:'marshmallow'},{type:'marshmallow'},{type:'marshmallow'},{type:'marshmallow'},{type:'marshmallow'},{type:'marshmallow'},{type:'marshmallow'},{type:'marshmallow'},{type:'marshmallow'}],
  ],
  spawnPoints: [
    { x: 1, y: 1, team: 0 }, { x: 2, y: 1, team: 0 }, { x: 1, y: 2, team: 0 }, { x: 2, y: 2, team: 0 },
    { x: 9, y: 1, team: 1 }, { x: 10, y: 1, team: 1 }, { x: 9, y: 2, team: 1 }, { x: 10, y: 2, team: 1 },
  ],
  metadata: {
    gravity: 0.9,
    friction: 0.85,
    bounce: 0.4,
    timeLimit: 150,
    teamCount: 2,
  },
};

registerMap(map);
export default map;