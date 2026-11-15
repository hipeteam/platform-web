---
name: 3d-asset-qa
description: "Validate 3D assets (GLB/glTF) for the Anima Arena runtime: topology, animations, materials, scale, loading performance."
---

# 3D Asset QA Skill (Frontend)

## Purpose
Validate 3D assets (GLB/glTF) used by the Anima Arena game runtime: mesh topology, animation clips, material setup, scale, and runtime rendering behavior.

## When to use
- Before accepting a generated or imported 3D model as production-ready
- When verifying visual consistency between 2D concepts and 3D models
- When checking asset loading performance and memory usage
- When validating glTF/GLB file integrity

## Prerequisites
- Node.js with npm
- `@types/three` and `three` already installed (frontend package.json)
- glTF-Validator and glTF Transform (install via npm if needed)

## Commands
- `npm install gltf-validator gltf-transform` — install 3D asset tools
- `npx gltf-validator <file.glb>` — validate GLB/glTF structure
- `npx gltf-transform inspect <file.glb>` — inspect mesh, animation, material stats

## Asset locations
- `public/assets/models/beasts/` — 46 .glb + ~35 .gltf beast models
- `public/assets/models/props/` — 5 .glb environment props (tree, rock, pillar, totem, plant)
- `public/assets/beast-thumbnails/` — 2D thumbnail PNGs

## Validation checklist
- [ ] File parses without glTF-Validator errors
- [ ] Mesh topology is clean (no degenerate faces, reasonable polygon count)
- [ ] UV mapping is present and non-overlapping
- [ ] Normals are correct (no flipped faces)
- [ ] Materials use PBR workflow (MetallicRoughness or SpecularGlossiness)
- [ ] Animation clips exist and match expected states (idle, walk, attack, hurt, death)
- [ ] Scale and origin are reasonable for game runtime
- [ ] Texture resolution is appropriate (not excessively large)
- [ ] File size is acceptable for web delivery
- [ ] Model renders correctly in Three.js runtime (`threeModelCache.ts`)

## Runtime verification (threeModelCache.ts)
- `createBeast3DInstance()` loads GLB via GLTFLoader, applies elemental tint, sets up AnimationMixer
- `loadCachedGLTF()` caches GLTF promises by URL
- `registerBeast3DViewport()` manages shared offscreen WebGL renderer with IntersectionObserver
- Verify beast models load and animate without WebGL errors in browser console

## Evidence
- glTF-Validator output per asset
- Screenshot of model rendered in Anima Arena runtime
- Console errors/Warnings during model load
- Animation state transitions verified