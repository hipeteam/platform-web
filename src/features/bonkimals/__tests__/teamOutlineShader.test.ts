import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  applyTeamOutlineToGroup,
  clearTeamOutlineFromGroup,
  createTeamOutlineMaterial,
  getTeamOutlineHex,
  TEAM_OUTLINE_COLORS,
} from '../three/TeamOutlineShader';

describe('TeamOutlineShader (Phase 4.7)', () => {
  it('creates BackSide ShaderMaterial with team color uniforms', () => {
    const matRed = createTeamOutlineMaterial(0);
    const matBlue = createTeamOutlineMaterial(1, { thickness: 0.05, opacity: 0.85 });

    expect(matRed.side).toBe(THREE.BackSide);
    expect(matRed.uniforms.uColor.value.getHex()).toBe(TEAM_OUTLINE_COLORS[0]);
    expect(matBlue.uniforms.uColor.value.getHex()).toBe(TEAM_OUTLINE_COLORS[1]);
    expect(matBlue.uniforms.uThickness.value).toBeCloseTo(0.05);
    expect(matBlue.uniforms.uOpacity.value).toBeCloseTo(0.85);
    expect(getTeamOutlineHex(99)).toBe(0xffffff);
  });

  it('attaches, updates, and clears outline meshes on a plushie group', () => {
    const group = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
    body.name = 'body';
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.5), new THREE.MeshStandardMaterial());
    head.name = 'head';
    group.add(body, head);

    // Apply Team 0 (Red)
    const count = applyTeamOutlineToGroup(group, 0);
    expect(count).toBe(2);
    expect(group.userData.__teamOutlineId).toBe(0);
    expect(body.children.some((c) => c.userData.__teamOutline)).toBe(true);

    // Idempotent re-apply for same team does not duplicate outlines
    const countAgain = applyTeamOutlineToGroup(group, 0);
    expect(countAgain).toBe(2);

    // Switch to Team 1 (Blue)
    const countBlue = applyTeamOutlineToGroup(group, 1);
    expect(countBlue).toBe(2);
    expect(group.userData.__teamOutlineId).toBe(1);

    // Clear when teamId is null
    const countCleared = applyTeamOutlineToGroup(group, null);
    expect(countCleared).toBe(0);
    expect(body.children.length).toBe(0);
    clearTeamOutlineFromGroup(group);
  });
});
