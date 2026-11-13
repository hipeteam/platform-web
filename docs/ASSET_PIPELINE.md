# Asset Pipeline — DevNexus Frontend

Status: PARTIAL

## Local-first tool policy
ComfyUI (local image gen), Blender + Blender MCP (local 3D), TripoSR (image-to-3D, ~6GB VRAM), Hunyuan3D 2.1 (10-29GB VRAM, may not run locally).
No paid APIs, no cloud GPUs, no Comfy Cloud without explicit approval.

## Existing 3D Assets
- `public/assets/models/beasts/` — 46 .glb + ~35 .gltf (beasts)
- `public/assets/models/props/` — 5 .glb (tree, rock, pillar, totem, plant)
- Runtime loader: `src/features/anima-arena/services/threeModelCache.ts` (GLTFLoader, AnimationMixer, shared offscreen WebGL renderer)

## Existing 2D Assets
- `public/assets/beast-thumbnails/` — PNG thumbnails
- `src/features/faction-survival-art-prototype/assets/` — PNG game art (traps, effects, environment, icons, characters)

## Tools to Install
- gltf-validator, gltf-transform (3D validation/optimization)
- ComfyUI + comfy-mcp (local AI image generation)
- Blender + Blender MCP (local 3D modeling)

## Documentation Outputs
- CHARACTER_VISUAL_BIBLE.md — character identity and art direction
- ASSET_INVENTORY.md — per-asset metadata (ID, path, type, character, source, dimensions, format, license, quality, runtime usage)
- ASSET_PIPELINE.md — this file

## Production Pipeline (2D)
Concepts → Turnarounds → Approved design → Portraits → Icons → UI illustrations → Emotions → Animation frames → Sprite sheets → Transparent backgrounds → Atlas alignment → Export

## Production Pipeline (3D)
References → Turnaround → Initial model → Silhouette/proportions → Refine in Blender → Materials/textures → Retopology → UVs → Rig → Animation test → Collision → Optimize → Validate GLB → Import → Runtime screenshots → Verify