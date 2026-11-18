import * as THREE from 'three';
import {
  createInstancedFurShellPass,
  createPlushieFurMaterial,
  type FurShellConfig,
  type InstancedFurShellHandle,
} from './PlushieFurMaterial';

export type PlushieSkinType = 'fur' | 'smooth' | 'feather';

export interface UpgradedMeshResources {
  ownedMaterials: THREE.Material[];
  furShellHandles: InstancedFurShellHandle[];
}

/** Per-skinType material overrides applied on top of createPlushieFurMaterial defaults. */
function applySkinTypeOverrides(mat: THREE.MeshPhysicalMaterial, skinType: PlushieSkinType): void {
  if (skinType === 'smooth') {
    // Amphibian / reptile: soft matte plush look without plastic clearcoat glare
    mat.roughness = 0.88;
    mat.sheen = 0.85;
    mat.sheenRoughness = 0.45;
    mat.clearcoat = 0.0;
    mat.specularIntensity = 0.05;
  } else if (skinType === 'feather') {
    // Bird (duck): soft matte feathers
    mat.roughness = 0.90;
    mat.sheen = 0.90;
    mat.sheenRoughness = 0.42;
    mat.clearcoat = 0.0;
    mat.specularIntensity = 0.04;
  }
  // 'fur' keeps createPlushieFurMaterial defaults: roughness 0.94, sheen 0.95, sheenRoughness 0.42
  mat.needsUpdate = true;
}

export function upgradeSkinnedMeshMaterial(
  mesh: THREE.SkinnedMesh,
  baseHex: string,
  customColor: string | null,
  furShellConfig: FurShellConfig,
  resources: UpgradedMeshResources,
  skinType: PlushieSkinType = 'fur',
): void {
  const srcMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  const matName = srcMat?.name ?? '';

  if (matName.includes('MattePlushFur')) {
    const furMat = createPlushieFurMaterial({
      baseHex,
      customColorHex: customColor,
      sourceMaterial: srcMat,
    });
    applySkinTypeOverrides(furMat, skinType);
    mesh.material = furMat;
    resources.ownedMaterials.push(furMat);

    // Only add fur/feather shells — smooth species (frog, dinosaur) get NO fur shells
    if (skinType !== 'smooth') {
      const shellHandle = createInstancedFurShellPass(mesh, furShellConfig, {
        baseHex,
        customColorHex: customColor,
      });
      if (shellHandle && mesh.parent) {
        mesh.parent.add(shellHandle.mesh);
        resources.furShellHandles.push(shellHandle);
      }
    }
    return;
  }

  if (matName.includes('EyeButtonGloss')) {
    const eyeMat = new THREE.MeshPhysicalMaterial({
      color: 0x120a08,
      roughness: 0.08,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    });
    mesh.material = eyeMat;
    resources.ownedMaterials.push(eyeMat);
    return;
  }

  if (srcMat) {
    const clonedMat = srcMat.clone();
    mesh.material = clonedMat;
    resources.ownedMaterials.push(clonedMat);
  }
}
