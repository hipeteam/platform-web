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

function upgradeSinglePlushieMaterial(
  srcMat: THREE.Material | undefined,
  mesh: THREE.Mesh,
  baseHex: string,
  customColor: string | null,
  furShellConfig: FurShellConfig,
  resources: UpgradedMeshResources,
  skinType: PlushieSkinType,
  allowFurShells: boolean,
): THREE.Material {
  const matName = srcMat?.name ?? '';

  if (matName.includes('MattePlushFur') || matName.includes('ChibiPlushMat') || (!matName && mesh.name === 'Body')) {
    const hasVertexColors = Boolean(mesh.geometry?.getAttribute('color'));
    const furMat = createPlushieFurMaterial({
      baseHex,
      customColorHex: customColor,
      sourceMaterial: srcMat,
      vertexColors: hasVertexColors,
    });
    furMat.roughness = skinType === 'smooth' ? 0.86 : 0.9;
    furMat.metalness = 0.0;
    furMat.envMapIntensity = 0.0;
    furMat.emissiveIntensity = 0.0;
    resources.ownedMaterials.push(furMat);

    // Fur shells remain disabled unless explicitly enabled
    if (allowFurShells && furShellConfig.enabled && skinType !== 'smooth' && mesh instanceof THREE.SkinnedMesh) {
      const shellHandle = createInstancedFurShellPass(mesh, furShellConfig, {
        baseHex,
        customColorHex: customColor,
      });
      if (shellHandle && mesh.parent) {
        mesh.parent.add(shellHandle.mesh);
        resources.furShellHandles.push(shellHandle);
      }
    }
    return furMat;
  }

  if (matName.includes('EyeCatchlight')) {
    const catchMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    resources.ownedMaterials.push(catchMat);
    return catchMat;
  }

  if (matName.includes('EyeIrisGloss') || matName.includes('EyePupilGloss') || matName.includes('EyeButtonGloss')) {
    const eyeMat = new THREE.MeshPhysicalMaterial({
      color: matName.includes('EyeIrisGloss') ? 0x1e0e08 : 0x0b0808,
      roughness: 0.06,
      metalness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 0.85,
    });
    resources.ownedMaterials.push(eyeMat);
    return eyeMat;
  }

  if (matName.includes('SnoutGloss') || matName.includes('SnoutAndMouth')) {
    const stdSrc = srcMat instanceof THREE.MeshStandardMaterial ? srcMat : null;
    const snoutMat = new THREE.MeshPhysicalMaterial({
      color: stdSrc?.map ? 0xffffff : stdSrc?.color ?? 0x472416,
      map: stdSrc?.map ?? null,
      roughness: 0.2,
      metalness: 0.02,
      clearcoat: 0.45,
      clearcoatRoughness: 0.18,
      envMapIntensity: 0.55,
    });
    resources.ownedMaterials.push(snoutMat);
    return snoutMat;
  }

  if (srcMat) {
    const clonedMat = srcMat.clone();
    if (clonedMat instanceof THREE.MeshStandardMaterial) {
      clonedMat.roughness = Math.max(0.75, clonedMat.roughness ?? 0.85);
      clonedMat.metalness = 0.0;
      clonedMat.envMapIntensity = 0.0;
      clonedMat.emissiveIntensity = 0.0;
    }
    resources.ownedMaterials.push(clonedMat);
    return clonedMat;
  }

  const fallbackMat = new THREE.MeshStandardMaterial({ color: baseHex, roughness: 0.9, metalness: 0.0 });
  resources.ownedMaterials.push(fallbackMat);
  return fallbackMat;
}

export function upgradePlushieMeshMaterial(
  mesh: THREE.Mesh,
  baseHex: string,
  customColor: string | null,
  furShellConfig: FurShellConfig,
  resources: UpgradedMeshResources,
  skinType: PlushieSkinType = 'fur',
): void {
  if (Array.isArray(mesh.material)) {
    mesh.material = mesh.material.map((m, idx) =>
      upgradeSinglePlushieMaterial(m, mesh, baseHex, customColor, furShellConfig, resources, skinType, idx === 0),
    );
    return;
  }
  mesh.material = upgradeSinglePlushieMaterial(
    mesh.material,
    mesh,
    baseHex,
    customColor,
    furShellConfig,
    resources,
    skinType,
    true,
  );
}

export function upgradeSkinnedMeshMaterial(
  mesh: THREE.SkinnedMesh,
  baseHex: string,
  customColor: string | null,
  furShellConfig: FurShellConfig,
  resources: UpgradedMeshResources,
  skinType: PlushieSkinType = 'fur',
): void {
  upgradePlushieMeshMaterial(mesh, baseHex, customColor, furShellConfig, resources, skinType);
}
