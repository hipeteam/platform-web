import { HCMapData, registerMap } from './mapSchema';

const map: HCMapData = {
  id: 'velvet_valley',
  name: 'Velvet Valley',
  description: 'Smooth velvet slopes with conveyor currents. Speed is key, but control is everything.',
  mode: 'plushie_knockout',
  width: 12,
  height: 8,
  tiles: [
    [{type:'ledge',ledgeNormal:{x:0,y:1}},{type:'velvet'},{type:'velvet'},{type:'conveyor',conveyorDir:{x:1,y:0}},{type:'conveyor',conveyorDir:{x:1,y:0}},{type:'velvet'},{type:'velvet'},{type:'conveyor',conveyorDir:{x:-1,y:0}},{type:'conveyor',conveyorDir:{x:-1,y:0}},{type:'velvet'},{type:'velvet'},{type:'ledge',ledgeNormal:{x:0,y:1}}],
    [{type:'velvet'},{type:'gummy'},{type:'velvet'},{type:'velvet'},{type:'velvet'},{type:'hazard',hazardDamage:5},{type:'hazard',hazardDamage:5},{type:'velvet'},{type:'velvet'},{type:'velvet'},{type:'gummy'},{type:'velvet'}],
    [{type:'velvet'},{type:'velvet'},{type:'velvet'},{type:'conveyor',conveyorDir:{x:0,y:1}},{type:'velvet'},{type:'cotton'},{type:'cotton'},{type:'velvet'},{type:'conveyor',conveyorDir:{x:0,y:-1}},{type:'velvet'},{type:'velvet'},{type:'velvet'}],
    [{type:'conveyor',conveyorDir:{x:1,y:0}},{type:'velvet'},{type:'conveyor',conveyorDir:{x:1,y:0}},{type:'velvet'},{type:'gummy'},{type:'marshmallow'},{type:'marshmallow'},{type:'gummy'},{type:'velvet'},{type:'conveyor',conveyorDir:{x:-1,y:0}},{type:'velvet'},{type:'conveyor',conveyorDir:{x:-1,y:0}}],
    [{type:'conveyor',conveyorDir:{x:-1,y:0}},{type:'velvet'},{type:'conveyor',conveyorDir:{x:-1,y:0}},{type:'velvet'},{type:'marshmallow'},{type:'gummy'},{type:'gummy'},{type:'marshmallow'},{type:'velvet'},{type:'conveyor',conveyorDir:{x:1,y:0}},{type:'velvet'},{type:'conveyor',conveyorDir:{x:1,y:0}}],
    [{type:'velvet'},{type:'velvet'},{type:'velvet'},{type:'conveyor',conveyorDir:{x:0,y:-1}},{type:'velvet'},{type:'cotton'},{type:'cotton'},{type:'velvet'},{type:'conveyor',conveyorDir:{x:0,y:1}},{type:'velvet'},{type:'velvet'},{type:'velvet'}],
    [{type:'velvet'},{type:'gummy'},{type:'velvet'},{type:'velvet'},{type:'velvet'},{type:'hazard',hazardDamage:5},{type:'hazard',hazardDamage:5},{type:'velvet'},{type:'velvet'},{type:'velvet'},{type:'gummy'},{type:'velvet'}],
    [{type:'ledge',ledgeNormal:{x:0,y:-1}},{type:'velvet'},{type:'velvet'},{type:'conveyor',conveyorDir:{x:-1,y:0}},{type:'conveyor',conveyorDir:{x:-1,y:0}},{type:'velvet'},{type:'velvet'},{type:'conveyor',conveyorDir:{x:1,y:0}},{type:'conveyor',conveyorDir:{x:1,y:0}},{type:'velvet'},{type:'velvet'},{type:'ledge',ledgeNormal:{x:0,y:-1}}],
  ],
  spawnPoints: [
    { x: 1, y: 0 }, { x: 5, y: 0 }, { x: 6, y: 0 }, { x: 10, y: 0 },
    { x: 1, y: 7 }, { x: 5, y: 7 }, { x: 6, y: 7 }, { x: 10, y: 7 },
  ],
  metadata: {
    gravity: 1.0,
    friction: 0.5,
    bounce: 0.2,
    timeLimit: 180,
  },
};

registerMap(map);
export default map;