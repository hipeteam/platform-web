import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { calmEmberWalkClip } from './threeModelCache';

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

describe('ember walk joints', () => {
  it('removes the toe snap without touching a calm thigh', () => {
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
    const clip = new THREE.AnimationClip('Walk', 1, [
      new THREE.QuaternionKeyframeTrack('R_frontleg2.quaternion', times, toe),
      new THREE.QuaternionKeyframeTrack('backleg.quaternion', times.slice(), thigh),
    ]);

    calmEmberWalkClip(clip);

    expect(maxStep(clip.tracks[0])).toBeLessThan(0.7);
    expect(Array.from(clip.tracks[1].values)).toEqual(Array.from(beforeThigh));
  });
});
