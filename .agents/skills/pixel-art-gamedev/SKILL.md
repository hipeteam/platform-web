---
name: pixel-art-gamedev
description: Production-grade 2D Game Development & Pixel Art engineering for top-down arena games, Phaser 3, WebGL/Canvas rendering, sprite sheets, hitboxes, combat math, and asset pipelines. Use when developing, reviewing, or designing 2D gameplay, sprites, animations, tiles, VFX, or game systems for Faction Survival Warfare and Anima Arena.
license: MIT
---

# 2D Game Development & Pixel Art Engineering Guide

Comprehensive playbook for designing, programming, and polishing 2D Top-Down Arena Games (e.g., *Faction Survival Warfare*, *Anima Arena*) using **Phaser 3**, **Canvas/WebGL**, and **Pixel Art**.

---

## 1. Pixel Art Fundamentals & Rendering Rules

### Native 1x Resolution & Integer Scaling
- **Never interpolate down**: Always design and import pixel art at **1x native scale** (e.g., 24×24, 32×32, 48×48).
- **Nearest-Neighbor Filtering**: All textures in Phaser/Canvas must use `Phaser.Textures.FilterMode.NEAREST` or CSS `image-rendering: pixelated; image-rendering: crisp-edges;`.
- **Subpixel Artifact Prevention**: Snap sprite coordinates to whole integer pixels (`Math.round(x)`, `Math.round(y)`) or enable `roundPixels: true` in the Phaser game config to avoid blurriness or shimmering during camera movement.
- **Bleed & Alpha Edge Fix**: Add 1px transparent padding between frames in sprite sheets to prevent texture bleeding from neighboring frames when scaling or mipmapping.

### Palette & Color Discipline
- Restrict character and item colors to coherent palettes (e.g., Dawnbringer 32, Pico-8, or Endesga 32).
- Use distinct outline contrast (dark outline for characters and interactive objects; soft/no outline for background floor tiles) so gameplay elements immediately pop against the ground.

---

## 2. Sprite Sheet & Animation Architecture

### Frame Pacing & Uniform Dimensions
- Every character spritesheet must have consistent frame sizes (e.g., 24×24, 32×32, or 48×48) across all directions and animations.
- **Standard Frame Rates**:
  - `IDLE`: 4–6 frames @ 6–8 FPS (breathing, subtle weapon bob).
  - `WALK / RUN`: 6–8 frames @ 10–12 FPS (contact, down, pass, up foot steps).
  - `ATTACK / SLASH`: 4–6 frames @ 14–16 FPS (1 anticipation frame, 1 fast active strike frame with exaggerated smear/arc, 2 recovery frames).
  - `HURT / KNOCKBACK`: 2–3 frames @ 10 FPS (flinch back, white flash overlay).
  - `DOWNED / DEATH`: 4–6 frames @ 8 FPS (collapse, settle on ground).

### Anchor Points (Pivot)
- Standardize the origin/pivot point for all humanoid and monster sprites at the **feet center**: `origin = (0.5, 0.9)`.
- This ensures:
  1. Position `(x, y)` corresponds to where the character touches the ground.
  2. Swapping animations (Idle → Slash → Run) does not cause the sprite to jitter or teleport.
  3. Depth sorting (`depth = y`) automatically layers objects correctly.

---

## 3. Depth Sorting (Y-Sorting / 2.5D Layering)

In 2D top-down perspective, entities lower on the screen (larger Y) must render in front of entities higher up (smaller Y):
```typescript
// Update depth every frame for dynamic entities
sprite.setDepth(sprite.y);
```
- **Static Map Layers**:
  - `Layer 0 (depth -1000)`: Floor, grass, paths, dirt.
  - `Layer 1 (depth -500)`: Floor decals, blood stains, ground markers.
  - `Layer 2 (depth = Y)`: Characters, monsters, trees, barricades, dynamic traps.
  - `Layer 3 (depth +5000)`: Projectiles, weapon slashes, floating combat numbers.
  - `Layer 4 (depth +10000)`: Overhead foliage (canopy hiding players), roofs, UI/HUD.

---

## 4. 2D Combat Math & Hitbox Geometry

### 360° Mouse Aiming & 8-Direction Movement
- Decouple movement direction from aim direction:
  - **Movement**: 8-way WASD/Arrow keys normalized diagonally by `1 / √2 ≈ 0.7071`.
  - **Aim**: 360° cursor angle `θ = Math.atan2(pointerY - playerY, pointerX - playerX)`.
  - **Sprite Facing**: Flip X (`setFlipX(true)`) when mouse is to the left of the player (`cos(θ) < 0`).

### Cone / Sector Melee Hitbox
Melee attacks hit all enemies inside an angular cone:
```typescript
function isTargetInMeleeSector(
  attackerX: number,
  attackerY: number,
  aimAngleRad: number,
  targetX: number,
  targetY: number,
  rangePx = 64,
  halfSectorAngleRad = (55 * Math.PI) / 180 // 110° total cone
): boolean {
  const dx = targetX - attackerX;
  const dy = targetY - attackerY;
  const distSq = dx * dx + dy * dy;
  if (distSq > rangePx * rangePx) return false;

  const angleToTarget = Math.atan2(dy, dx);
  let diff = Math.abs(angleToTarget - aimAngleRad);
  while (diff > Math.PI) diff = Math.abs(diff - 2 * Math.PI);

  return diff <= halfSectorAngleRad;
}
```

### Raycast & Projectile Collision
- Circle-to-Circle or Circle-to-AABB collision for fast, predictable checks.
- Prevent bullet tunneling through walls at high speeds: clamp projectile step size to less than half the obstacle collider radius.

---

## 5. "Game Juice" & Visual Feedback

1. **Floating Combat Text (FCT)**:
   - Damage dealt: Orange/Red numbers drifting upwards and fading (`y -= 30`, `alpha: 0`).
   - Critical strikes: Yellow/Gold, 1.3× scale, slight bounce.
   - Healing: Emerald green with `+` prefix.
2. **Hit Stop (Frame Freeze)**:
   - Pause animations for 30–60ms upon landing a heavy hit or finishing blow to give tactile weight to combat.
3. **Screen Shake**:
   - Mild rumble (intensity `0.005`, duration `100ms`) on player damage.
   - Heavy rumble (intensity `0.015`, duration `250ms`) on bomb explosions or base collapse.
4. **Directional Slash VFX**:
   - Rotate the slash particle/spritesheet to match `aimAngleRad`.

---

## 6. Pre-Match Armory & Tactical Loadout

- Support 3 customizable hotkey slots (`[1]`, `[2]`, `[3]`) equipped before entering the arena.
- Consumable items: Emergency Healing Potion, Purifying Antidote.
- Tactical items: Hidden Spike Trap, Siege Fortification Repair Kit, High-Explosive Grenade.
- Post-match gold rewards: Win (+250🪙), Loss (+100🪙), subsidy claims (+500🪙).
