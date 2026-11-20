import * as THREE from 'three';

export const TEAM_OUTLINE_COLORS: Record<number, number> = {
  0: 0xff4d6d, // Team Red
  1: 0x3b82f6, // Team Blue
  2: 0x22c55e, // Team Green
  3: 0xfacc15, // Team Yellow
};

export interface TeamOutlineOptions {
  thickness?: number;
  opacity?: number;
}

const OUTLINE_VERTEX_SHADER = /* glsl */ `
  uniform float uThickness;
  void main() {
    vec3 displaced = position + normal * uThickness;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
  }
`;

const OUTLINE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  void main() {
    gl_FragColor = vec4(uColor, uOpacity);
  }
`;

export function getTeamOutlineHex(teamId: number): number {
  return TEAM_OUTLINE_COLORS[teamId] ?? 0xffffff;
}

export function createTeamOutlineMaterial(
  teamId: number,
  options: TeamOutlineOptions = {},
): THREE.ShaderMaterial {
  const thickness = options.thickness ?? 0.032;
  const opacity = options.opacity ?? 0.92;
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(getTeamOutlineHex(teamId)) },
      uThickness: { value: thickness },
      uOpacity: { value: opacity },
    },
    vertexShader: OUTLINE_VERTEX_SHADER,
    fragmentShader: OUTLINE_FRAGMENT_SHADER,
    side: THREE.BackSide,
    transparent: opacity < 1.0,
    depthWrite: false,
  });
}

export function clearTeamOutlineFromGroup(group: THREE.Object3D): void {
  const toRemove: THREE.Object3D[] = [];
  group.traverse((obj) => {
    if (obj.userData?.__teamOutline) {
      toRemove.push(obj);
    }
  });
  for (const obj of toRemove) {
    obj.parent?.remove(obj);
    if (obj instanceof THREE.Mesh && obj.material instanceof THREE.Material) {
      obj.material.dispose();
    }
  }
  delete group.userData.__teamOutlineId;
}

export function applyTeamOutlineToGroup(
  group: THREE.Object3D,
  teamId: number | null | undefined,
  options: TeamOutlineOptions = {},
): number {
  if (teamId === null || teamId === undefined) {
    if (group.userData.__teamOutlineId !== undefined) {
      clearTeamOutlineFromGroup(group);
    }
    return 0;
  }

  if (group.userData.__teamOutlineId === teamId) {
    let count = 0;
    group.traverse((obj) => {
      if (obj.userData?.__teamOutline) count += 1;
    });
    return count;
  }

  clearTeamOutlineFromGroup(group);

  const mat = createTeamOutlineMaterial(teamId, options);
  const targets: THREE.Mesh[] = [];
  group.traverse((obj) => {
    if (
      obj instanceof THREE.Mesh &&
      !obj.userData?.__teamOutline &&
      obj.geometry
    ) {
      targets.push(obj);
    }
  });

  for (const mesh of targets) {
    const outline = new THREE.Mesh(mesh.geometry, mat);
    outline.name = `${mesh.name || 'mesh'}_team_outline`;
    outline.userData.__teamOutline = true;
    outline.renderOrder = -1;
    outline.frustumCulled = mesh.frustumCulled;
    mesh.add(outline);
  }

  group.userData.__teamOutlineId = teamId;
  return targets.length;
}
