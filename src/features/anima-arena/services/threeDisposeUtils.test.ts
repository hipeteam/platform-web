import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import {
  disposeMaterial,
  disposeObject3D,
  disposeScene,
  disposeRenderer,
  isWebGLAvailable,
  resetWebGLAvailabilityCache,
  setupWebGLContextLossHandlers,
} from './threeDisposeUtils';

describe('Three.js GPU Memory & Context Loss Utils', () => {
  it('disposes a material and all its attached texture maps', () => {
    const mat = new THREE.MeshStandardMaterial();
    const fakeTexture = { dispose: vi.fn() } as unknown as THREE.Texture;
    mat.map = fakeTexture;
    mat.normalMap = fakeTexture;
    mat.roughnessMap = fakeTexture;

    const spyMatDispose = vi.spyOn(mat, 'dispose');
    disposeMaterial(mat);

    expect(spyMatDispose).toHaveBeenCalled();
    expect(fakeTexture.dispose).toHaveBeenCalled();
  });

  it('recursively disposes all geometries and materials in an Object3D hierarchy', () => {
    const root = new THREE.Group();
    const geo1 = new THREE.BoxGeometry(1, 1, 1);
    const mat1 = new THREE.MeshBasicMaterial();
    const mesh1 = new THREE.Mesh(geo1, mat1);

    const geo2 = new THREE.SphereGeometry(1);
    const mat2 = new THREE.MeshBasicMaterial();
    const mesh2 = new THREE.Mesh(geo2, mat2);

    const spyGeo1 = vi.spyOn(geo1, 'dispose');
    const spyMat1 = vi.spyOn(mat1, 'dispose');
    const spyGeo2 = vi.spyOn(geo2, 'dispose');
    const spyMat2 = vi.spyOn(mat2, 'dispose');

    root.add(mesh1);
    mesh1.add(mesh2);

    disposeObject3D(root);

    expect(spyGeo1).toHaveBeenCalled();
    expect(spyMat1).toHaveBeenCalled();
    expect(spyGeo2).toHaveBeenCalled();
    expect(spyMat2).toHaveBeenCalled();
    expect(root.children.length).toBe(0);
  });

  it('disposes scene background texture and clears scene graph', () => {
    const scene = new THREE.Scene();
    const bgTexture = { dispose: vi.fn() } as unknown as THREE.Texture;
    scene.background = bgTexture;

    const geo = new THREE.CylinderGeometry(1, 1, 1);
    const mat = new THREE.MeshStandardMaterial();
    const mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);

    const spyClear = vi.spyOn(scene, 'clear');
    disposeScene(scene);

    expect(bgTexture.dispose).toHaveBeenCalled();
    expect(spyClear).toHaveBeenCalled();
    expect(scene.children.length).toBe(0);
  });

  it('safely disposes renderer and forces context loss', () => {
    const fakeRenderer = {
      dispose: vi.fn(),
      forceContextLoss: vi.fn(),
    } as unknown as THREE.WebGLRenderer;

    disposeRenderer(fakeRenderer, true);

    expect(fakeRenderer.dispose).toHaveBeenCalled();
    expect(fakeRenderer.forceContextLoss).toHaveBeenCalled();
  });

  it('tests WebGL availability without crashing', () => {
    resetWebGLAvailabilityCache();
    const result = isWebGLAvailable();
    expect(typeof result).toBe('boolean');
    expect(isWebGLAvailable()).toBe(result);
  });

  it('attaches webglcontextlost listener and calls preventDefault()', () => {
    class MockCanvas extends EventTarget {}
    const mockCanvas = new MockCanvas() as unknown as HTMLCanvasElement;
    let lostTriggered = false;
    let restoredTriggered = false;

    const unbind = setupWebGLContextLossHandlers(
      mockCanvas,
      () => {
        lostTriggered = true;
      },
      () => {
        restoredTriggered = true;
      }
    );

    const lostEvent = new Event('webglcontextlost', { cancelable: true });
    mockCanvas.dispatchEvent(lostEvent);

    expect(lostTriggered).toBe(true);
    expect(lostEvent.defaultPrevented).toBe(true);

    const restoredEvent = new Event('webglcontextrestored');
    mockCanvas.dispatchEvent(restoredEvent);
    expect(restoredTriggered).toBe(true);

    unbind();
  });
});
