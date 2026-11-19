# Bonkimals Wave-5 3D Asset Inventory

> **Pipeline Generator:** [`scripts/blender/build_rigged_bonkimals_assets.mjs`](../scripts/blender/build_rigged_bonkimals_assets.mjs) + [`scripts/blender/bake_bonkimals_glb.py`](../scripts/blender/bake_bonkimals_glb.py)
> **Validation Gate:** [`scripts/blender/validate_bonkimals_assets.mjs`](../scripts/blender/validate_bonkimals_assets.mjs) (`gltf-validator` + `@gltf-transform/cli` + Three.js `GLTFLoader` parse)
> **License:** Proprietary / Project-Original (`platform-web` / `platform-api`, generated procedurally & via project-local turnaround references)
> **Last Verified:** `2026-11-19`

---

## 1. Rigged Character Models (`public/assets/bonkimals/models/`)

Every character GLB uses `+Y` up, `+Z` forward, feet grounded at `y = 0.000`, `28` skeleton joints (`12` Tier-1 gameplay bones `0..=11` + `16` Tier-2 `fx_*`/`socket_*` nodes `12..=27`), `7` morph targets (`blink`, `eyes_x`, `eyes_happy`, `mouth_open`, `mouth_ouch`, `squash`, `stretch`), `52` embedded 30fps animations (`43` canonical + `9` legacy compatibility aliases), non-overlapping `TEXCOORD_0` UVs, embedded PBR albedo + plush-stitch normal + roughness maps, and `EXT_meshopt_compression` + `KHR_mesh_quantization` + `KHR_materials_sheen` + `KHR_materials_clearcoat`.

| Asset ID | File Path | Type | Species Mapping | Tris | Size | Bones / Clips / Morphs | Validator Status | Runtime Usage |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| `bo_lod0` | [bo.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/models/bo.glb) | Rigged SkinnedMesh (LOD0) | `bo` — Bơ (Corgi) | `5,116` | `488.5 KB` | `28 / 52 / 7` | `0 err / 0 warn` | `PlushieRigV2` & Lobby 360 Preview |
| `bo_lod1` | [bo_lod1.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/models/bo_lod1.glb) | Rigged SkinnedMesh (LOD1) | `bo` — Bơ (Corgi) | `1,188` | `404.1 KB` | `28 / 52 / 7` | `0 err / 0 warn` | Distance / mobile LOD1 fallback |
| `miu_lod0` | [miu.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/models/miu.glb) | Rigged SkinnedMesh (LOD0) | `miu` — Miu (Mèo Tam Thể) | `4,976` | `484.4 KB` | `28 / 52 / 7` | `0 err / 0 warn` | `PlushieRigV2` & Lobby 360 Preview |
| `miu_lod1` | [miu_lod1.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/models/miu_lod1.glb) | Rigged SkinnedMesh (LOD1) | `miu` — Miu (Mèo Tam Thể) | `1,148` | `403.5 KB` | `28 / 52 / 7` | `0 err / 0 warn` | Distance / mobile LOD1 fallback |
| `mochi_lod0` | [mochi.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/models/mochi.glb) | Rigged SkinnedMesh (LOD0) | `mochi` — Mochi (Thỏ Trắng) | `5,008` | `479.6 KB` | `28 / 52 / 7` | `0 err / 0 warn` | `PlushieRigV2` & Lobby 360 Preview |
| `mochi_lod1` | [mochi_lod1.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/models/mochi_lod1.glb) | Rigged SkinnedMesh (LOD1) | `mochi` — Mochi (Thỏ Trắng) | `1,180` | `402.1 KB` | `28 / 52 / 7` | `0 err / 0 warn` | Distance / mobile LOD1 fallback |
| `bep_lod0` | [bep.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/models/bep.glb) | Rigged SkinnedMesh (LOD0) | `bep` — Bếp (Vịt Vàng) | `5,136` | `482.4 KB` | `28 / 52 / 7` | `0 err / 0 warn` | `PlushieRigV2` & Lobby 360 Preview |
| `bep_lod1` | [bep_lod1.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/models/bep_lod1.glb) | Rigged SkinnedMesh (LOD1) | `bep` — Bếp (Vịt Vàng) | `1,166` | `402.3 KB` | `28 / 52 / 7` | `0 err / 0 warn` | Distance / mobile LOD1 fallback |
| `com_lod0` | [com.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/models/com.glb) | Rigged SkinnedMesh (LOD0) | `com` — Cốm (Ếch Xanh) | `4,592` | `472.7 KB` | `28 / 52 / 7` | `0 err / 0 warn` | `PlushieRigV2` & Lobby 360 Preview |
| `com_lod1` | [com_lod1.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/models/com_lod1.glb) | Rigged SkinnedMesh (LOD1) | `com` — Cốm (Ếch Xanh) | `1,068` | `399.7 KB` | `28 / 52 / 7` | `0 err / 0 warn` | Distance / mobile LOD1 fallback |
| `bong_lod0` | [bong.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/models/bong.glb) | Rigged SkinnedMesh (LOD0) | `bong` — Xù/Bông (Gấu Trúc Đỏ) | `4,976` | `481.1 KB` | `28 / 52 / 7` | `0 err / 0 warn` | `PlushieRigV2` & Lobby 360 Preview |
| `bong_lod1` | [bong_lod1.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/models/bong_lod1.glb) | Rigged SkinnedMesh (LOD1) | `bong` — Xù/Bông (Gấu Trúc Đỏ) | `1,148` | `401.9 KB` | `28 / 52 / 7` | `0 err / 0 warn` | Distance / mobile LOD1 fallback |
| `hatde_lod0` | [hatde.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/models/hatde.glb) | Rigged SkinnedMesh (LOD0) | `hatde` — Hạt Dẻ (Capybara) | `5,372` | `487.5 KB` | `28 / 52 / 7` | `0 err / 0 warn` | `PlushieRigV2` & Lobby 360 Preview |
| `hatde_lod1` | [hatde_lod1.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/models/hatde_lod1.glb) | Rigged SkinnedMesh (LOD1) | `hatde` — Hạt Dẻ (Capybara) | `1,286` | `405.0 KB` | `28 / 52 / 7` | `0 err / 0 warn` | Distance / mobile LOD1 fallback |
| `bu_lod0` | [bu.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/models/bu.glb) | Rigged SkinnedMesh (LOD0) | `bu` — Bự (Khủng Long) | `5,136` | `484.0 KB` | `28 / 52 / 7` | `0 err / 0 warn` | `PlushieRigV2` & Lobby 360 Preview |
| `bu_lod1` | [bu_lod1.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/models/bu_lod1.glb) | Rigged SkinnedMesh (LOD1) | `bu` — Bự (Khủng Long) | `1,332` | `405.8 KB` | `28 / 52 / 7` | `0 err / 0 warn` | Distance / mobile LOD1 fallback |

---

## 2. Weapons & Arena Props (`public/assets/bonkimals/weapons/`)

All `14` GLBs have quad-derived indexed geometry, smooth normals, `TEXCOORD_0` UVs, PBR materials, grip/origin centered at `(0,0,0)`, and helper socket nodes (`socket_impact`, `socket_muzzle`, or `socket_center`).

| Asset ID | File Path | Category | Tris | Size | Validator Status | Attachment / Runtime Usage |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| `toy_hammer` | [toy_hammer.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/weapons/toy_hammer.glb) | Melee Weapon | `1,188` | `24.9 KB` | `0 err / 0 warn` | `socket_hand_r` + ground item |
| `lollipop_bat` | [lollipop_bat.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/weapons/lollipop_bat.glb) | Melee Weapon | `1,272` | `28.0 KB` | `0 err / 0 warn` | `socket_hand_r` + ground item |
| `plastic_shovel` | [plastic_shovel.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/weapons/plastic_shovel.glb) | Melee Weapon | `612` | `14.1 KB` | `0 err / 0 warn` | `socket_hand_r` + ground item |
| `frying_pan` | [frying_pan.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/weapons/frying_pan.glb) | Melee Weapon | `944` | `20.1 KB` | `0 err / 0 warn` | `socket_hand_r` + ground item |
| `racket` | [racket.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/weapons/racket.glb) | Melee Weapon | `1,136` | `25.3 KB` | `0 err / 0 warn` | `socket_hand_r` + ground item |
| `sticky_plunger` | [sticky_plunger.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/weapons/sticky_plunger.glb) | Melee Weapon | `736` | `16.2 KB` | `0 err / 0 warn` | `socket_hand_r` + ground item |
| `freeze_gun` | [freeze_gun.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/weapons/freeze_gun.glb) | Ranged Gadget | `416` | `10.8 KB` | `0 err / 0 warn` | `socket_hand_r` (`socket_muzzle` cryo ray) |
| `taser_gun` | [taser_gun.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/weapons/taser_gun.glb) | Ranged Gadget | `428` | `12.3 KB` | `0 err / 0 warn` | `socket_hand_r` (`socket_muzzle` stun zap) |
| `plunger_crossbow` | [plunger_crossbow.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/weapons/plunger_crossbow.glb) | Ranged Gadget | `688` | `16.8 KB` | `0 err / 0 warn` | `socket_hand_r` (`socket_muzzle` pull dart) |
| `water_blaster` | [water_blaster.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/weapons/water_blaster.glb) | Ranged Gadget | `528` | `13.6 KB` | `0 err / 0 warn` | `socket_hand_r` (`socket_muzzle` water jet) |
| `bomb` | [bomb.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/weapons/bomb.glb) | Throwable Weapon | `920` | `19.2 KB` | `0 err / 0 warn` | `BombRain` & thrown explosive |
| `banana` | [banana.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/weapons/banana.glb) | Trap / Throwable | `536` | `12.1 KB` | `0 err / 0 warn` | Ground slip trap & ghost haunt drop |
| `water_balloon` | [water_balloon.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/weapons/water_balloon.glb) | Throwable Prop | `612` | `13.4 KB` | `0 err / 0 warn` | Splash knockback projectile |
| `giant_candy` | [giant_candy.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/weapons/giant_candy.glb) | Objective Prop | `1,180` | `25.1 KB` | `0 err / 0 warn` | `GummyCandyRush` 2-player carry objective |

---

## 3. Socket Accessories (`public/assets/bonkimals/accessories/`)

| Asset ID | File Path | Target Socket | Legacy Theme ID | Tris | Size | Validator Status |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: |
| `crown` | [crown.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/accessories/crown.glb) | `socket_head` | `crown` | `1,680` | `34.6 KB` | `0 err / 0 warn` |
| `bowtie` | [bowtie.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/accessories/bowtie.glb) | `socket_neck` | `ribbon` | `856` | `18.8 KB` | `0 err / 0 warn` |
| `headphones` | [headphones.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/accessories/headphones.glb) | `socket_head` | `headphones` | `1,436` | `30.4 KB` | `0 err / 0 warn` |
| `sprout` | [sprout.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/accessories/sprout.glb) | `socket_head` | `sprout` | `628` | `13.9 KB` | `0 err / 0 warn` |
| `sunglasses` | [sunglasses.glb](file:///C:/laragon/www/platform-web/public/assets/bonkimals/accessories/sunglasses.glb) | `socket_eyes` | `sunglasses` | `60` | `5.3 KB` | `0 err / 0 warn` |

---

## 4. Arena Backdrop Props (`public/assets/bonkimals/props/kenney-mini-arcade/`)

Static decorative props only; they are outside the knockout platform and do not have gameplay collision. The models are from Kenney's Mini Arcade pack, released under CC0 1.0. The source GLBs were copied through `gltf-transform` to embed the shared texture for reliable local loading.

| Asset ID | File Path | Source | License | Tris | Size | Runtime Usage |
| :--- | :--- | :--- | :--- | :---: | :---: | :--- |
| `prize-wheel` | [prize-wheel.glb](../public/assets/bonkimals/props/kenney-mini-arcade/prize-wheel.glb) | [Kenney Mini Arcade](https://kenney.nl/assets/mini-arcade), pinned mirror [commit `3694c687`](https://github.com/shorepine/kenney/tree/3694c6879e487c108f55677be7dd2ca75b07cc3b/3d/mini-arcade) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | `224` | `29.8 KB` | Background set dressing |
| `prizes` | [prizes.glb](../public/assets/bonkimals/props/kenney-mini-arcade/prizes.glb) | [Kenney Mini Arcade](https://kenney.nl/assets/mini-arcade), pinned mirror [commit `3694c687`](https://github.com/shorepine/kenney/tree/3694c6879e487c108f55677be7dd2ca75b07cc3b/3d/mini-arcade) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | `464` | `49.4 KB` | Background set dressing |

---

## 5. Shared 30fps Binary Pose Tables (`anim/*.bin`)

Mirrored identically in:
- Frontend: `C:/laragon/www/platform-web/public/assets/bonkimals/anim/` ([manifest.json](file:///C:/laragon/www/platform-web/public/assets/bonkimals/anim/manifest.json))
- Backend (`bm-sim`): `C:/laragon/www/platform-api/games/bonkimals/maps/anim/` ([manifest.json](file:///C:/laragon/www/platform-api/games/bonkimals/maps/anim/manifest.json))

Binary layout (`bm-pose-table-v1`, Little-Endian): `u32 frame_count`, `u32 fps (30)`, `u32 bone_count (12)`, followed by `frame_count * 12` unit `[f32; 4]` quaternions (`[x, y, z, w]`).

| Clip | Frames | Duration (s) | Loop | Bytes |
| :--- | :---: | :---: | :---: | :---: |
| `idle` | `60` | `2.00` | Yes | `11,532` |
| `idle_bored` | `90` | `3.00` | Yes | `17,292` |
| `walk` | `24` | `0.80` | Yes | `4,620` |
| `run` | `18` | `0.60` | Yes | `3,468` |
| `sprint` | `14` | `0.47` | Yes | `2,700` |
| `jump_start` | `10` | `0.33` | No | `1,932` |
| `jump_air` | `20` | `0.67` | Yes | `3,852` |
| `land` | `12` | `0.40` | No | `2,316` |
| `punch_l` | `15` | `0.50` | No | `2,892` |
| `punch_r` | `15` | `0.50` | No | `2,892` |
| `charge_punch` | `30` | `1.00` | No | `5,772` |
| `headbutt` | `18` | `0.60` | No | `3,468` |
| `kick` | `18` | `0.60` | No | `3,468` |
| `dropkick` | `24` | `0.80` | No | `4,620` |
| `grab_reach_l` | `16` | `0.53` | Yes | `3,084` |
| `grab_reach_r` | `16` | `0.53` | Yes | `3,084` |
| `carry_overhead` | `24` | `0.80` | Yes | `4,620` |
| `throw` | `16` | `0.53` | No | `3,084` |
| `hang` | `24` | `0.80` | Yes | `4,620` |
| `climb` | `22` | `0.73` | No | `4,236` |
| `stunned_loop` | `24` | `0.80` | Yes | `4,620` |
| `ko_sleep` | `30` | `1.00` | Yes | `5,772` |
| `get_up_front` | `24` | `0.80` | No | `4,620` |
| `get_up_back` | `24` | `0.80` | No | `4,620` |
| `wake_up_other` | `20` | `0.67` | No | `3,852` |
| `ghost_float` | `36` | `1.20` | Yes | `6,924` |
| `celebrate_1` | `36` | `1.20` | Yes | `6,924` |
| `celebrate_2` | `36` | `1.20` | Yes | `6,924` |
| `celebrate_3` | `36` | `1.20` | Yes | `6,924` |
| `emote_1` | `30` | `1.00` | No | `5,772` |
| `emote_2` | `30` | `1.00` | Yes | `5,772` |
| `emote_3` | `30` | `1.00` | Yes | `5,772` |
| `emote_4` | `36` | `1.20` | No | `6,924` |
| `emote_5` | `30` | `1.00` | No | `5,772` |
| `emote_6` | `30` | `1.00` | No | `5,772` |
| `skill_bo` | `24` | `0.80` | No | `4,620` |
| `skill_miu` | `20` | `0.67` | No | `3,852` |
| `skill_mochi` | `24` | `0.80` | No | `4,620` |
| `skill_bep` | `24` | `0.80` | No | `4,620` |
| `skill_com` | `22` | `0.73` | No | `4,236` |
| `skill_bong` | `24` | `0.80` | No | `4,620` |
| `skill_hatde` | `30` | `1.00` | No | `5,772` |
| `skill_bu` | `26` | `0.87` | No | `5,004` |

---

## 6. Visual References & Pipeline Scripts

- [bonkimals_roster_lineup.png](file:///C:/laragon/www/platform-web/public/assets/bonkimals/references/bonkimals_roster_lineup.png) — `1376×768` PNG (`1,079.2 KB`) 8-species lineup sheet
- [bonkimals_turnaround_sheet.png](file:///C:/laragon/www/platform-web/public/assets/bonkimals/references/bonkimals_turnaround_sheet.png) — `1376×768` PNG (`1,308.2 KB`) orthographic turnaround & prop guide
- [build_rigged_bonkimals_assets.mjs](file:///C:/laragon/www/platform-web/scripts/blender/build_rigged_bonkimals_assets.mjs) — Headless Wave-5 asset & binary pose-table builder
- [validate_bonkimals_assets.mjs](file:///C:/laragon/www/platform-web/scripts/blender/validate_bonkimals_assets.mjs) — Automated QA gate (`gltf-validator`, Three.js `GLTFLoader`, bone/morph/budget/parity check)
- [bake_bonkimals_glb.py](file:///C:/laragon/www/platform-web/scripts/blender/bake_bonkimals_glb.py) — Blender Python (`bpy`) / Blender-MCP artist handoff validator & exporter
