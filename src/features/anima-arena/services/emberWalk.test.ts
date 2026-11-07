import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { calmQuadrupedWalkClip, poseForState, repairQilinWalkClip } from './threeModelCache';

function maxStep(track: THREE.KeyframeTrack): number {
  const values = track.values;
  const count = track.times.length;
  let max = 0;
  for (let i = 0; i < count; i += 1) {
    const next = (i + 1) % count;
    const a = new THREE.Quaternion(values[i * 4], values[i * 4 + 1], values[i * 4 + 2], values[i * 4 + 3]);
    const b = new THREE.Quaternion(values[next * 4], values[next * 4 + 1], values[next * 4 + 2], values[next * 4 + 3]);
    max = Math.max(max, a.angleTo(b));
  }
  return max;
}

describe('quadruped walk joints', () => {
  it.each(['Walk', 'Qilin_Walk'])('removes the hoof snap in %s without touching a calm thigh', (name) => {
    const times = new Float32Array(16);
    const toe = new Float32Array(16 * 4);
    const thigh = new Float32Array(16 * 4);
    for (let i = 0; i < 16; i += 1) {
      times[i] = i / 15;
      const toeAngle = i === 8 ? Math.PI * 0.9 : 0.08;
      const toeQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), toeAngle);
      toe.set([toeQuat.x, toeQuat.y, toeQuat.z, toeQuat.w], i * 4);
      const thighQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.sin((i / 16) * Math.PI * 2) * 0.25);
      thigh.set([thighQuat.x, thighQuat.y, thighQuat.z, thighQuat.w], i * 4);
    }
    const beforeThigh = thigh.slice();
    const clip = new THREE.AnimationClip(name, 1, [
      new THREE.QuaternionKeyframeTrack('R_frontleg2.quaternion', times, toe),
      new THREE.QuaternionKeyframeTrack('backleg.quaternion', times.slice(), thigh),
    ]);

    calmQuadrupedWalkClip(clip);

    expect(maxStep(clip.tracks[0])).toBeLessThan(0.7);
    expect(Array.from(clip.tracks[1].values)).toEqual(Array.from(beforeThigh));
  });

  it('keeps the GLB bind pose for idle when only a walk clip exists', () => {
    const walk = new THREE.AnimationClip('Walk', 1, []);

    expect(poseForState([walk], 'idle', false)).toBeNull();
    expect(poseForState([walk], 'idle')).toEqual({ clip: walk, timeScale: 0.55 });
    expect(poseForState([walk], 'walk')).toEqual({ clip: walk, timeScale: 1 });
  });

  it('smooths Qilin front ankle keys while preserving the authored stride', () => {
    const times = Float32Array.from({ length: 16 }, (_, i) => i / 15);
    const makeTrack = (bone: string, amplitude: number) => {
      const values = new Float32Array(times.length * 4);
      for (let i = 0; i < times.length; i += 1) {
        const angle = (i === 7 ? 1 : Math.sin((i / times.length) * Math.PI * 2)) * amplitude;
        const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), angle);
        values.set([q.x, q.y, q.z, q.w], i * 4);
      }
      return new THREE.QuaternionKeyframeTrack(`${bone}.quaternion`, times.slice(), values);
    };
    const frontAnkle = makeTrack('R_frontleg1', 0.8);
    const hip = makeTrack('Hips', 0.3);
    const hipBefore = hip.values.slice();
    const clip = new THREE.AnimationClip('Walk', 1, [frontAnkle, hip]);
    const originalAnkleMotion = maxStep(frontAnkle);

    repairQilinWalkClip(clip);

    expect(maxStep(frontAnkle)).toBeLessThan(originalAnkleMotion);
    expect(maxStep(frontAnkle)).toBeGreaterThan(0.01);
    expect(Array.from(hip.values)).toEqual(Array.from(hipBefore));
  });
});
