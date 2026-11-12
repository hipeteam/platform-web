# Phase 5D — Creature Asset Generation & Intake Manifest

## 1. Operating State Determination

- **Intake Evaluation Result**: **STATE B — REAL ASSETS ARE NOT PRESENT**
- **Findings**:
  - A systematic search of `public/assets/models/beasts/`, `public/assets/beast-thumbnails/`, downloads, and temporary staging directories confirmed that **no new production 3D models or approved 2D icons have been supplied to the workspace** for `marsh_leviathan`, `leviathan_cannon`, `thunder_monarch`, `tempest_hydra`, or `bog_newt`.
  - In strict compliance with **Absolute Rule 1 (No Fake Assets)** and **Step 18**, zero placeholder GLBs or unauthorized file renames were introduced.
  - Production code remains completely untouched (0 lines changed).

---

## 2. Asset Intake Manifest

| Species | Expected File | File Size | Format | Source / Creator | License Status | Species Correctness | Triangle Count | Skeleton / Rig | Animations | Bounds & Orientation | Intake Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`marsh_leviathan`** (P0) | `marsh-leviathan.glb` | *None* | GLB v2 | Pending external generation | N/A | N/A | Target: 8k–11k | Target: 5-bone tail, jaw | Target: 5 core clips | $Y$-up, $+Z$ fwd, $Y=0$ pivot | **BLOCKED** |
| **`leviathan_cannon`** (P1) | `leviathan-cannon.glb` | *None* | GLB v2 | Pending external generation | N/A | N/A | Target: 7k–10k | Target: articulated cannon | Target: 5 core clips | $Y$-up, $+Z$ fwd, $Y=0$ pivot | **BLOCKED** |
| **`thunder_monarch`** (P1) | `thunder-monarch.glb` | *None* | GLB v2 | Pending external generation | N/A | N/A | Target: 6k–9k | Target: 6-bone rod tail | Target: 5 core clips | $Y$-up, $+Z$ fwd, $Y=0$ pivot | **BLOCKED** |
| **`tempest_hydra`** (P1/P2) | `tempest-hydra.glb` | 3.99 MB *(legacy)* | GLB v2 | Hunyuan 3D project export | Unassigned (`tempest-hydra-license.txt`) | **FAIL** (Fused multi-head cluster) | **49,742** (Exceeds budget) | **0 bones** (Unrigged) | **0 clips** (None) | $Y \in [-0.097, 0.202]$ (flat/submerged) | **REJECTED / NEEDS_ART_DIRECTION** |
| **`bog_newt`** (P2) | `bog_newt.png` | *None* | PNG 256×256 | Pending external generation | N/A | N/A | N/A (2D) | N/A (2D) | N/A (2D) | 1:1 square, transparent alpha | **BLOCKED** |

---

## 3. Product & Art Direction Conflict: `tempest_hydra`

An unresolved discrepancy exists between authoritative source files regarding the anatomy of `tempest_hydra`:

1. **Source Code / Lore (`beastCatalogP3.ts`)**:
   - `passiveTrait.name`: "Ba Đầu Sét" (*Three Lightning Heads*)
   - `skills[1].name`: "Ba Ấn" (*Triple Mark*)
   - `skills[2].description`: "Sét ba đầu, 35% choáng." (*Three-headed lightning, 35% stun*)
   - Authoritative gameplay kit and skill descriptions explicitly designate a **three-headed** creature.
2. **Backlog Prompts (`docs/beast-mesh-prompts.md`) & Phase 5C Spec**:
   - Prompt line 25: *"Storm hydra: four crested heads on separate fanned necks. One quadruped body, shoulders, chest and pelvis; exactly four jointed legs in front/rear pairs, feet grounded. Necks rise from shoulders."*
   - Phase 5C standardized on **four heads** based on the 3D generation prompt backlog.
3. **Formal Resolution Ruling**:
   - **`ART DIRECTION DECISION REQUIRED`**:
     - *Option 1*: Update `beastCatalogP3.ts` skills/passive naming to reflect a four-headed tempest hydra (e.g., "Tứ Đầu Bão", "Tứ Ấn").
     - *Option 2*: Revise the 3D specification and generation prompt in Phase 5C to request a three-headed hydra (one central dominant head + two flanking heads), preserving exact lore alignment.
   - **Constraint**: Under no circumstances should a four-headed asset be accepted without this alignment.

---

## 4. Required Asset Intake Specifications (Ready for Artists / AI Pipelines)

The following files are formally required to transition from STATE B to STATE A:

### 1. `marsh-leviathan.glb` (P0 Blocker)
- **Destination**: `public/assets/models/beasts/marsh-leviathan.glb`
- **License File**: `public/assets/models/beasts/marsh-leviathan-license.txt`
- **Technical Specs**: GLB format, 8,000–11,000 tris, PBR materials, $Y$-up, $+Z$ forward, ground pivot $Y=0$.
- **Animations**: `Idle`, `Walk`, `Attack` (`tide_shoulder`), `HitReact`, `Death`.
- **Reference Spec**: [Phase 5C Section 4](file:///c:/laragon/www/devnexus-frontend/docs/phase-5c-creature-art-production-spec.md#4-p0-specification-marsh_leviathan).

### 2. `leviathan-cannon.glb` (P1 Blocker)
- **Destination**: `public/assets/models/beasts/leviathan-cannon.glb`
- **License File**: `public/assets/models/beasts/leviathan-cannon-license.txt`
- **Technical Specs**: GLB format, 7,000–10,000 tris, PBR materials, Xuanwu turtle with articulated shell cannon mount.
- **Animations**: `Idle`, `Walk`, `Attack` (`hydro_cannon` with barrel recoil), `HitReact`, `Death`.
- **Reference Spec**: [Phase 5C Section 5](file:///c:/laragon/www/devnexus-frontend/docs/phase-5c-creature-art-production-spec.md#5-p1-specification-leviathan_cannon).

### 3. `thunder-monarch.glb` (P1 Blocker)
- **Destination**: `public/assets/models/beasts/thunder-monarch.glb`
- **License File**: `public/assets/models/beasts/thunder-monarch-license.txt`
- **Technical Specs**: GLB format, 6,000–9,000 tris, sleek predator rodent/lynx anatomy, 6-bone conductive lightning rod tail.
- **Animations**: `Idle`, `Run`, `Attack` (`thunder_judgment`), `HitReact`, `Death`.
- **Reference Spec**: [Phase 5C Section 6](file:///c:/laragon/www/devnexus-frontend/docs/phase-5c-creature-art-production-spec.md#6-p1-specification-thunder_monarch).

### 4. `tempest-hydra.glb` (P1/P2 Blocker)
- **Destination**: `public/assets/models/beasts/tempest-hydra.glb`
- **License File**: `public/assets/models/beasts/tempest-hydra-license.txt`
- **Prerequisite**: Art direction resolution on 3 vs 4 heads.
- **Technical Specs**: GLB format, 9,000–13,000 tris, single quadruped dragon body, independently articulated neck/head bone chains.
- **Animations**: `Idle`, `Walk`, `Attack` (`tempest_crown`), `HitReact`, `Death`.
- **Reference Spec**: [Phase 5C Section 7](file:///c:/laragon/www/devnexus-frontend/docs/phase-5c-creature-art-production-spec.md#7-p1p2-specification-tempest_hydra).

### 5. `bog_newt.png` (P2 Icon)
- **Destination**: `public/assets/beast-thumbnails/bog_newt.png`
- **Technical Specs**: Lossless PNG, 256×256 pixels, transparent background, silt-brown and moss-green mud newt with frilled gills.
- **Reference Spec**: [Phase 5C Section 8](file:///c:/laragon/www/devnexus-frontend/docs/phase-5c-creature-art-production-spec.md#8-p2-specification-bog_newt-2d-thumbnail-only).

---

## 5. Economic & Progression Safety Confirmation

Because no valid assets have arrived:
- **Gacha Contract**: Unchanged. `getGachaEligibleSpecies('Legendary')` returns `[]`. Fail-closed rejection is 100% active.
- **Evolution Contract**: Unchanged. All 31 transitions pass regression tests; target presentation for unmapped beasts safely falls back to high-resolution 2D thumbnails.
- **Presentation Resolver**: Unchanged. `resolveEffectivePresentation()` dynamically checks disk asset existence and routes cleanly to `BeastThumbnail` without WebGL crashes.
