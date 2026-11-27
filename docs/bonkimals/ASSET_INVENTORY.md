# Bonkimals 3D Asset Inventory & Baseline Audit

> **Last Audited:** 2026-11-26  
> **Validator Command:** `node scripts/blender/validate_bonkimals_assets.mjs`  
> **Toolchain:** Blender `5.3.0` (via Blender MCP, RTX 2050 CUDA/OPTIX) + `@gltf-transform/core` + `gltf-validator`

## 1. Active 9-Character Roster Status

| ID | Name | Turnaround Ref | Current GLB (LOD0) | Tris | Size KB | Bones | Anims | Morphs | Y Bounds | Current Visual QA vs Reference | Rollback Source |
|---|---|---|---|---:|---:|---:|---:|---:|---|---|---|
| `bo` | Bơ (Corgi) | `bo-turnaround.png` (5.87 MB) | `models/bo.glb` | 4,440 | 587.3 | 28 | 58 | 7 | `0.000..1.527` | **Blender 5.3.0 PASS** (`bo.blend` + `bo_lod1.glb` 1,162 tris / 501.8 KB, 0 validator errors, Chromium runtime PASS) | `scripts/blender/sources/bo.blend` |
| `miu` | Miu (Calico Cat) | `miu-turnaround.png` (5.38 MB) | `models/miu.glb` | 5,088 | 580.8 | 28 | 58 | 7 | `0.000..1.661` | **Procedural baseline** — needs asymmetric calico patches & S-curved tail | Current `build_rigged_bonkimals_assets.mjs` + `models/miu.glb` |
| `mochi` | Mochi (Bunny) | `mochi-turnaround.png` (5.25 MB) | `models/mochi.glb` | 5,120 | 575.6 | 28 | 58 | 7 | `0.000..1.941` | **Procedural baseline** — needs oval upright ears & pink cheek/belly polish | Current `build_rigged_bonkimals_assets.mjs` + `models/mochi.glb` |
| `bep` | Bếp (Duckling) | `bep-turnaround.png` (5.69 MB) | `models/bep.glb` | 5,136 | 575.3 | 28 | 58 | 7 | `0.000..1.621` | **Procedural baseline** — needs smooth pear body, flipper arms, 3-feather tuft | Current `build_rigged_bonkimals_assets.mjs` + `models/bep.glb` |
| `com` | Cốm (Frog) | `com-turnaround.png` (5.28 MB) | `models/com.glb` | 4,480 | 564.5 | 28 | 58 | 7 | `0.000..1.343` | **Procedural baseline** — needs top eye domes, stitched smile, back spots | Current `build_rigged_bonkimals_assets.mjs` + `models/com.glb` |
| `bong` | Bông / Xù (Red Panda) | `bong-turnaround.png` (7.56 MB) | `models/bong.glb` | 5,088 | 578.7 | 28 | 58 | 7 | `0.000..1.515` | **Procedural baseline** — needs cream eyebrow/cheek mask & striped tail | Current `build_rigged_bonkimals_assets.mjs` + `models/bong.glb` |
| `hatde` | Hạt Dẻ (Capybara) | `hatde-turnaround.png` (6.50 MB) | `models/hatde.glb` | 5,484 | 583.1 | 28 | 58 | 7 | `0.000..1.609` | **Procedural baseline** — needs boxy snout, chill half-lidded eyes, tangerine on crown | Current `build_rigged_bonkimals_assets.mjs` + `models/hatde.glb` |
| `bu` | Bự (Blue Dino) | `bu-turnaround.png` (5.89 MB) | `models/bu.glb` | 5,248 | 579.5 | 28 | 58 | 7 | `0.000..1.536` | **Procedural baseline** — needs quilted belly, dorsal spikes, spotted back | Current `build_rigged_bonkimals_assets.mjs` + `models/bu.glb` |
| `bang` | Băng (Penguin) | `bang-turnaround.png` (5.58 MB) | `models/bang.glb` | 5,004 | 577.7 | 28 | 58 | 7 | `0.000..1.570` | **Procedural baseline** — needs egg body, heart face mask, cyan under-wings | Current `build_rigged_bonkimals_assets.mjs` + `models/bang.glb` |

## 2. Supporting Assets (Validated 0 Errors)
- **LOD1 Characters:** All 9 active characters have `*_lod1.glb` (`1,070–1,392` tris, `493–501 KB`, `28` bones, `58` anims, `7` morphs).
- **Pose Tables:** `49/49` `anim/*.bin` 28-bone 30fps pose tables verified in parity across `platform-web/public/assets/bonkimals/anim/` and `platform-api/games/bonkimals/maps/anim/`.
- **Weapons (14):** `toy_hammer`, `lollipop_bat`, `plastic_shovel`, `frying_pan`, `racket`, `sticky_plunger`, `freeze_gun`, `taser_gun`, `plunger_crossbow`, `water_blaster`, `bomb`, `banana`, `water_balloon`, `giant_candy` (`416–1,272` tris, `10.8–28.0 KB`).
- **Accessories (5):** `crown`, `bowtie`, `headphones`, `sprout`, `sunglasses` (`60–1,680` tris, `5.3–34.6 KB`).
- **Props (2):** `prize-wheel.glb`, `prizes.glb` (`224–464` tris).

## 3. R2 Quota & Publishing Guard
- Projected local asset footprint from `npm run assets:check`: `~50.55 MB` (well below `8.5 GB` guard, but remote R2 bucket check must succeed before any `assets:sync`).
- **No heavy assets published or modified in Task 5.**
