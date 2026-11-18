# Bonkimals Character Visual Bible & Wave-5 3D Asset Specification

> **Contract Authority:** Shared single source of truth between [`platform-api/games/bonkimals/bm-sim`](../../platform-api/games/bonkimals/bm-sim/src/ragdoll.rs) (Rapier3D Active Ragdoll) and [`platform-web/src/features/bonkimals`](../src/features/bonkimals/theme.ts) (Three.js runtime + Blender MCP / headless pipeline).
> **Species Source of Truth:** [`theme.ts`](../src/features/bonkimals/theme.ts) and [`plushieSculptMath.ts`](../src/features/bonkimals/three/plushieSculptMath.ts) (note: `plushieSpecies.ts` is consolidated into those two modules).

---

## 1. Visual Reference Sheets

- **8-Character Roster Lineup:** [bonkimals_roster_lineup.png](file:///C:/laragon/www/platform-web/public/assets/bonkimals/references/bonkimals_roster_lineup.png)
- **Orthographic Turnaround, Expressions & Props Sheet:** [bonkimals_turnaround_sheet.png](file:///C:/laragon/www/platform-web/public/assets/bonkimals/references/bonkimals_turnaround_sheet.png)

---

## 2. Canonical Coordinate System, Proportions & Art Direction

- **Coordinate Space:** `+Y` up, `+Z` forward (character faces viewer toward `+Z`), `-X` character left, `+X` character right, `1 unit = 1 meter`.
- **Origin & Grounding:** Character stands centered on `X = 0, Z = 0` with flat-padded plush foot soles resting cleanly at **`y = 0.000`**.
- **Chibi Plushie Proportions:** Head-to-body height ratio **`~1 : 1.1`**, rounded mitt paws (no separated fingers), chubby torso (`y = 0.17..0.72m`), seamless neck transition, wide cheek silhouette (`~0.94m` max head width), crown heights ranging from `1.376m` (`com`) to `1.941m` (`mochi` tall ears).
- **Art Direction (*Party Animals* Toybox Parity):**
  - **Matte Plush Fur (`MattePlushFur`):** Soft brushed felt/minky pile (`roughness ~ 0.92–0.98`, `metalness = 0.0`), `KHR_materials_sheen` (`#FFF2DC`, `sheenRoughness = 0.42`), subtle cross-stitch embroidery seams along belly patches, shoulders, back centerline, and ear edges via tangent-space `normalTexture`.
  - **Glossy Button Eyes (`EyeButtonGloss` + `EyeCatchlightGloss`):** Deep espresso-obsidian acrylic dome (`#120A08`, `roughness = 0.08`, `KHR_materials_clearcoat = 1.0`) seated cleanly in socket recesses with twin crisp white specular catchlight spheres (`EyeCatchlightGloss`).
  - **Snout & Mouth (`SnoutAndMouth`):** Semi-gloss plush button nose (`roughness ~ 0.18–0.32`) or sculpted orange duck bill (`bep`) paired with an articulated plush mouth pocket (`mouth_open`, `mouth_ouch`).
  - **Lighting & Color Blind Safety:** Pastel studio key + warm rim fill (`#FFF2DC`); every character features a high-contrast belly/facial silhouette plus supports runtime `PLUSHIE_COLOR_SWATCHES` recoloring while preserving distinct belly/muzzle/markings masks.

---

## 3. Canonical 8 Bonkimals Species Roster & Palette

| ID | Display Name | Species | Base Hex | Accent Hex | Belly / Patch | Nose / Beak | Crown Y (m) | Signature Silhouette & Personality |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| `bo` | **Bơ** | Corgi | `#E59A4C` | `#8B5E3C` | `#FFFDF8` | `#181414` | `1.702` | Perky triangular ears, white blaze & scalloped chest bib, fluffy chest tuft, pom tail. (`bouncy`) |
| `miu` | **Miu** | Mèo Tam Thể (Calico Cat) | `#F7E3CE` | `#FF922B` | `#FFFFFF` | `#FF85A1` | `1.661` | Crisp triangular cat ears (left orange, right chocolate crown patches), long S-curved tail. (`sly`) |
| `mochi` | **Mochi** | Thỏ Trắng (White Bunny) | `#FFFDFB` | `#FFB3D9` | `#FFE8F2` | `#FF85A1` | `1.941` | Iconic tall plush bunny ears (`1.94m`) with sakura inner lining, single cute front bucktooth, pom tail. (`energetic`) |
| `bep` | **Bếp** | Vịt Vàng (Yellow Duckling) | `#FFD43B` | `#FF922B` | `#FFFDF5` | `#FF922B` | `1.621` | Pear body, wide sculpted hinged orange duck bill, side wing-arms, twin crown feather tufts, orange feet. (`waddler`) |
| `com` | **Cốm** | Ếch Xanh (Green Frog) | `#51CF66` | `#D8F5A2` | `#D8F5A2` | `#2B8A3E` | `1.376` | Wide rounded frog cheeks, twin raised upper eye-domes (`y ~ 1.28m`), lime chin & belly. (`panicker`) |
| `bong` | **Xù (Bông)** | Gấu Trúc Đỏ (Red Panda) | `#E06D4C` | `#4A1F1A` | `#4A1F1A` | `#18181B` | `1.515` | Mahogany dark belly/paws/eye-masks, white muzzle & brow dots, round fluffy ears, thick 5-band striped tail. (`fluffy`) |
| `hatde` | **Hạt Dẻ** | Capybara | `#B8956A` | `#6E4E33` | `#EBD3B0` | `#261C15` | `1.609` | Barrel torso, elongated boxy snout, **chill half-lidded eyes**, side ears, **tangerine (`#FF922B`) + green leaf (`#51CF66`)** balanced on crown. (`chill`) |
| `bu` | **Bự** | Khủng Long (Blue Plush Dino) | `#68B5FA` | `#228BE6` | `#D0EBFF` | `#1D4ED8` | `1.536` | Rounded sky-blue plush body, **5 cobalt felt dorsal spikes** down crown/back/tail, twin cute white fangs, thick tapered dino tail. (`gentle`) |

---

## 4. Non-Overlapping UV Atlas Partitioning (`TEXCOORD_0`)

All 8 characters share an identical non-overlapping `[0, 1]^2` UV atlas layout (glTF 2.0 convention: `(0,0)` top-left, `(1,1)` bottom-right) with `>= 0.02` gutter margin between islands:

| Island | UV Rectangle `[u0, u1, v0, v1]` | Texture Purpose |
| :--- | :--- | :--- |
| `body` | `[0.02, 0.48, 0.02, 0.58]` | Unified torso + neck + head (`u=0.25` front `+Z`, `v=0.02` crown, `v=0.58` hip) |
| `arm_l` / `arm_r` | `[0.52, 0.73, 0.02, 0.13]` / `[0.52, 0.73, 0.15, 0.26]` | Articulated arms / wings + paw sock gradients |
| `leg_l` / `leg_r` | `[0.76, 0.98, 0.02, 0.13]` / `[0.76, 0.98, 0.15, 0.26]` | Articulated legs + flat foot sole / paw markings |
| `ear_l` / `ear_r` | `[0.52, 0.73, 0.29, 0.41]` / `[0.52, 0.73, 0.43, 0.55]` | Outer plush fur + inner pink/calico ear pocket |
| `tail` | `[0.76, 0.98, 0.29, 0.41]` | Tail fur + striped rings (`bong`) or tip dip (`miu`) |
| `species` | `[0.76, 0.98, 0.43, 0.55]` | Tangerine & leaf (`hatde`), dorsal spikes (`bu`), chest tuft (`bo`) |
| `eye_l` / `eye_r` | `[0.02, 0.23, 0.62, 0.78]` / `[0.26, 0.47, 0.62, 0.78]` | Glossy button eye & eyelid UV island |
| `snout` / `mouth` | `[0.02, 0.23, 0.81, 0.97]` / `[0.26, 0.47, 0.81, 0.97]` | Glossy nose/beak + mouth pocket & tongue detail |
| `detail` | `[0.52, 0.98, 0.62, 0.97]` | Cross-stitch embroidery swatch & seam buffer |

Embedded textures per character `.glb`:
- `baseColorTexture`: `512×512` (LOD0) / `256×256` (LOD1) sRGB palette PNG (`~25 KB`).
- `normalTexture`: `256×256` tangent-space plush micro-pile + cross-stitch seam normal map PNG (with explicit `TANGENT` `VEC4` attribute on `MattePlushFur`).
- `metallicRoughnessTexture`: `256×256` PNG encoding matte fur (`roughness ~ 0.93`) vs glossy eyes (`~0.09`) & snout (`~0.19`).

---

## 5. Canonical 28-Bone Two-Tier Active Ragdoll Hierarchy

Every character `.glb` places `pelvis` (`0`) and the unified `SkinnedMesh` node at Scene Root (`0` `NODE_SKINNED_MESH_NON_ROOT` warnings), with `skin.joints` ordered strictly `0..=27`:

### 5.1 Tier 1 — Server-Authoritative Gameplay Bones (`0..=11`, Exact `bm-sim` Order)

| Index | Bone Name | Parent | World Rest Pos `(X, Y, Z)` m | Rapier3D / Gameplay Role |
| :---: | :--- | :--- | :---: | :--- |
| `0` | `pelvis` | *(root)* | `(0.00, 0.34, 0.00)` | Root active-ragdoll core + upright PD target |
| `1` | `spine` | `pelvis` | `(0.00, 0.49, 0.00)` | Lower torso twist / squash-lean flex |
| `2` | `chest` | `spine` | `(0.00, 0.65, 0.00)` | Upper torso, shoulder bridge & dizzy/knockback receptor |
| `3` | `head` | `chest` | `(0.00, 0.80, 0.00)` | Primary head collider & KO `ContactForceEvent` target |
| `4` | `upper_arm_l` | `chest` | `(-0.26, 0.63, 0.01)` | Left shoulder `SphericalJoint` (`-X`) |
| `5` | `forearm_l` | `upper_arm_l` | `(-0.41, 0.50, 0.05)` | Left elbow `RevoluteJoint` (`0°..140°`) |
| `6` | `upper_arm_r` | `chest` | `(+0.26, 0.63, 0.01)` | Right shoulder `SphericalJoint` (`+X`) |
| `7` | `forearm_r` | `upper_arm_r` | `(+0.41, 0.50, 0.05)` | Right elbow `RevoluteJoint` (`0°..140°`) |
| `8` | `thigh_l` | `pelvis` | `(-0.17, 0.31, 0.02)` | Left hip `SphericalJoint` (`-X`) |
| `9` | `shin_l` | `thigh_l` | `(-0.17, 0.16, 0.03)` | Left knee `RevoluteJoint` (`0°..140°`) |
| `10` | `thigh_r` | `pelvis` | `(+0.17, 0.31, 0.02)` | Right hip `SphericalJoint` (`+X`) |
| `11` | `shin_r` | `thigh_r` | `(+0.17, 0.16, 0.03)` | Right knee `RevoluteJoint` (`0°..140°`) |

### 5.2 Tier 2 — Client Cosmetic Spring Bones & Attachment Sockets (`12..=27`)

| Index | Node Name | Parent | Role |
| :---: | :--- | :--- | :--- |
| `12–13` | `fx_ear_l`, `fx_ear_r` | `head` | Verlet spring inertia for floppy/tall plush ears |
| `14–15` | `fx_tail_1`, `fx_tail_2` | `pelvis` → `fx_tail_1` | Dual-chain spring tail wag & trailing physics |
| `16–17` | `fx_cheek_l`, `fx_cheek_r` | `head` | Soft cheek jiggle (`com` puff, happy lift, impact bounce) |
| `18` | `fx_belly` | `spine` | Chubby belly squash/bounce secondary spring |
| `19` | `socket_head` | `head` | Crown / Headphones / Sprout attachment socket |
| `20` | `socket_eyes` | `head` | Sunglasses attachment socket (species eye-bridge aligned) |
| `21` | `socket_neck` | `chest` | Bowtie attachment socket (`(0, 0.71, 0.34)`) |
| `22` | `socket_back` | `chest` | Back prop / cape / jetpack socket (`(0, 0.58, -0.34)`) |
| `23–24` | `socket_hand_l`, `socket_hand_r` | `forearm_l` / `forearm_r` | Left & right weapon grip / dual-hand grab contact sockets |
| `25–26` | `fx_foot_l`, `fx_foot_r` | `shin_l` / `shin_r` | Toe/paw landing pad cushion nodes |
| `27` | `fx_species_crown` | `head` | Species crown prop jiggle (`hatde` tangerine, `bu` crest, `bep` tuft) |

---

## 6. Facial & Deformation Morph Targets (7 Shape Keys)

All 4 mesh primitives share the exact 7 glTF morph targets (`mesh.extras.targetNames`):

| Index | Shape Key | Visual Behavior | Triggered Gameplay / Clip States |
| :---: | :--- | :--- | :--- |
| `0` | `blink` | Collapses iris vertically, slides curved eyelid cap down, tucks catchlights | Periodic `idle` blink, `idle_bored`, `land`, `emote_4`, `skill_hatde` |
| `1` | `eyes_x` | Recesses button eyes & pops bold `X_X` stitched cross-bars to eye front | `stunned_loop`, `ko_sleep`, `KO` dizzy meter `= 100` |
| `2` | `eyes_happy` | Curves eyes into cheerful `^ ^` crescents and lifts cheeks | `celebrate_1..3`, `emote_1..3`, `emote_5..6`, `skill_mochi`, `skill_bong` |
| `3` | `mouth_open` | Opens plush mouth pocket (and hinges `bep` lower duck bill down) | `punch_l/r`, `charge_punch`, `throw`, `ghost_float`, `celebrate`, `skill_bep/com/bu` |
| `4` | `mouth_ouch` | Pinches mouth into distressed `'o'` grimace & lowers inner brow | `headbutt`, `dropkick`, `hang`, `ko_sleep`, `stunned_loop`, `carry_overhead` |
| `5` | `squash` | Volume-preserving vertical compression grounded at `y = 0` (`y*0.81`, `xz*1.14`) | `jump_start` crouch, `land` impact, `charge_punch` coil, `skill_bo/bu` |
| `6` | `stretch` | Volume-preserving vertical stretch grounded at `y = 0` (`y*1.16`, `xz*0.90`) | `jump_air`, `dropkick`, `emote_5`, `skill_mochi/miu` |

---

## 7. Animation Clip Roster (43 Canonical 30fps Clips + 9 Legacy Aliases)

All clips are baked at **30fps** with **zero horizontal root motion** (pelvis `X = 0, Z = 0`; only subtle vertical `Y` bounce).

| Category | Clips (Name / Frames / Duration / Loop) |
| :--- | :--- |
| **Locomotion (8)** | `idle` (60f, 2.00s, loop), `idle_bored` (90f, 3.00s, loop), `walk` (24f, 0.80s, loop), `run` (18f, 0.60s, loop), `sprint` (14f, 0.47s, loop), `jump_start` (10f, 0.33s), `jump_air` (20f, 0.67s, loop), `land` (12f, 0.40s) |
| **Combat & Grab (12)** | `punch_l` (15f, 0.50s), `punch_r` (15f, 0.50s), `charge_punch` (30f, 1.00s), `headbutt` (18f, 0.60s), `kick` (18f, 0.60s), `dropkick` (24f, 0.80s), `grab_reach_l` (16f, 0.53s, loop), `grab_reach_r` (16f, 0.53s, loop), `carry_overhead` (24f, 0.80s, loop), `throw` (16f, 0.53s), `hang` (24f, 0.80s, loop), `climb` (22f, 0.73s) |
| **Hit / KO / Recovery (6)** | `stunned_loop` (24f, 0.80s, loop), `ko_sleep` (30f, 1.00s, loop), `get_up_front` (24f, 0.80s), `get_up_back` (24f, 0.80s), `wake_up_other` (20f, 0.67s), `ghost_float` (36f, 1.20s, loop) |
| **Victory (3)** | `celebrate_1` (36f, 1.20s, loop), `celebrate_2` (36f, 1.20s, loop), `celebrate_3` (36f, 1.20s, loop) |
| **Emotes (6)** | `emote_1` (wave, 30f), `emote_2` (clap, 30f, loop), `emote_3` (wiggle taunt, 30f, loop), `emote_4` (sleepy yawn, 36f), `emote_5` (360° spin hop, 30f), `emote_6` (heart bow, 30f) |
| **Signature Skills (8)** | `skill_bo` (24f), `skill_miu` (20f), `skill_mochi` (24f), `skill_bep` (24f), `skill_com` (22f), `skill_bong` (24f), `skill_hatde` (30f), `skill_bu` (26f) |
| **Legacy Aliases (9 in GLB)** | `jump`→`jump_air`, `slap`→`punch_r`, `grab`→`grab_reach_r`, `stunned`→`stunned_loop`, `celebrate`→`celebrate_1`, `ledge_hang`→`hang`, `ledge_climb`→`climb`, `ghost`→`ghost_float`, `skill`→`skill_<species>` |

### 7.1 Shared Binary Pose-Table Specification (`anim/*.bin`)

Each `.bin` file stored in `public/assets/bonkimals/anim/` and mirrored in `platform-api/games/bonkimals/maps/anim/` follows **little-endian `bm-pose-table-v1`**:
- **Bytes `0..12` (Header):** `[u32 frame_count, u32 fps = 30, u32 bone_count = 12]`
- **Bytes `12..end` (Payload):** `frame_count × 12` unit quaternions (`[f32; 4]` = 16 bytes each) in `[x, y, z, w]` order covering Tier-1 bones `0..=11`.
- **Total Size Formula:** `12 + frame_count × 192` bytes. Index metadata stored in `anim/manifest.json`.

---

## 8. Weapons, Props & Socket Accessories

- **6 Melee Weapons (`socket_hand_r`):** `toy_hammer`, `lollipop_bat`, `plastic_shovel`, `frying_pan`, `racket`, `sticky_plunger` (each with `socket_impact` tip node).
- **4 Ranged Gadgets (`socket_hand_r`):** `freeze_gun`, `taser_gun`, `plunger_crossbow`, `water_blaster` (each with `socket_muzzle` barrel node).
- **4 Throwable / Arena Props:** `bomb` (`socket_center`), `banana`, `water_balloon`, `giant_candy` (for `GummyCandyRush` 2-player carry).
- **5 Socket Accessories:** `crown` (`socket_head`), `bowtie` (`socket_neck`, maps to legacy `'ribbon'`), `headphones` (`socket_head`), `sprout` (`socket_head`), `sunglasses` (`socket_eyes`).

---

## 9. Asset Budget Compliance

| Metric | Target Budget | Actual Verified Range |
| :--- | :---: | :---: |
| **LOD0 Triangle Count** | `3,500 – 5,500 tris` | **`4,592 – 5,372 tris`** |
| **LOD1 Triangle Count** | `<= 1,500 tris` | **`1,068 – 1,332 tris`** |
| **GLB File Size** | `<= 600 KB` | **`472.7 – 488.5 KB` (LOD0) / `399.7 – 405.8 KB` (LOD1)** |
| **Skeleton Hierarchy** | `28` bones (`12` Tier-1 + `16` Tier-2) | **`28` exact bones** (`0..=11` Tier-1 deterministic) |
| **Morph Targets** | `7` facial + squash/stretch | **`7` verified targets** across all primitives |
| **Animation Clips** | `>= 28` @ 30fps, no root motion | **`43` canonical + `9` aliases (`52` in GLB)** |
| **Khronos `gltf-validator`** | `0` errors | **`0` errors, `0` warnings across all `35` GLBs** |
