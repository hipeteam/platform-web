---
name: asset-pipeline
description: "Manage the 2D/3D asset pipeline: character visual bible, asset inventory, generation workflows, and runtime verification."
---

# Asset Pipeline Skill (Frontend)

## Purpose
Manage the 2D/3D asset creation pipeline: character visual bible, asset inventory, generation workflows, and runtime verification. Local-first, free tools preferred.

## When to use
- Creating or updating CHARACTER_VISUAL_BIBLE.md
- Generating 2D character concepts, turnarounds, icons, UI illustrations
- Generating 3D character models via Blender MCP or image-to-3D
- Validating assets before import into the game runtime
- Maintaining ASSET_INVENTORY.md with license and source metadata

## When NOT to use
- Do not use paid image-generation APIs or cloud GPUs without explicit user approval
- Do not use Comfy Cloud or other paid services
- Do not replace production character assets until new assets pass visual + runtime validation
- Do not discard original assets; preserve rollback capability

## Recommended local tools (free-first)
- ComfyUI — local AI image generation (comfy-mcp for agent access)
- Blender + Blender MCP — local 3D modeling and scene editing
- TripoSR — image-to-3D reconstruction (requires ~6GB VRAM)
- Hunyuan3D 2.1 — higher-quality 3D (requires 10-29GB VRAM, may not run locally)

## Asset inventory
Maintain `ASSET_INVENTORY.md` with:
- Asset ID, File path, Type, Character mapping, Source, Dimensions, Format, License, Quality status, Runtime usage

## Character visual bible
Maintain `CHARACTER_VISUAL_BIBLE.md` with:
- Character identity, Species, Silhouette, Body proportions, Head/eye proportions, Facial structure, Color palette, Materials, Clothing, Accessories, Distinctive features, Artistic direction, Lighting, Camera/perspective, Scale relationships, Animation requirements
- Reference images: front, side, back, three-quarter views; neutral and emotional expressions

## Production pipeline (2D)
1. Character concepts → 2. Turnarounds → 3. Approved design → 4. Portraits → 5. Icons → 6. UI illustrations → 7. Emotions → 8. Animation frames → 9. Sprite sheets → 10. Transparent backgrounds → 11. Sprite atlas alignment → 12. Production export

## Production pipeline (3D)
1. Inspect references → 2. Turnaround → 3. Initial model → 4. Silhouette/proportions → 5. Refine in Blender → 6. Materials/textures → 7. Retopology → 8. UVs → 9. Rig → 10. Test animation → 11. Collision → 12. Optimize → 13. Validate GLB → 14. Import into game → 15. Runtime screenshots → 16. Verify consistency + performance

## Documentation output
- `CHARACTER_VISUAL_BIBLE.md` — character identity and art direction
- `ASSET_PIPELINE.md` — tool installation, MCP config, workflows, hardware limits
- `ASSET_INVENTORY.md` — per-asset metadata
- `FULL_SYSTEM_AUDIT.md` — consolidated audit findings
- `UI_UX_AUDIT.md` — screen-by-screen UX results
- `SECURITY_AUDIT.md` — security findings
- `PERFORMANCE_AUDIT.md` — performance metrics
- `FULL_SYSTEM_VERIFICATION.md` — final verification status