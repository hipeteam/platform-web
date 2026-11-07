import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { attachProceduralBeastRig, rigPlanForArchetype, surfaceHeatInfluences } from './proceduralBeastRig';

function boxCreature(): THREE.Group {
  const group = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, 1.4), new THREE.MeshStandardMaterial());
  mesh.position.y = 0.25;
  group.add(mesh);
  return group;
}

describe('procedural beast rig', () => {
  it('maps body plans and leaves authored skins alone', () => {
    expect(rigPlanForArchetype('dragon')).toBe('quadruped');
    expect(rigPlanForArchetype('phoenix')).toBe('bird');
    expect(rigPlanForArchetype('slime')).toBeNull();

    const group = boxCreature();
    const mesh = group.children[0] as THREE.Mesh;
    const skinned = new THREE.SkinnedMesh(mesh.geometry, mesh.material);
    group.add(skinned);
    expect(attachProceduralBeastRig(group, 'wolf')).toEqual([]);
  });

  it('skins an unrigged quadruped and drives a walk cycle', () => {
    const group = boxCreature();
    const clips = attachProceduralBeastRig(group, 'turtle');
    expect(clips.map((clip) => clip.name)).toEqual(['Idle', 'Walk', 'Attack', 'Hit', 'Death']);

    const skinned = group.getObjectByProperty('type', 'SkinnedMesh') as THREE.SkinnedMesh;
    expect(skinned.isSkinnedMesh).toBe(true);
    const weights = skinned.geometry.getAttribute('skinWeight');
    const sum = weights.getX(0) + weights.getY(0) + weights.getZ(0) + weights.getW(0);
    expect(sum).toBeCloseTo(1, 4);

    const mixer = new THREE.AnimationMixer(group);
    const walk = clips.find((clip) => clip.name === 'Walk');
    expect(walk).toBeTruthy();
    if (!walk) return;
    const action = mixer.clipAction(walk);
    action.play();
    mixer.update(0.25);
    const leg = group.getObjectByName('FL_Upper') as THREE.Bone;
    expect(Math.abs(leg.quaternion.x)).toBeGreaterThan(0.15);
  });

  it('gives an unrigged bird wings instead of four legs', () => {
    const group = boxCreature();
    const clips = attachProceduralBeastRig(group, 'phoenix');
    expect(clips.map((clip) => clip.name)).toContain('Walk');
    expect(group.getObjectByName('WingL')).toBeTruthy();
    expect(group.getObjectByName('FL_Upper')).toBeFalsy();
  });

  it('keeps a vertex on the bone that reaches it along the surface', () => {
    const positions: number[] = [];
    const indices: number[] = [];
    for (let step = 0; step < 8; step += 1) {
      positions.push(step / 7, 0, 0, step / 7, 0.02, 0);
      if (step < 7) {
        const left = step * 2;
        indices.push(left, left + 1, left + 2, left + 1, left + 3, left + 2);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    const influences = surfaceHeatInfluences(geometry, [
      { name: 'Near', parent: null, x: 0, y: 1, z: 0 },
      { name: 'Far', parent: null, x: 0.55, y: 0, z: 0 },
    ]);
    expect(influences[0][0].bone).toBe(0);
    expect(influences[0][0].weight).toBeGreaterThan(0.8);
    const straight = 1 / (1 + 0.001);
    const across = 1 / (0.55 + 0.001);
    expect(straight / (straight + across)).toBeLessThan(0.7);
  });
});
