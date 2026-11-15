# Character Visual Bible — DevNexus (Anima Arena)

Status: PARTIAL — Based on source code inspection; visual reference images not yet captured.

## Purpose
Canonical visual reference for all generated 2D/3D character assets in Anima Arena. Ensures consistency across beast models, thumbnails, UI icons, and runtime rendering.

## Beast Groups & Identity

| Group | Label | Icon | Color | Identity |
|-------|-------|------|-------|----------|
| beast | Linh thú | 🐾 | #4d7c0f | Natural creatures |
| ancient | Cổ đại | 🦖 | #9a3412 | Prehistoric creatures |
| mythic | Thần tộc | 🐉 | #4f46e5 | Legendary mythic beasts |
| arcane | Ma thuật | ✨ | #0e7490 | Arcane magic creatures |
| aberrant | Dị biến | 🌑 | #9f1239 | Void-rift mutated creatures |

## Elements & Color Palette

| Element | Label | Icon | Color | Badge |
|---------|-------|------|-------|-------|
| fire | Hỏa | 🔥 | #f43f5e | HỎA 🔥 |
| water | Thủy | 💧 | #0284c7 | THỦY 💧 |
| nature | Mộc | 🌿 | #16a34a | MỘC 🌿 |
| wind | Phong | 🌪️ | #14b8a6 | PHONG 🌪️ |
| earth | Thổ | 🪨 | #b45309 | THỔ 🪨 |
| ice | Băng | ❄️ | #22d3ee | BĂNG ❄️ |
| lightning | Lôi | ⚡ | #facc15 | LÔI ⚡ |
| light | Quang | ☀️ | #fef9c3 | QUANG ☀️ |
| dark | Ám | 🌑 | #6d28d9 | ÁM 🌑 |

## Roles

| Role | Label | Icon | Color |
|------|-------|------|-------|
| tank | Chống Chịu | 🛡️ | #64748b |
| fighter / attacker | Đấu Sĩ / Tấn Công | ⚔️ | #fb7185 |
| assassin | Sát Thủ | 🗡️ | #be123c |
| ranged | Xạ Thủ | 🏹 | #818cf8 |
| support | Hỗ Trợ | 💚 | #34d399 |
| controller / control | Khống Chế | 🌀 | #c084fc |

## Rarities

| Rarity | Label | Color | Glow | Text |
|--------|-------|-------|------|------|
| Common | Thường | #94a3b8 | rgba(148,163,184,0.4) | #cbd5e1 |
| Rare | Hiếm | #60a5fa | rgba(96,165,250,0.55) | #dbeafe |
| Epic | Sử Thi | #d8b4fe | rgba(216,180,254,0.65) | #f3e8ff |
| Legendary | Huyền Thoại | #f59e0b | rgba(245,158,11,0.8) | #fef3c7 |
| Mythic | Thần Thoại | #e11d48 | rgba(225,29,72,0.85) | #fecdd3 |

## Elemental 3D Color Mapping (threeModelCache.ts)

| Element | Main | Emissive | Light |
|---------|------|----------|-------|
| fire | 0xf43f5e | 0xe11d48 | 0xfda4af |
| water | 0x0284c7 | 0x0369a1 | 0xbae6fd |
| nature | 0x16a34a | 0x15803d | 0x86efac |
| wind | 0x14b8a6 | 0x0d9488 | 0x99f6e4 |
| earth | 0xb45309 | 0x9a3412 | 0xfde68a |
| ice | 0x22d3ee | 0x0891b2 | 0xcffafe |
| lightning | 0xfacc15 | 0xeab308 | 0xfef08a |
| light | 0xfef9c3 | 0xfde68a | 0xffffff |
| dark | 0x6d28d9 | 0x5b21b6 | 0xe9d5ff |

Variant overrides:
- shiny: main 0xfacc15, emissive 0xf59e0b
- corrupted: main 0x9333ea, emissive 0x6b21a8
- celestial: main 0x38bdf8, emissive 0x818cf8
- aberrant: lerp toward 0x9f1239 (0.32 color, 0.4 emissive)

## Beast Model Inventory (3D)

Source: `public/assets/models/beasts/` — 46 .glb + ~35 .gltf. Mapping in `beastModelCatalog.ts`.

Notable assets:
- **gaia-titan.glb** (29MB): 4096×4096 PBR textures ×3 (~28MB total texture), NO animations. **P2 Performance concern** — oversized textures for web delivery.
- **moss-slug.glb** (32MB): largest file, needs optimization check.
- **static-finch.glb** (34MB): largest file, needs optimization check.
- **qilin.glb** (7.5MB): 2048×2048 texture, 1 "Walk" animation (81 channels, 974 keyframes, 1s).
- **tree.glb** (2.35KB): 68 vertices, no textures — minimal prop.

Model reuse pattern: evolution stages reuse parent model with scale (0.75x → 1.0x → 1.35x). Multiple species share same GLB (e.g. dawn-lion.glb used for dawn_cub, dawn_lion, solar_lion_king).

## 2D Thumbnail Inventory

Source: `public/assets/beast-thumbnails/` — PNG thumbnails for each beast. Need inventory population.

## Art Direction

- Stylized, cute-to-fierce creature designs (Beast Group: Cute → Dũng mãnh)
- Elemental color coding applied via material tint + emissive in Three.js
- Aura ring (flat RingGeometry, flush with ground) per beast
- No detached floating geometry (horns/crowns removed) — progression shown via scale and emissive
- Growth scale by stage/level: stage1+level≤2 = 0.72, stage2+level≥6 = 1.08, stage3+level≥16 = 1.28, else 0.92

## Animation States (BeastAnimState)

idle, walk, attack, hurt, death. Clips matched by name patterns in `threeModelCache.ts:findMatchingClip`.

## Consistency Rules

- 2D thumbnails and 3D models must represent the same beast (same silhouette, colors, accessories)
- Same body proportions, eye style, face structure, palette across 2D/3D
- Elemental color must match ELEMENT_CONFIG and threeModelCache ELEMENT_3D_COLORS
- Rarity must match RARITY_CONFIG glow/color
- No independently generated versions with unrelated proportions/colors

## Reference Images Required (per beast)
- Front view, Side view, Back view, Three-quarter view
- Neutral expression + important emotional expressions

## Next
Populate ASSET_INVENTORY.md with per-asset metadata. Capture runtime screenshots of beast models in Anima Arena. Run glTF-Validator on all 81 model files.