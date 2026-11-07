import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { attachSpeciesMarks, speciesHasBodyMarks } from './speciesMarks';

function chain(parentName: string, childName: string, length: number): THREE.Group {
  const host = new THREE.Group();
  const anchor = new THREE.Bone();
  anchor.name = parentName;
  const tip = new THREE.Bone();
  tip.name = childName;
  tip.position.y = length;
  anchor.add(tip);
  host.add(anchor);
  return host;
}

function markCount(root: THREE.Object3D): number {
  let count = 0;
  root.traverse((child) => {
    if (child.name === 'species-mark' && (child as THREE.Mesh).isMesh) count += 1;
  });
  return count;
}

describe('species body marks', () => {
  it('limits marks to shared bodies that still need a readable part', () => {
    expect(speciesHasBodyMarks('fox_flame')).toBe(true);
    expect(speciesHasBodyMarks('thunder_monarch')).toBe(true);
    expect(speciesHasBodyMarks('dawn_lion')).toBe(false);
    expect(speciesHasBodyMarks('bloom_beast')).toBe(false);
    expect(speciesHasBodyMarks('polar_bear')).toBe(true);
    expect(speciesHasBodyMarks('basalt_ape')).toBe(true);
    expect(speciesHasBodyMarks('fox_spirit')).toBe(false);
    expect(speciesHasBodyMarks('ember_lizard')).toBe(false);
    expect(speciesHasBodyMarks('void_emperor')).toBe(true);
    expect(speciesHasBodyMarks('eclipse_empress')).toBe(true);
    expect(speciesHasBodyMarks('caldera_tyrant')).toBe(true);
    expect(speciesHasBodyMarks('sky_dragon')).toBe(true);
    expect(speciesHasBodyMarks('aurora_wyrm')).toBe(false);
    expect(speciesHasBodyMarks('shade_naga')).toBe(true);
    expect(speciesHasBodyMarks('silt_serpent')).toBe(true);
    expect(speciesHasBodyMarks('storm_serpent')).toBe(true);
  });

  it('grows extra tails on the fire fox', () => {
    const three = chain('Tail1', 'Tail8', 1.4);
    const colors = { color: 0x112233, emissive: 0x445566 };
    const materials = attachSpeciesMarks(three, 'fox_flame', colors);
    expect(markCount(three)).toBe(10);
    expect(materials[0].color.getHex()).toBe(0x112233);
    expect(materials[0].emissive.getHex()).toBe(0x445566);
  });

  it('adds horns, a mane, tusks and stone shoulders on the matching bones', () => {
    expect(markCount(attachHost('thunder_monarch'))).toBeGreaterThan(4);
    expect(markCount(attachHost('dawn_lion'))).toBe(0);
    expect(markCount(attachHost('polar_bear'))).toBe(3);
    const ape = attachHost('basalt_ape');
    const torso = new THREE.Bone();
    torso.name = 'Torso';
    ape.add(torso);
    attachSpeciesMarks(ape, 'basalt_ape');
    expect(markCount(ape)).toBe(2);
  });

  it('builds phoenix plumes and a shell serpent from the body bounds', () => {
    const phoenix = new THREE.Group();
    phoenix.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1.4, 2)));
    const turtle = new THREE.Group();
    turtle.add(new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.8, 2)));
    expect(markCount(withMarks(phoenix, 'phoenix_solar'))).toBe(0);
    expect(markCount(withMarks(turtle, 'leviathan_cannon'))).toBe(10);
    const voidGod = new THREE.Group();
    voidGod.add(new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.8, 0.8)));
    const empress = new THREE.Group();
    empress.add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.8, 0.7)));
    expect(markCount(withMarks(voidGod, 'void_emperor'))).toBe(2);
    expect(markCount(withMarks(empress, 'eclipse_empress'))).toBe(1);
    expect(markCount(attachHost('caldera_tyrant'))).toBe(1);
    expect(markCount(attachHost('silt_serpent'))).toBe(1);
    expect(markCount(attachHost('sky_dragon'))).toBe(4);
    expect(markCount(attachHost('aurora_wyrm'))).toBe(0);
    expect(markCount(attachHost('shade_naga'))).toBe(2);
    expect(markCount(attachHost('storm_serpent'))).toBe(2);
  });
});

function attachHost(speciesId: string): THREE.Group {
  const host = new THREE.Group();
  const neck = new THREE.Bone();
  neck.name = 'Neck';
  const head = new THREE.Bone();
  head.name = 'Head';
  head.position.y = 1;
  const chest = new THREE.Bone();
  chest.name = 'Body';
  const hips = new THREE.Bone();
  hips.name = 'Hips';
  hips.position.y = -1.2;
  neck.add(head);
  host.add(neck, chest, hips);
  attachSpeciesMarks(host, speciesId);
  return host;
}

function withMarks(host: THREE.Group, speciesId: string): THREE.Group {
  attachSpeciesMarks(host, speciesId);
  return host;
}
