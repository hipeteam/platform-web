import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { attachQilinRig, isQilinSpecies } from './qilinRig';

describe('qilinRig', () => {
  it('correctly identifies all 3 species in the Kỳ Lân evolutionary line', () => {
    expect(isQilinSpecies('cloud_ram')).toBe(true);
    expect(isQilinSpecies('cloud_fawn')).toBe(true);
    expect(isQilinSpecies('celestial_qilin_lord')).toBe(true);
    expect(isQilinSpecies('white_tiger')).toBe(false);
    expect(isQilinSpecies('ember_lizard')).toBe(false);
  });

  it('attaches dedicated quadruped rig to a mesh and generates Idle, Walk, Attack, Hit, Death clips', () => {
    const scene = new THREE.Group();
    const geom = new THREE.BoxGeometry(1, 1, 1.5, 4, 4, 4);
    const mat = new THREE.MeshBasicMaterial();
    const mesh = new THREE.Mesh(geom, mat);
    scene.add(mesh);

    const clips = attachQilinRig(scene);
    expect(clips.length).toBe(5);

    const names = clips.map((c) => c.name);
    expect(names).toContain('Idle');
    expect(names).toContain('Walk');
    expect(names).toContain('Attack');
    expect(names).toContain('Hit');
    expect(names).toContain('Death');

    let skinned: THREE.SkinnedMesh | null = null;
    scene.traverse((child) => {
      if (child instanceof THREE.SkinnedMesh) skinned = child;
    });
    expect(skinned).not.toBeNull();
    const targetSkinned = skinned as unknown as THREE.SkinnedMesh;
    expect(targetSkinned.skeleton.bones.length).toBe(18);

    const boneNames = targetSkinned.skeleton.bones.map((b: THREE.Bone) => b.name);
    expect(boneNames).toContain('FL_Upper');
    expect(boneNames).toContain('FR_Upper');
    expect(boneNames).toContain('BL_Upper');
    expect(boneNames).toContain('BR_Upper');
    expect(boneNames).toContain('Head');
    expect(boneNames).toContain('Tail');

    // Verify clips can be played on an AnimationMixer without error
    const mixer = new THREE.AnimationMixer(targetSkinned);
    clips.forEach((clip) => {
      const action = mixer.clipAction(clip);
      action.play();
    });
    expect(() => mixer.update(0.016)).not.toThrow();
  });
});
