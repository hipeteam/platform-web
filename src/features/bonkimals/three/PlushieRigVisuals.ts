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

export function upgradePlushieMeshMaterial(
  mesh: THREE.Mesh,
  baseHex: string,
  customColor: string | null,
  furShellConfig: FurShellConfig,
  resources: UpgradedMeshResources,
  skinType: PlushieSkinType = 'fur',
): void {
  const srcMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  const matName = srcMat?.name ?? '';

  if (matName.includes('MattePlushFur') || mesh.name === 'Body') {
    const hasVertexColors = Boolean(mesh.geometry?.getAttribute('color'));
    const furMat = createPlushieFurMaterial({
      baseHex,
      customColorHex: customColor,
      sourceMaterial: srcMat,
      vertexColors: hasVertexColors,
    });
    furMat.roughness = skinType === 'smooth' ? 0.88 : 0.92;
    furMat.metalness = 0.0;
    furMat.envMapIntensity = 0.0;
    furMat.emissiveIntensity = 0.0;
    mesh.material = furMat;
    resources.ownedMaterials.push(furMat);

    // Fur shells remain disabled unless explicitly enabled
    if (furShellConfig.enabled && skinType !== 'smooth' && mesh instanceof THREE.SkinnedMesh) {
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

  if (matName.includes('EyeCatchlight')) {
    const catchMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    mesh.material = catchMat;
    resources.ownedMaterials.push(catchMat);
    return;
  }

  if (matName.includes('EyeIrisGloss') || matName.includes('EyePupilGloss') || matName.includes('EyeButtonGloss')) {
    const eyeMat = new THREE.MeshStandardMaterial({
      color: matName.includes('EyeIrisGloss') ? 0x1e0e08 : 0x0b0808,
      roughness: 0.14,
      metalness: 0.02,
      envMapIntensity: 0.0,
    });
    mesh.material = eyeMat;
    resources.ownedMaterials.push(eyeMat);
    return;
  }

  if (matName.includes('SnoutGloss')) {
    const snoutMat = new THREE.MeshStandardMaterial({
      color: 0x160f0d,
      roughness: 0.22,
      metalness: 0.02,
      envMapIntensity: 0.0,
    });
    mesh.material = snoutMat;
    resources.ownedMaterials.push(snoutMat);
    return;
  }

  if (srcMat) {
    const clonedMat = srcMat.clone();
    if (clonedMat instanceof THREE.MeshStandardMaterial) {
      clonedMat.roughness = Math.max(0.75, clonedMat.roughness ?? 0.85);
      clonedMat.metalness = 0.0;
      clonedMat.envMapIntensity = 0.0;
      clonedMat.emissiveIntensity = 0.0;
    }
    mesh.material = clonedMat;
    resources.ownedMaterials.push(clonedMat);
  }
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
