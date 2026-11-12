# Phase 5B — Creature Asset Acquisition & Integration Audit

## 1. Overview & Baseline State

- **Current Runtime Catalog**: Exactly 122 species.
- **Creature Presentation Architecture**: Hybrid 3D / 2.5D / 2D unified by `CreaturePresentation` and `creaturePresentationResolver`.
- **Absolute Rule Enforced**: ZERO fake assets, zero unauthorized mesh renames, zero procedural stand-ins, and zero catalog/economic mutations.
- **Fail-Closed Boundary**: Gacha Legendary pool evaluates dynamically via `getGachaEligibleSpecies('Legendary')`. With no authentic 3D model for `marsh_leviathan`, the pool is safely empty, rejecting pulls cleanly without consuming gems or pity.

---

## 2. Target Species Acquisition Table

| Species | Required | Existing | Candidate | License | Technical Fit | Species Correct | Decision |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`marsh_leviathan`** (P0) | Authentic 3D GLB (Legendary amphibious swamp leviathan) | 2D thumbnail only (`marsh_leviathan.png`) | *None available* | N/A | N/A | N/A | **BLOCKED** — Maintain fail-closed Gacha protection & 2D fallback. |
| **`leviathan_cannon`** (P1) | Authentic 3D GLB (Xuanwu armored artillery tortoise) | 2D thumbnail only (`leviathan_cannon.png`) | *None available* | N/A | N/A | N/A | **BLOCKED** — Evolution contract intact; maintain 2D fallback. |
| **`thunder_monarch`** (P1) | Authentic 3D GLB (Evolved lightning monarch beast) | 2D thumbnail only (`thunder_monarch.png`) | *None available* | N/A | N/A | N/A | **BLOCKED** — Evolution contract intact; maintain 2D fallback. |
| **`tempest_hydra`** (P1/P2) | Authentic 3D GLB (4-headed storm hydra) | `tempest-hydra.glb` | Existing file re-evaluated | Hunyuan 3D (Unassigned) | FAIL (49.7k tris, 0 bones, flat bounds) | FAIL (Fused unseparated cluster) | **REJECTED** — Do not fake or repair; maintain 2D fallback. |
| **`bog_newt`** (P2) | 2D Thumbnail | Missing PNG | *None authentic* | N/A | N/A | N/A | **RETAIN FALLBACK** — Maintain elemental badge & monogram UI. |

---

## 3. Detailed Candidate Analysis

### 3.1. `marsh_leviathan` (P0 Blocker)
- **Gameplay Role**: Standalone Legendary Gacha reward (Water, Tank).
- **Target Specification**: Large aquatic/amphibious reptile/leviathan; 3,000–12,000 tris; rigged with idle/walk/attack/hurt animations; Y-up, facing +Z.
- **Investigation**:
  - Scanned `public/assets/models/beasts/`: 0 candidate models matching amphibious swamp leviathan.
  - Checked local downloads and sibling directories: 0 candidate models.
  - Examined `docs/beast-mesh-prompts.md`: prompt is defined in backlog for external generation/modeling (`Ancient marsh crocodile lunging low...`).
- **Conclusion**: No authentic, species-correct, and properly licensed asset exists. Mapping any existing creature (such as `aurora-wyrm.glb` or `qm-Dino.gltf`) would directly violate Absolute Rule 1.
- **Status**: **BLOCKED — NO LICENSED SPECIES-CORRECT MARSH_LEVIATHAN ASSET AVAILABLE**.

### 3.2. `leviathan_cannon` (P1 Blocker)
- **Gameplay Role**: Terminal evolution target of `tidal_tortoise` (Epic, Water, Ranged).
- **Target Specification**: Xuanwu armored jade tortoise with water cannon integration.
- **Investigation**: No cannon tortoise or Xuanwu model exists in repo.
- **Status**: **BLOCKED — Evolution functions normally; 3D presentation blocked**.

### 3.3. `thunder_monarch` (P1 Blocker)
- **Gameplay Role**: Evolution target of `spark_rodent` (Rare, Lightning, Assassin).
- **Target Specification**: Electric predator / evolved monarch beast.
- **Investigation**: No electric monarch beast asset exists in repo.
- **Status**: **BLOCKED — Evolution functions normally; 3D presentation blocked**.

### 3.4. `tempest_hydra` (Existing File Audit)
- **File**: `public/assets/models/beasts/tempest-hydra.glb` (3,998,772 bytes)
- **Geometry**: 1 mesh, 1 primitive, **49,742 triangles**.
- **Rigging & Animation**: 0 skins, 0 bones, 0 animation clips.
- **Bounding Box**:
  - X: [-0.447m, 0.473m] (width: ~0.92m)
  - Y: [-0.097m, 0.202m] (height: ~0.299m — extremely flat, bottom is underground Y < 0)
  - Z: [-0.813m, 0.000m] (shifted backwards)
- **Orientation**: Rotated 90° on X (`[0.7071, 0, 0, 0.7071]`).
- **Provenance**: Exported via Hunyuan 3D. License file notes: *"Status: Unassigned. This GLB is not used for Hydra Phong Lôi because its mesh composition cannot be separated into validated individual creatures."*
- **Verdict**: **REJECTED**. Per Step 6, the asset is not automatically decimated or modified. It remains unmapped in `beastModelCatalog.ts` and cleanly renders via the 2D thumbnail fallback.

### 3.5. `bog_newt` (P2 Thumbnail)
- **Status**: Absent from `public/assets/beast-thumbnails/bog_newt.png`.
- **Candidate Evaluation**: `cinder_newt.png` exists but represents a different species and element (Fire vs Water). Recoloring or copying it is forbidden by Absolute Rule 1.
- **Verdict**: Retain the existing `BeastThumbnail` fallback (water badge + "KN" monogram) without introducing a fake image.

---

## 4. Economic & Progression Safeguards

- **Gacha Rates & Pools**:
  - Common: 40% (39 eligible species)
  - Rare: 40% (21 eligible species)
  - Epic: 15% (7 eligible species)
  - Legendary: 4% (**0 eligible species** — pool empty)
  - Mythic: 1% (2 eligible species)
  - Pull 90 Hard Pity: 90% Legendary / 10% Mythic. When Legendary is rolled, the fail-closed handler aborts cleanly without deducting Gems or Pity counter.
- **Evolution Pipeline**:
  - All 31 evolution transitions pass regression tests.
  - `bloom_beast -> gaia_titan` transitions to verified 3D model `/assets/models/beasts/gaia-titan.glb`.
  - `tidal_tortoise -> leviathan_cannon` and `spark_rodent -> thunder_monarch` evolve stats, skills, and species ID properly while using 2D presentation fallbacks.
