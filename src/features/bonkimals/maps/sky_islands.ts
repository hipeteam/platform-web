import { HCMapData, registerMap } from './mapSchema';

const map: HCMapData = {
  id: 'sky_islands',
  name: 'Sky Islands',
  description: 'Floating islands with conveyor tiles that push players toward the edges. Careful not to fall off.',
  mode: 'color_rush',
  width: 12,
  height: 8,
  tiles: [
    // Row 0
    [{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'}],
    // Row 1
    [{type:'gummy'},{type:'conveyor',conveyorDir:{x:1,y:0}},{type:'gummy'},{type:'gummy'},{type:'conveyor',conveyorDir:{x:-1,y:0}},{type:'gummy'},{type:'gummy'},{type:'conveyor',conveyorDir:{x:1,y:0}},{type:'gummy'},{type:'gummy'},{type:'conveyor',conveyorDir:{x:-1,y:0}},{type:'gummy'}],
    // Row 2
    [{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'}],
    // Row 3
    [{type:'gummy'},{type:'conveyor',conveyorDir:{x:-1,y:0}},{type:'gummy'},{type:'gummy'},{type:'conveyor',conveyorDir:{x:1,y:0}},{type:'gummy'},{type:'gummy'},{type:'conveyor',conveyorDir:{x:-1,y:0}},{type:'gummy'},{type:'gummy'},{type:'conveyor',conveyorDir:{x:1,y:0}},{type:'gummy'}],
    // Row 4
    [{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'}],
    // Row 5
    [{type:'gummy'},{type:'conveyor',conveyorDir:{x:1,y:0}},{type:'gummy'},{type:'gummy'},{type:'conveyor',conveyorDir:{x:-1,y:0}},{type:'gummy'},{type:'gummy'},{type:'conveyor',conveyorDir:{x:1,y:0}},{type:'gummy'},{type:'gummy'},{type:'conveyor',conveyorDir:{x:-1,y:0}},{type:'gummy'}],
    // Row 6
    [{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'}],
    // Row 7
    [{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'}],
  ],
  spawnPoints: [
    { x: 1, y: 3, team: 0 }, { x: 2, y: 3, team: 0 }, { x: 1, y: 4, team: 0 }, { x: 2, y: 4, team: 0 },
    { x: 9, y: 3, team: 1 }, { x: 10, y: 3, team: 1 }, { x: 9, y: 4, team: 1 }, { x: 10, y: 4, team: 1 },
  ],
  metadata: {
    gravity: 0.9,
    friction: 0.7,
    bounce: 0.2,
    timeLimit: 120,
  },
};

registerMap(map);
export default map;
