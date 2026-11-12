# Phase 5C — Creature Art & 3D Production Specification

## Document Overview
- **Project**: Anima Arena / Đấu Trường Thú
- **Scope**: Production-ready Art & 3D Technical Specification for missing and blocked creatures identified across Phases 4A–5B.
- **Audience**: 3D Character Artists, Concept Artists, Riggers, Animators, and Technical Artists.
- **Rule**: STRICT SPECIFICATION ONLY. No fake placeholders, no code drift, no gameplay or economy modifications.

---

## 1. Global Art Direction

### 1.1. Core Aesthetic: Stylized-Realistic Fantasy Combat
Anima Arena features a stylized-realistic Eastern/Global mythical fantasy aesthetic. Creatures are living combatants designed with:
- **Clean Silhouette Readability**: Immediately identifiable at 32px (turn timeline / HUD queue), 64px (formation grid), 180px (Codex inspector), and 480px (hero detail view).
- **Species-Accurate Anatomy**: Grounded physiological structure with strong weight, muscle, and bone articulation rather than bloated cartoon proportions or generic plastic toys.
- **Natural Surface Texturing**: Matte PBR finish with organic micro-textures (scales, bark, fur, carapace plates, polished jade armor) rather than wet or hyper-glossy synthetic shaders.
- **Restrained Elemental Glow**: Emissive accents are focused strictly in sensory or energy-channeling areas (eyes, horns, rune inlays, core conduits, spine ridges). Do not turn creatures into uniform neon light bulbs.

### 1.2. Framing & Stance
- **Grounded Balance**: Center of mass must rest firmly over ground plane ($Y = 0$). Creatures must not float or clip into the arena floor.
- **Ready Combat Posture**: Three-quarter forward-facing stance ($+Z$ forward, $Y$-up), coiled with ready tension for attack anticipation and hit reaction.

---

## 2. Global 3D Technical Contract

| Parameter | Specification Requirement | Notes |
| :--- | :--- | :--- |
| **File Format** | **Binary GLTF (`.glb`)** (GLTF v2.0) | Single self-contained binary file. |
| **Polygon Budget** | **3,000 – 12,000 triangles** (Tri-mesh) | Mythic/Legendary hero models may justify up to 15,000 max. |
| **Coordinate System** | **Right-handed, $Y$-up, Creature Facing $+Z$** | Consistent with Three.js engine camera framing. |
| **Pivot & Origin** | **Ground plane $Y = 0$, Centered on $(X=0, Z=0)$** | Ground contacts must touch $Y=0$ without negative $Y$ submergence. |
| **Bounding Box** | Proportional to archetype ($1.2\text{m} - 2.5\text{m}$ height/length) | Normalized for in-engine camera auto-fit. |
| **Mesh Composition** | **Single continuous skinned mesh** (or unified hierarchy) | Zero loose floating geometry, zero interior hidden triangles. |
| **Material Type** | **PBR Metallic-Roughness (`MeshStandardMaterial`)** | Maximum 1 primary material per creature (2 for composite hero). |
| **Textures** | Embedded WebP or 8-bit PNG textures: 1024×1024 max | Channels: BaseColor, MetallicRoughness, Normal (OpenGL), Emissive. |

---

## 3. Global Rigging & Animation Contract

### 3.1. Skeletal Rigging Standards
- **Hierarchical Bone Structure**: Root at $(0,0,0)$ $\rightarrow$ `pelvis` / `hips` $\rightarrow$ `spine` chain $\rightarrow$ `chest` $\rightarrow$ `neck` $\rightarrow$ `head`.
- **Limb Chains**: Symmetrical `IK`/`FK` compatible joint chains with proper twist bones.
- **Skinning**: Maximum 4 bone influences per vertex. Zero unweighted vertices. Clean skin weights avoiding mesh tearing or interpenetration during extreme poses.

### 3.2. Mandatory Core Animation Clips
Every production combat creature must include the following 5 named clips:
1. `Idle`: Loopable, 30–60 frames (1.0–2.0s). Subtle natural breathing, weight shifting, tail/ear motion, elemental pulse.
2. `Walk` or `Run`: Loopable, 24–36 frames (0.8–1.2s). Ground-contact cadence conveying mass and archetype agility.
3. `Attack`: 24–40 frames. Distinct 3-phase cadence: **Anticipation (35%) $\rightarrow$ Strike Release (15%) $\rightarrow$ Recovery (50%)**.
4. `HitReact` (Hurt): 12–18 frames. Immediate violent recoil on frame 1–3, directional flinch, fast recovery back to combat stance.
5. `Death` (Faint): 30–45 frames. Loss of balance, heavy ground collapse, settling into motionless pose on floor $Y=0$.

---

## 4. P0 Specification: `marsh_leviathan`

### 4.1. Species Identity & Lore
- **Species ID**: `marsh_leviathan`
- **Display Name**: Thủy Tể Đầm ("Sovereign of the Sunken Marsh")
- **Title**: Trùm tộc Đầm ("Marsh Tribe Chieftain")
- **Rarity**: **Legendary** | **Element**: Water | **Role**: Tank
- **Stage**: Standalone Stage 3 Mythic-tier beast | **Season**: Marsh
- **Passive Trait**: `marsh_crown` ("Vương Miện Rêu" — Massive ancient moss crown shielding all allies from harm).
- **Core Skills**:
  1. `tide_shoulder` ("Húc Triều"): Heavy armored shoulder ram.
  2. `reed_taunt` ("Hống Sậy"): Primal territorial bellow drawing enemy aggro.
  3. `mangrove_wall` ("Tường Đước"): Spawns impenetrable mangrove root barrier.
- **P0 Economy Impact**: Direct unlock requirement for the Legendary Gacha banner pool.

### 4.2. Visual Direction & Silhouette
- **Core Fantasy**: Ancient prehistoric swamp titan; amphibious apex predator embodying deep bog waters and ancient mangrove groves.
- **Silhouette**: Low-slung, heavily armored quadruped crocodilian-leviathan morphology. Broad shoulder mantle, armored dorsal scutes covered in petrified bog-oak and mangrove root ridges, massive tooth-lined maw, thick braced clawed legs, and a heavy, flattened propelling tail.
- **Scale & Presence**: Broad and imposing ($2.2\text{m}$ length, $1.1\text{m}$ shoulder width), conveying immovability and devastating crushing power.

### 4.3. Colors & Materials
- **Primary**: Deep brackish peat-green (`#21382A`) and dark bog-silt grey (`#2B302D`).
- **Secondary**: Weathered mangrove bark brown (`#4A3728`) on dorsal plates and horn crests.
- **Accent**: Living emerald bog-moss (`#4E7837`) and swamp lily jade accents.
- **Emissive / Glow**: Deep bioluminescent swamp teal (`#1FE5B6`) glowing subtly through gill slits, eye sockets, and dorsal plate fissures.
- **Eye Color**: Cold predatory amber-gold with vertical slit pupil.
- **Surfaces**: Heavy rough crocodilian scales, petrified wood scutes, wet mud specular sheen.

### 4.4. 3D Modeling & Rigging
- **Geometry Budget**: 8,000 – 11,000 triangles.
- **Rig Hierarchy**:
  - `root` $\rightarrow$ `hips` $\rightarrow$ `spine_01..03` $\rightarrow$ `chest` $\rightarrow$ `neck_01..02` $\rightarrow$ `head` $\rightarrow$ `jaw_lower`.
  - `arm_L/R_clavicle` $\rightarrow$ `shoulder` $\rightarrow$ `elbow` $\rightarrow$ `wrist` $\rightarrow$ `digits`.
  - `leg_L/R_hip` $\rightarrow$ `knee` $\rightarrow$ `ankle` $\rightarrow$ `foot` $\rightarrow$ `digits`.
  - `tail_01..05` (5-bone chain for organic fluid whip/propulsion).
  - `moss_crest_L/R` (secondary bone chain for organic bounce).

### 4.5. Animation Requirements
- `Idle`: Heavy abdominal breathing, slight jaw parting releasing water vapor, gentle tail sway.
- `Walk`: Lumbering low-center crocodilian sprawl walk, ground-thudding weight.
- `Attack` (`tide_shoulder`): Low rear coil, explosive forward lunging shoulder crash with water splash follow-through.
- `HitReact`: Head jerks back and sideways, armored dorsal scutes brace, feet dig into soil.
- `Death`: Heavy head crash forward onto sand, tail curls slowly limp, bioluminescence dims.

### 4.6. AI Generation Prompts
#### A. Concept Art Prompt
> `Front three-quarter view of a Legendary swamp leviathan creature called Marsh Leviathan, ancient armored crocodilian apex predator covered in living petrified mangrove bark and lush green moss scutes, broad muscular shoulders, low heavy stance on four clawed legs, massive closed jaws with protruding ivory teeth, thick flattened rudder tail, brackish peat green and dark bog slate scales, subtle teal bioluminescent glow seeping through shell cracks, fantasy creature art, clean neutral lighting, studio character render, masterpiece, high detail.`

#### B. 3D Model Prompt
> `Single game-ready 3D creature model of an ancient marsh leviathan reptile, stylized realistic RPG creature, heavily armored crocodilian anatomy with mangrove moss dorsal plates, broad shoulders, four grounded muscular legs, thick flattened tail, single continuous low-poly mesh, clean quad-dominant topology, PBR materials, matte rough scales and wood bark textures, Y-up, facing +Z, grounded at Y=0, no background, no pedestal, no rider, no text.`

#### C. Negative Prompt
> `Avoid: generic turtle, sea serpent, eastern dragon, fish fins, wings, humanoid traits, cute cartoon face, shiny plastic gloss, neon saturation, floating armor, detached meshes, multiple creatures, extra legs, pedestal, plinth, text, watermark, signature.`

### 4.7. Acceptance Checklist
- [ ] Visual silhouette conveys Legendary tank tier and swamp apex identity.
- [ ] Completely distinct from `aqua_turtle` and `tidal_tortoise`.
- [ ] Model loads cleanly in Three.js renderer under 11,000 triangles.
- [ ] Pivot sits firmly on floor $Y=0$ with no underwater submergence.
- [ ] Rig contains 5-bone tail and animated lower jaw.

---

## 5. P1 Specification: `leviathan_cannon`

### 5.1. Species Identity & Evolution Line
- **Species ID**: `leviathan_cannon`
- **Display Name**: Huyền Vũ Thần Pháo ("Black Tortoise Divine Cannon")
- **Title**: Bắc Phương Huyền Vũ ("Xuanwu of the North")
- **Lineage**:
  $$\text{aqua\_turtle (Lv.1)} \xrightarrow{\text{Lv.16}} \text{tidal\_tortoise (Lv.16)} \xrightarrow{\text{Lv.36}} \text{leviathan\_cannon (Lv.36)}$$
- **Rarity**: **Epic** | **Element**: Water | **Role**: Ranged (Backline Artillery)
- **Passive Trait**: `black_tortoise_aegis` ("Huyền Vũ Thần Giáp" — Bastion shell with forward artillery mount; backline ranged bombardment).
- **Core Skills**:
  1. `water_pulse` ("Mạch Nước Xung Kích"): High-velocity concussive water ball.
  2. `ice_beam` ("Huyền Vũ Xuyên Lưu"): Sub-zero glacial beam (45% freeze).
  3. `hydro_cannon` ("Huyền Vũ Thần Uy Đại Pháo"): Maximum artillery siege blast penetrating enemy vanguard.

### 5.2. Visual Evolution & Progression Language
- **What Must Remain Consistent**:
  - Tortoise morphology: domed protective carapace, heavy plated four-legged stance, short tail.
  - Elemental palette: coastal/celestial water blues, jade greens, and polished pearl-shell white.
- **What Must Visibly Evolve**:
  - **Base (`aqua_turtle`)**: Small cute soft-shelled turtle with simple water jet orifices.
  - **Intermediate (`tidal_tortoise`)**: Rugged oceanic sea turtle with tidal crests and wing-like flipper ears.
  - **Terminal (`leviathan_cannon`)**: Massive mythical Xuanwu siege fortress. The domed carapace is reinforced with ancient jade and dark meteorite iron plates, featuring an integrated twin or central heavy bronze-carved hydraulic cannon assembly rising directly from the spinal shell ridge. A stylised spirit serpent motif or coiled serpent body is sculpted into the shell rim.

### 5.3. Colors & Materials
- **Primary**: Deep oceanic navy (`#1B314B`) and imperial jade green (`#2D6A4F`).
- **Secondary**: Northern basalt black iron (`#1E222A`) for reinforced cannon barrel and armor brackets.
- **Accent**: Polished gold trim (`#D4AF37`) and celestial white pearl underbelly.
- **Glow**: Piercing cyan glacial energy (`#00F0FF`) inside the cannon bore and runic shell engravings.
- **Materials**: Hard chiseled stone carapace, cold wrought iron, iridescent pearl belly.

### 5.4. 3D Modeling & Rigging
- **Geometry Budget**: 7,000 – 10,000 triangles.
- **Rig Hierarchy**:
  - `root` $\rightarrow$ `pelvis` $\rightarrow$ `spine` $\rightarrow$ `shell_main`.
  - `cannon_base` $\rightarrow$ `cannon_pitch` (articulated elevation angle for aiming) $\rightarrow$ `cannon_recoil` (sliding barrel bone for firing recoil).
  - `neck_01..03` $\rightarrow$ `head` $\rightarrow$ `jaw`.
  - 4 sturdy limb chains with broad clawed foot pads.

### 5.5. Animation Requirements
- `Idle`: Heavy stable breath, cannon barrel vents occasional cyan mist, subtle shell recoil dampener test.
- `Walk`: Deliberate, mechanical siege crawl; claws firmly gripping the earth.
- `Attack` (`hydro_cannon`):
  1. *Anticipation*: Head pulls back, four legs brace forward, shell cannon elevates 15°, cyan energy vacuum effect at muzzle.
  2. *Release*: Massive concussive blast with violent backward barrel slide recoil, shockwave ring.
  3. *Recovery*: Heavy mechanical steam vent, cannon slides back to battery.
- `HitReact`: Shell hunkers down, head tucks partially into carapace rim, cannon dips.
- `Death`: Legs buckle, heavy belly slams into dirt, cannon barrel cracks and ceases glowing.

### 5.6. AI Generation Prompts
#### A. Concept Art Prompt
> `Epic fantasy creature concept of Leviathan Cannon, final stage evolved Xuanwu divine water turtle, colossal armored jade and dark iron carapace mounted with twin ancient bronze hydraulic siege cannons, sturdy stone clawed legs braced for heavy recoil, wise mythical turtle dragon head, cyan glowing runic carvings, highly detailed armor plating, backline artillery guardian, clean character sheet, stylized realism, three-quarter view, high resolution.`

#### B. 3D Model Prompt
> `Game-ready 3D model of an evolved mythical Xuanwu turtle cannon, armored domed jade shell with functional heavy hydraulic water cannon mounted on top, four heavy grounded legs, single continuous low-poly mesh, clean topology, PBR textures with weathered bronze, jade stone, and iron materials, Y-up, +Z forward, centered at origin, no floating parts, no disconnected meshes, no background.`

#### C. Negative Prompt
> `Avoid: flimsy soft turtle, modern high-tech laser tank, wheels, plastic toy, human hands, cartoon eyes, broken floating geometry, extra limbs, anime girl rider, text, watermark, signature.`

---

## 6. P1 Specification: `thunder_monarch`

### 6.1. Species Identity & Evolution Line
- **Species ID**: `thunder_monarch`
- **Display Name**: Lôi Đình Cuồng Thú ("Thunderous Monarch Beast")
- **Title**: Thiên Phạt Chi Lôi ("Lightning of Divine Wrath")
- **Lineage**:
  $$\text{spark\_rodent (Lv.1)} \xrightarrow{\text{Lv.30}} \text{thunder_monarch (Lv.30)}$$
- **Rarity**: **Rare** | **Element**: Lightning | **Role**: Assassin
- **Passive Trait**: `lightning_rod` ("Lôi Đình Tụ Khí" — Continuously accumulates +6% SPD per turn up to +30%).
- **Core Skills**:
  1. `spark_strike` ("Lôi Kích Bạo Liệt"): High-voltage electrified claw blow.
  2. `plasma_field` ("Lưới Điện Plasma"): Plasma grid causing stun and boosting self ATK by 30%.
  3. `thunder_judgment` ("Thiên Lôi Phán Quyết"): Calls divine thunderbolt from the ninth clouds to annihilate targets.

### 6.2. Visual Evolution & Progression Language
- **What Must Remain Consistent**:
  - Lightning rod morphology: rodent/feline agility, cheek energy sacs, lightning bolt tail shape.
  - Core element color: electric amber-gold and high-voltage storm purple.
- **What Must Visibly Evolve**:
  - **Base (`spark_rodent`)**: Small, chubby, fragile lightning mouse with cheek pouches and short hops.
  - **Terminal (`thunder_monarch`)**: Lean, muscular, bipedal/quadrupedal hybrid beast (reminiscent of a ferocious lightning lynx/raiju monarch). Slender predatory frame, jagged storm-spike fur mane along spine, razor-sharp obsidian conductive claws, and an elongated segmented tail that functions as a heavy lightning rod grounding coil.

### 6.3. Colors & Materials
- **Primary**: Deep storm-cloud charcoal (`#23242A`) and wild electric gold (`#FFC300`).
- **Secondary**: Pure lightning violet (`#7928CA`) on fur tips and ear crests.
- **Accent**: High-frequency electric white-blue (`#D4F1F9`).
- **Glow**: Intense electric pulse along cheek conduits, spine spikes, and tail tip.
- **Materials**: Short sleek predator fur, glossy conductive keratin claws, crackling energy discharge.

### 6.4. 3D Modeling & Rigging
- **Geometry Budget**: 6,000 – 9,000 triangles.
- **Rig Hierarchy**:
  - `root` $\rightarrow$ `hips` $\rightarrow$ `spine_01..03` $\rightarrow$ `chest` $\rightarrow$ `neck` $\rightarrow$ `head` $\rightarrow$ `ears_L/R`.
  - Limbs configured for hyper-fast feline/predatory crouching and lunging.
  - `tail_01..06` (6-bone segmented chain for dynamic whip, coil, and lightning rod ground impalement).

### 6.5. Animation Requirements
- `Idle`: Tense predatory crouch, tail tip twitching with electrostatic discharge, ears flicking to storm sounds.
- `Run`: Blistering fast sprint, body staying close to ground plane, leaving electric spark footsteps.
- `Attack` (`thunder_judgment`):
  1. *Anticipation*: Coils onto rear haunches, claws raised, tail plants into ground, eyes glow pure white.
  2. *Release*: Leaps forward in a flash of lightning, dual claw downward slash, tail slams earth releasing radial plasma ring.
  3. *Recovery*: Spring-loaded backflip landing back into low ready crouch.
- `HitReact`: Quick evasive twist backwards, electricity momentarily flickers out.
- `Death`: Collapses sideways with limbs twitching as residual spark fades away.

### 6.6. AI Generation Prompts
#### A. Concept Art Prompt
> `Dynamic concept art of Thunder Monarch, evolved thunder predator beast, sleek muscular feline-rodent assassin morphology, jagged charcoal and electric gold fur with purple lightning tips, razor sharp obsidian claws, long segmented lightning-rod tail crackling with plasma, fierce predatory face with glowing cyan-white eyes, intense electric aura, agile battle stance, stylized realism, clean backdrop, character design masterpiece.`

#### B. 3D Model Prompt
> `Low-poly game-ready 3D model of a mythical thunder beast assassin, sleek predatory rodent-feline anatomy, jagged spiky fur mane, long conductive tail, single continuous mesh, clean quad topology, PBR materials with matte fur and emissive lightning conduits, Y-up, +Z forward, grounded at Y=0, animation-ready rig layout, no background, no text.`

#### C. Negative Prompt
> `Avoid: fat cartoon mouse, cute chibi mascot, pokemon clone, wings, robotic cybernetic implants, human clothing, bloated mesh, broken textures, multiple heads, pedestal, watermark.`

---

## 7. P1/P2 Specification: `tempest_hydra`

### 7.1. Species Identity & Status
- **Species ID**: `tempest_hydra`
- **Display Name**: Hydra Phong Lôi ("Storm-Wind Hydra")
- **Title**: Trùm tộc Sấm ("Storm Tribe Chieftain")
- **Rarity**: **Mythic** | **Element**: Lightning | **Role**: Controller
- **Stage**: Standalone Stage 3 Mythic Sovereign | **Season**: Storm
- **Current Technical Status**: `tempest-hydra.glb` is **REJECTED** due to 49.7k unrigged triangles, fused geometry, and flat subterranean bounds. Requires complete replacement.
- **Passive Trait**: `hydra_heads` ("Ba Đầu Sét" — Multi-head tracking and tempest gale winds).
- **Core Skills**:
  1. `head_zap` ("Nọc Tia"): Lightning venom bite.
  2. `triple_brand` ("Ba Ấn"): Triple storm marks applied to enemies.
  3. `tempest_crown` ("Vương Miện Bão"): Full storm crown multi-target electric burst (35% stun).

### 7.2. Visual Direction & Silhouette
- **Core Fantasy**: Ancient four-headed draconic storm hydra; a single terrifying primordial tempest beast commanding squalls, wind shears, and chain lightning.
- **Silhouette**: One massive, quadrupedal draconic body with a broad muscular shoulder base. From the shoulder girdle rise **four distinct, serpentine necks arranged in a majestic fan**, each terminating in a fierce draconic horned head. Four grounded muscular dragon legs with heavy talons, and a long twin-keeled reptilian tail.
- **Distinction Rule**: Must clearly be **ONE SINGLE COHERENT BEAST**, not a cluster of disconnected snakes or fused corpses.

### 7.3. Colors & Materials
- **Primary**: Deep storm-grey slate (`#1C202A`) and tempest storm blue (`#24406B`).
- **Secondary**: Pale electric silver (`#C0CBD8`) along throat scales and underbelly.
- **Accent**: High-voltage storm purple (`#8A2BE2`).
- **Glow**: Piercing blue-white lightning (`#00FFFF`) inside all 8 eyes, throat membranes, and horn tips.
- **Materials**: Glossy serpent scales, hard iridescent draconic horn keratin, crackling lightning emission.

### 7.4. 3D Modeling & Rigging
- **Geometry Budget**: 9,000 – 13,000 triangles (Approved hero budget for 4-head Mythic).
- **Rig Hierarchy**:
  - `root` $\rightarrow$ `hips` $\rightarrow$ `spine` $\rightarrow$ `shoulder_girdle`.
  - **4 Neck/Head Chains (Independently Articulated)**:
    - `neck_A_01..04` $\rightarrow$ `head_A` $\rightarrow$ `jaw_A`.
    - `neck_B_01..04` $\rightarrow$ `head_B` $\rightarrow$ `jaw_B`.
    - `neck_C_01..04` $\rightarrow$ `head_C` $\rightarrow$ `jaw_C`.
    - `neck_D_01..04` $\rightarrow$ `head_D` $\rightarrow$ `jaw_D`.
  - 4 heavy dragon leg chains.
  - `tail_01..06`.

### 7.5. Animation Requirements
- `Idle`: Mesmerizing serpentine idle; the four heads track asynchronously in different directions, jaws snapping and hissing with electrical sparks.
- `Walk`: Terrifying rhythmic quadruped crawl, necks undulating smoothly with gait.
- `Attack` (`tempest_crown`):
  1. *Anticipation*: All four necks flare outwards in an intimidating cobra-like fan, rearing up, lightning gathering at throat junctions.
  2. *Release*: All four heads lunge forward simultaneously, biting and discharging an explosive storm tempest.
  3. *Recovery*: Heads weave back in staggered serpentine arcs to defensive stance.
- `HitReact`: Outer heads flinch outwards, central heads recoil in rage, sparks flare violently.
- `Death`: Necks lose muscle tone sequentially, slumping to the ground one by one, lightning fades.

### 7.6. AI Generation Prompts
#### A. Concept Art Prompt
> `Masterpiece character concept of a Mythic Storm Hydra, single dragon-bodied beast with four distinct serpentine necks rising from one wide muscular shoulder girdle, each head crowned with storm horns and glowing blue-white eyes, quadrupedal dragon body with four heavy clawed feet firmly on the ground, slate blue and storm gray reptilian scales with electric purple accents, crackling lightning aura between horns, fierce and majestic fantasy monster, clean background, full body three-quarter view, high detail.`

#### B. 3D Model Prompt
> `Low-poly game-ready 3D model of a four-headed dragon hydra, single coherent quadruped body with four separate articulated serpentine necks and heads, four grounded legs, single continuous mesh, clean quad topology, under 13000 triangles, PBR materials with matte scales and emissive lightning horns, Y-up, +Z forward, grounded at Y=0, no floating heads, no disconnected meshes, no background.`

#### C. Negative Prompt
> `Avoid: five heads, three heads, two heads, fused blob, pile of snakes, separate animals, missing legs, wings, human face, flat 2D cardboard silhouette, broken underground bounds, untextured mesh, pedestal, watermark.`

---

## 8. P2 Specification: `bog_newt` (2D Thumbnail Only)

### 8.1. Species Identity
- **Species ID**: `bog_newt`
- **Display Name**: Kỳ Nhông Bùn ("Mud Newt")
- **Title**: Thở Bùn ("Mud Breather")
- **Rarity**: **Common** | **Element**: Water | **Role**: Controller
- **Stage**: Standalone Stage 1 | **Presentation Policy**: **2D_SUFFICIENT**
- **Passive Trait**: `bog_breath` ("Hơi Bùn" — Mud breath slowing down combat tempo).

### 8.2. 2D Thumbnail Production Contract
- **Canvas Size**: **256 × 256 pixels** (1:1 Square).
- **Format**: PNG with 8-bit Alpha Transparency (lossless RGBA).
- **File Name**: `public/assets/beast-thumbnails/bog_newt.png`.
- **Subject Framing**:
  - Full-body profile or three-quarter darting pose filling approximately 80% of canvas diameter.
  - Head facing towards the left/viewer (consistent with Anima Arena roster convention).
- **Visual Description**:
  - A low-slung, agile mud salamander/newt with frilled external gills behind the broad head.
  - Silt-brown skin (`#4A3B2C`) with moss-green spots (`#3F5E36`) and a pale beige belly.
  - Bright glossy obsidian bead eyes.
  - Small water droplet/mud splash accents around its feet.
- **Lighting & Contrast**: Warm top-left key lighting, dark soft rim light to ensure separation against dark UI backgrounds (`#121820`).

### 8.3. AI Generation Prompt (Thumbnail)
> `High resolution game icon thumbnail of a cute yet fierce mud newt amphibian creature, darting low posture, frilled external gills behind broad head, silt-brown and mossy green spotted skin, glossy black bead eyes, subtle water mud splash accents, clean dark fantasy RPG art style, isolated on transparent background, centered composition, high contrast, 256x256 icon design, no text, no frame.`

---

## 9. Asset Submission Checklist

Before any candidate asset is committed to `public/assets/models/beasts/`:
1. [ ] **Format**: File is a valid self-contained `.glb`.
2. [ ] **File Size**: Less than 12MB.
3. [ ] **Geometry**: Triangle count within designated budget (3k–12k; up to 15k for Mythic Hydra).
4. [ ] **Orientation**: $Y$-up, $+Z$ forward, pivot at ground $Y=0$.
5. [ ] **Materials**: Standard PBR materials without custom uncompiled engine shaders.
6. [ ] **Animation**: Contains at least `Idle`, `Attack`, `HitReact`, and `Death` clips.
7. [ ] **License**: Documented in `<species-kebab-case>-license.txt` confirming commercial use and modification rights.
8. [ ] **Validation Script**: Passes Three.js loader check without browser console warnings or WebGL errors.

---

## 10. Integration Workflow for Phase 6

Once a valid asset is placed on disk:
1. Copy model to `public/assets/models/beasts/<species>.glb`.
2. Add license to `public/assets/models/beasts/<species>-license.txt`.
3. Add entry in `src/features/anima-arena/services/beastModelCatalog.ts`.
4. Update `species-model-matrix.json` and `species-presentation-matrix.json`.
5. Run automated test suite: `npx vitest run gacha-contract.test.ts presentation-qa.test.ts`.
6. Verify Gacha pool automatically promotes species and unlocks Legendary banner without manual code surgery.
