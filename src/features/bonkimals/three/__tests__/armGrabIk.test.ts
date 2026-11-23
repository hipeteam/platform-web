import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { solveTwoBoneArmIk, solveTwoBoneLegIk } from '../rigPoseMath';

describe('Phase 8 — Analytical Two-Bone Arm Grab IK', () => {
  it('reaches a target inside the arm workspace within 2cm accuracy', () => {
    const shoulder = new THREE.Vector3(-0.22, 1.1, 0.0);
    const upperLen = 0.30;
    const lowerLen = 0.28;
    const target = new THREE.Vector3(-0.15, 1.05, 0.44);
    const pole = new THREE.Vector3(-0.35, 0.85, 0.15);

    const res = solveTwoBoneArmIk(shoulder, upperLen, lowerLen, target, pole);

    expect(Number.isFinite(res.upperQuat.x)).toBe(true);
    expect(Number.isFinite(res.upperQuat.w)).toBe(true);
    expect(Number.isFinite(res.forearmQuat.x)).toBe(true);
    expect(Number.isFinite(res.forearmQuat.w)).toBe(true);
    expect(res.upperQuat.length()).toBeCloseTo(1.0, 4);
    expect(res.forearmQuat.length()).toBeCloseTo(1.0, 4);

    // Reconstruct elbow and wrist positions from solved world quaternions
    const elbow = shoulder.clone().add(new THREE.Vector3(0, -upperLen, 0).applyQuaternion(res.upperQuat));
    const wrist = elbow.clone().add(new THREE.Vector3(0, -lowerLen, 0).applyQuaternion(res.forearmQuat));
    expect(wrist.distanceTo(target)).toBeLessThan(0.02);
    expect(res.elbowPos.distanceTo(elbow)).toBeLessThan(0.01);
  });

  it('clamps smoothly to full extension for out-of-reach targets without NaN', () => {
    const shoulder = new THREE.Vector3(0.22, 1.1, 0.0);
    const upperLen = 0.30;
    const lowerLen = 0.28;
    const farTarget = new THREE.Vector3(0.22, 1.1, 2.5);
    const pole = new THREE.Vector3(0.4, 0.8, 0.2);

    const res = solveTwoBoneArmIk(shoulder, upperLen, lowerLen, farTarget, pole);
    expect(res.upperQuat.length()).toBeCloseTo(1.0, 4);
    expect(res.forearmQuat.length()).toBeCloseTo(1.0, 4);

    const elbow = shoulder.clone().add(new THREE.Vector3(0, -upperLen, 0).applyQuaternion(res.upperQuat));
    const wrist = elbow.clone().add(new THREE.Vector3(0, -lowerLen, 0).applyQuaternion(res.forearmQuat));
    expect(wrist.distanceTo(shoulder)).toBeCloseTo(upperLen + lowerLen, 2);
  });

  it('handles degenerate zero-distance target at shoulder safely without NaN', () => {
    const shoulder = new THREE.Vector3(0, 1.0, 0);
    const res = solveTwoBoneArmIk(shoulder, 0.3, 0.28, shoulder.clone(), new THREE.Vector3(0, 0.5, 0));
    expect(Number.isFinite(res.upperQuat.x)).toBe(true);
    expect(Number.isFinite(res.forearmQuat.w)).toBe(true);
    expect(res.upperQuat.length()).toBeCloseTo(1.0, 4);
  });

  it('solveTwoBoneLegIk plants the ankle onto the floor plane with forward knee bend', () => {
    const hip = new THREE.Vector3(-0.10, 0.62, 0.0);
    const thighLen = 0.28;
    const shinLen = 0.30;
    const ankleTarget = new THREE.Vector3(-0.10, 0.12, 0.06);
    const forwardDir = new THREE.Vector3(0, 0, 1);

    const res = solveTwoBoneLegIk(hip, thighLen, shinLen, ankleTarget, forwardDir);
    expect(res.thighQuat.length()).toBeCloseTo(1.0, 4);
    expect(res.shinQuat.length()).toBeCloseTo(1.0, 4);
    expect(res.anklePos.distanceTo(ankleTarget)).toBeLessThan(0.02);
    // Knee must bend forward (+Z) ahead of the hip-ankle line
    expect(res.kneePos.z).toBeGreaterThan(hip.z + 0.02);
  });
});
