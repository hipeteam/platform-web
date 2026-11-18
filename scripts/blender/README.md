# Bonkimals Blender & Headless 3D Pipeline (`scripts/blender/`)

This folder implements the Wave-5 Bonkimals 3D Asset & Active Ragdoll Pose-Table pipeline shared between `platform-api/games/bonkimals/bm-sim` (Rust) and `platform-web/src/features/bonkimals` (Three.js).

## Scripts
- **`build_rigged_bonkimals_assets.mjs`**: Deterministic headless Node + `@gltf-transform/core` + `sharp` + `meshoptimizer` asset builder producing all runnable deliverables directly on disk without requiring GUI Blender:
  - 8 LOD0 (`3,500–5,500` tris) + 8 LOD1 (`<= 1,500` tris) rigged `SkinnedMesh` `.glb` files (`28` bones, `7` morph targets, `52` 30fps clips, embedded 512×512 PNG albedo/stitch-normal/roughness textures, `<= 600 KB`).
  - 14 weapons/props (`public/assets/bonkimals/weapons/*.glb`) & 5 socket accessories (`public/assets/bonkimals/accessories/*.glb`).
  - 43 shared 30fps Tier-1 binary pose tables (`anim/*.bin` + `manifest.json`) mirrored to `platform-api/games/bonkimals/maps/anim/`.
- **`validate_bonkimals_assets.mjs`**: Khronos `gltf-validator` (`0` errors) + topology, UV, bone order, morph target displacement, file-size, and `.bin` parity gate.
- **`bake_bonkimals_glb.py`**: Headless Blender (`bpy`) pipeline & validation script matching the exact same 28-bone, 7-shape-key, 43-clip, and `anim/*.bin` export contract for artist `.blend` handoff or `blender-mcp` sessions.
- **`rig_and_bake_plushie.py`** & **`bake_all_plushies.ps1`**: Legacy/Blender-side rigging helper & batch runner.

## Quick Commands (`platform-web`)
```powershell
node scripts/blender/build_rigged_bonkimals_assets.mjs
node scripts/blender/validate_bonkimals_assets.mjs
```
