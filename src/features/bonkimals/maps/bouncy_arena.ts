import { HCMapData, registerMap } from './mapSchema';

const map: HCMapData = {
  id: 'bouncy_arena',
  name: 'Bouncy Arena',
  description: 'Spring-loaded arena with launch pads. Master the bounce to knock opponents out!',
  mode: 'plushie_knockout',
  width: 12,
  height: 8,
  tiles: [
    [{type:'ledge',ledgeNormal:{x:0,y:1}},{type:'ledge',ledgeNormal:{x:0,y:1}},{type:'bouncy'},{type:'bouncy'},{type:'bouncy'},{type:'bouncy'},{type:'bouncy'},{type:'bouncy'},{type:'bouncy'},{type:'bouncy'},{type:'ledge',ledgeNormal:{x:0,y:1}},{type:'ledge',ledgeNormal:{x:0,y:1}}],
    [{type:'ledge',ledgeNormal:{x:0,y:1}},{type:'gummy'},{type:'bouncy'},{type:'velvet'},{type:'velvet'},{type:'gummy'},{type:'gummy'},{type:'velvet'},{type:'velvet'},{type:'bouncy'},{type:'gummy'},{type:'ledge',ledgeNormal:{x:0,y:1}}],
    [{type:'bouncy'},{type:'bouncy'},{type:'gummy'},{type:'gummy'},{type:'hazard',hazardDamage:10},{type:'gummy'},{type:'gummy'},{type:'hazard',hazardDamage:10},{type:'gummy'},{type:'gummy'},{type:'bouncy'},{type:'bouncy'}],
    [{type:'bouncy'},{type:'velvet'},{type:'velvet'},{type:'gummy'},{type:'cotton'},{type:'cotton'},{type:'cotton'},{type:'cotton'},{type:'gummy'},{type:'velvet'},{type:'velvet'},{type:'bouncy'}],
    [{type:'bouncy'},{type:'velvet'},{type:'velvet'},{type:'cotton'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'gummy'},{type:'cotton'},{type:'velvet'},{type:'velvet'},{type:'bouncy'}],
    [{type:'bouncy'},{type:'bouncy'},{type:'gummy'},{type:'cotton'},{type:'cotton'},{type:'hazard',hazardDamage:15},{type:'hazard',hazardDamage:15},{type:'cotton'},{type:'cotton'},{type:'gummy'},{type:'bouncy'},{type:'bouncy'}],
    [{type:'gummy'},{type:'bouncy'},{type:'bouncy'},{type:'velvet'},{type:'velvet'},{type:'gummy'},{type:'gummy'},{type:'velvet'},{type:'velvet'},{type:'bouncy'},{type:'bouncy'},{type:'gummy'}],
    [{type:'ledge',ledgeNormal:{x:0,y:-1}},{type:'ledge',ledgeNormal:{x:0,y:-1}},{type:'bouncy'},{type:'bouncy'},{type:'bouncy'},{type:'bouncy'},{type:'bouncy'},{type:'bouncy'},{type:'bouncy'},{type:'bouncy'},{type:'bouncy'},{type:'ledge',ledgeNormal:{x:0,y:-1}},{type:'ledge',ledgeNormal:{x:0,y:-1}}],
  ],
  spawnPoints: [
    { x: 2, y: 1 }, { x: 3, y: 1 }, { x: 8, y: 1 }, { x: 9, y: 1 },
    { x: 2, y: 6 }, { x: 3, y: 6 }, { x: 8, y: 6 }, { x: 9, y: 6 },
  ],
  metadata: {
    gravity: 1.1,
    friction: 0.7,
    bounce: 0.7,
    timeLimit: 180,
  },
};

registerMap(map);
export default map;