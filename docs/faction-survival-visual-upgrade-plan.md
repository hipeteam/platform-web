# Faction Survival Warfare - Visual Upgrade Plan

This is a staged plan based on the live offline-practice inspection and current Phaser scene/assets. It is not an implementation change.

## Before -> target

| Area | Current | Target |
|---|---|---|
| Character | Class sprites and team rings, but incomplete combat states and crowded labels. | Readable class/faction silhouettes with consistent feet anchoring and distinct movement, cast, hit, and death beats. |
| Map | Three colored regions, geometric central arena, static trees/ruins, keeps, and a minimap. | One connected tactical space where paths, cover, blockers, spawn, and objective clearly reinforce the existing flag-and-gate match. |
| Combat | Attack events, slash effects, floating text, and simple pursuit bots. | Attacks have anticipation, contact, hit reaction, and recovery; every target can be read through the effect. |
| Skills | A small exposed roster with a few generic or reused effects. | Each skill has a unique cast-to-impact language and consistent cooldown/ready feedback. |
| HUD | Score/time, mini-map, bottom player HUD, event banner, and page-level controls. | A compact, prioritized HUD for health, objective, skill readiness, and threat information. |
| Feedback | Brief slash/explosion/shockwave sprites and floating text. | Layered but restrained motion, hit-stop/camera response where appropriate, and audio cues with accessible text equivalents. |

## P0 - Prototype blockers

1. **Traversal first:** use the same blocker geometry for player movement, bot movement, rendering, and attack range. Make the center and gate approaches traversable along deliberate routes.
2. **Make objective state visible:** identify whose flag is carried/dropped/at base, show the player's role in the capture run, and communicate gate/breach state without relying on color.
3. **Fix in-world readability:** limit nameplates to nearby/selected/relevant targets, prevent overlapping nameplates, distinguish the local player, and keep hit text from covering the player silhouette.
4. **Finish character combat basics:** add clear hurt, down/death, and recovery beats; ensure a target's HP/knockout state is legible even when several characters converge.
5. **Set a clear visual hierarchy:** battlefield first, player and threats second, objectives third, decorative detail last. Reduce grid contrast behind characters and labels.
6. **Make map collisions match art:** every visible wall/keep/central blocker must have an intentional, tested collision footprint; every collision must be visually explained.

## P1 - Strong gameplay feel

1. Give Warrior, Ranger, Tank, and Zombie distinct silhouettes, weapon poses, and directional read.
2. Give each supported skill distinct cast, travel/area, impact, and cooldown presentation.
3. Create enemy roles with different movement/attack patterns and matching silhouettes; use existing monster/boss sheets only when their behavior and art fit the battlefield.
4. Add objective approach cues, combat-zone warnings, faction territory markers, and minimap objective state.
5. Establish a responsive HUD layout at the supported canvas sizes; reserve the playfield's lower edge for gameplay and keep page-level actions from duplicating in-canvas controls.
6. Add consistent ground shadows and feet-centered depth sorting for characters, structures, props, projectiles, and effects.

## P2 - Finish polish

1. Add licensed footsteps, weapon, skill, hit, down, objective, and UI sounds with volume controls.
2. Add sparse, event-driven dust, debris, healing, and faction particles; avoid always-on noise.
3. Add subtle environmental motion to flags, torches, and ambient battlefield props only after performance and reduced-motion behavior are checked.
4. Connect match completion to clear result/reward/rematch presentation.
5. Validate color contrast, non-color faction indicators, keyboard/touch controls, and reduced motion.

## Art direction guardrails

- Keep the existing top-down pixel-art direction and palette; do not mix the existing sprites with unrelated realistic or vector art.
- Preserve `pixelArt`, `roundPixels`, and nearest-neighbor treatment.
- Normalize sprite sheet frame conventions and feet-centered anchors incrementally; avoid a wholesale asset replacement before P0 movement/readability is resolved.
- Use faction shape language as well as color: Dawn uses disciplined sun/sky motifs, Bloodmoon uses angular fortress/spike motifs, and Undead uses exposed bone, ragged shapes, and organic green accents.
- Treat the current art prototype as a source library, not proof that every listed asset is used in the live match. Check each asset's provenance and license before production use.

## Quality gate between phases

At each stage, capture the same battlefield at the same camera position and compare:

- player and threat readability at actual gameplay scale;
- route passability against the rendered map;
- objective visibility and comprehension without color-only cues;
- attack start, hit, and death feedback;
- HUD legibility while movement and combat continue;
- performance and reduced-motion behavior.

Do not advance a visual phase solely because TypeScript or the production build passes; verify the corresponding in-game quality change.
