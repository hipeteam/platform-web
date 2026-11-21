import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import fs from 'fs';
import path from 'path';
import { PlushieMaterial, createPlushieMaterial, type PlushieMaterialParams } from '../PlushieMaterial';

const CHUNKS_DIR = path.join(
  __dirname,
  '../chunks',
);

function readChunk(name: string): string {
  return fs.readFileSync(path.join(CHUNKS_DIR, name), 'utf8');
}

describe('Plushie shader chunks', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('fuzz.glsl should declare fuzz uniforms and functions', () => {
    const src = readChunk('fuzz.glsl');
    expect(src).toContain('uniform float fuzzDensity');
    expect(src).toContain('uniform float fuzzSpeed');
    expect(src).toContain('uniform float fuzzScale');
    expect(src).toContain('uniform bool reducedMotion');
    expect(src).toContain('vec3 fuzzNormal(');
    expect(src).toContain('float fuzzAlpha(');
  });

  it('rim.glsl should declare rim uniforms and rimLighting function', () => {
    const src = readChunk('rim.glsl');
    expect(src).toContain('uniform float rimPower');
    expect(src).toContain('uniform float rimIntensity');
    expect(src).toContain('uniform vec3 rimColor');
    expect(src).toContain('vec3 rimLighting(');
  });

  it('stitching.glsl should declare stitch uniforms and functions', () => {
    const src = readChunk('stitching.glsl');
    expect(src).toContain('uniform float stitchScale');
    expect(src).toContain('uniform float stitchDepth');
    expect(src).toContain('float stitchPattern(');
    expect(src).toContain('vec3 stitchNormal(');
    expect(src).toContain('vec3 stitchColor(');
  });

  it('subsurface.glsl should declare subsurface uniforms and subsurfaceScattering function', () => {
    const src = readChunk('subsurface.glsl');
    expect(src).toContain('uniform float subsurfaceStrength');
    expect(src).toContain('uniform float subsurfaceScale');
    expect(src).toContain('vec3 subsurfaceScattering(');
  });

  it('all chunks should respect reducedMotion', () => {
    for (const name of ['fuzz.glsl', 'rim.glsl', 'stitching.glsl', 'subsurface.glsl']) {
      const src = readChunk(name);
      expect(src).toContain('uniform bool reducedMotion');
      expect(src).toContain('reducedMotion');
    }
  });
});

describe('PlushieMaterial', () => {
  it('should create a PlushieMaterial instance', () => {
    const mat = new PlushieMaterial();
    expect(mat).toBeInstanceOf(PlushieMaterial);
    expect(mat).toBeInstanceOf(THREE.MeshStandardMaterial);
    expect(mat.type).toBe('PlushieMaterial');
    expect(mat.uniforms.fuzzDensity.value).toBe(0.5);
    expect(mat.uniforms.subsurfaceStrength.value).toBe(0.15);
    expect(mat.uniforms.rimPower.value).toBe(2.0);
    expect(mat.uniforms.reducedMotion.value).toBe(false);
  });

  it('should accept custom params', () => {
    const mat = new PlushieMaterial({
      baseColor: '#FF6B6B',
      fuzzDensity: 0.8,
      subsurfaceStrength: 0.3,
      reducedMotion: true,
    } as PlushieMaterialParams);
    expect(mat.color.getHexString()).toBe('ff6b6b');
    expect(mat.uniforms.fuzzDensity.value).toBe(0.8);
    expect(mat.uniforms.subsurfaceStrength.value).toBe(0.3);
    expect(mat.uniforms.reducedMotion.value).toBe(true);
  });

  it('should set reducedMotion via setter', () => {
    const mat = new PlushieMaterial();
    mat.setReducedMotion(true);
    expect(mat.uniforms.reducedMotion.value).toBe(true);
    mat.setReducedMotion(false);
    expect(mat.uniforms.reducedMotion.value).toBe(false);
  });

  it('should set time via setter', () => {
    const mat = new PlushieMaterial();
    mat.setTime(1.5);
    expect(mat.uniforms.time.value).toBe(1.5);
  });

  it('createPlushieMaterial factory should work', () => {
    const mat = createPlushieMaterial({ baseColor: '#4DABF7' });
    expect(mat).toBeInstanceOf(PlushieMaterial);
    expect(mat.color.getHexString()).toBe('4dabf7');
  });

  it('copy should preserve uniforms', () => {
    const a = new PlushieMaterial({ fuzzDensity: 0.9, reducedMotion: true });
    const b = new PlushieMaterial();
    b.copy(a);
    expect(b.uniforms.fuzzDensity.value).toBe(0.9);
    expect(b.uniforms.reducedMotion.value).toBe(true);
  });
});

describe('PlushieMaterial creation', () => {
  it('should create a MeshStandardMaterial with plushie properties', () => {
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#D4A574'),
      roughness: 0.92,
      metalness: 0.0,
      envMapIntensity: 0.0,
    });
    expect(mat).toBeInstanceOf(THREE.MeshStandardMaterial);
    expect(mat.color.getHexString()).toBe('d4a574');
    expect(mat.roughness).toBe(0.92);
    expect(mat.metalness).toBe(0);
    expect(mat.envMapIntensity).toBe(0);
  });

  it('should support custom color override', () => {
    const base = new THREE.Color('#D4A574');
    const custom = new THREE.Color('#FF6B6B');
    const mat = new THREE.MeshStandardMaterial({ color: custom });
    expect(mat.color.getHexString()).toBe('ff6b6b');
    expect(mat.color.getHexString()).not.toBe(base.getHexString());
  });
});
