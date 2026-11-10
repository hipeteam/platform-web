# Faction Survival Warfare - Character Design

## Current character presentation

The live scene uses class sprite sheets for Warrior, Ranger, and Tank, and a zombie walk sheet. The displayed character is scaled toward a 56-pixel visible height, with a faction/player ring, HP bar, shield/infection strips, and a nameplate. Facing is currently represented by horizontal flipping rather than full directional animation.

The art manifest has inconsistent native frame sizes:

| Class | Current sheet frames | Current in-match states |
|---|---|---|
| Warrior | Idle 8, run 8, attack 6; 200x200 frames. | Idle, run, attack. |
| Ranger | Idle 10, walk 10, attack 10; 32x32 frames. | Idle, run, attack. |
| Tank | Idle 1, walk 5, attack 5, shield 5; 32x32 frames. | Idle, run, attack; shield sheet is not selected by the current animation state machine. |
| Zombie | Walk 3; 32x64 frames. | One looping walk animation, including when not moving. |

No dedicated hurt or death animation is used by the in-match state machine. Downed units are primarily communicated through a text label/alpha change.

## Design goals

1. Read class silhouette before reading a nameplate.
2. Read faction from both shape and palette, not ring color alone.
3. Keep the feet/ground contact point stable across idle, movement, attack, hit, and death.
4. Keep a distinct facing read while allowing aim direction to remain independent from movement.
5. Make hits and skill casts visibly interrupt or change the character without hiding nearby targets.

## Character language

### Dawn Alliance

- Disciplined, defensive silhouette: clean plate shapes, upright posture, sun/sky motifs, compact banners.
- Warm gold accents paired with the current blue/sky base palette.
- Weapon and armor profiles should remain class-distinct: Warrior blade, Ranger bow/crossbow, Tank broad shield.

### Bloodmoon Order

- Angular, aggressive silhouette: dark armor masses, asymmetric shoulders, pointed trims, crescent/bloodmoon iconography.
- Use the current red palette as an accent, not the only distinction from Dawn.
- Preserve the same class role readability while changing faction-specific helmet, shoulder, and weapon details.

### Undead Horde

- Organic/bone silhouette: exposed ribs/bone, uneven limbs, torn cloth, hunched or forward-leaning posture.
- Use sickly green as a restrained infection cue; keep bone/cloth value contrast readable on dark terrain.
- Distinguish fast, heavy, and ranged undead by silhouette and action, not recolor alone.

## Class silhouettes

| Role | Silhouette and weapon | Read at gameplay scale |
|---|---|---|
| Warrior | Medium-wide torso, visible one-handed or two-handed blade, forward stance. | Clear weapon arc and strong melee anticipation. |
| Ranger | Narrow profile, bow/crossbow held clear of the body, lighter armor. | Aim/draw/release read without relying on a UI icon. |
| Tank | Broad shield/shoulder profile, lower center of gravity, heavier armor. | Guard stance and shield state visible from above. |
| Zombie | Irregular outline and forward lean; visibly different from human class silhouettes. | Pounce and scent-cast poses must remain identifiable among humans. |

## Animation matrix

| State | Current status | Target direction |
|---|---|---|
| Idle | Available for human classes; Zombie reuses walk. | 4-6 restrained frames at roughly 6-8 FPS; subtle stance/weapon motion. |
| Walk/run | Available for current human classes; Zombie has a short walk loop. | 6-8 frames, roughly 10-12 FPS; contact, pass, and recovery poses with consistent ground anchor. |
| Attack | Available for human classes; currently one generic state. | 4-6 frames around 14-16 FPS: anticipation, active frame, recovery; align weapon/effect with aim. |
| Skill cast | No separate general state in the in-match animation state machine. | Class-specific cast/guard/leap/draw poses tied to each skill's event timing. |
| Hit/knockback | No dedicated state found. | 2-3 readable frames and a short, controlled reaction; do not obscure subsequent targeting. |
| Death/downed | No dedicated death animation found. | 4-6 frame fall/settle or clear downed pose, followed by a readable revive/respawn state. |

## Technical art constraints

- Normalize sheet frame layout where new or reworked art is introduced; do not force a full asset remake as the first step.
- Use a feet-center anchor consistently (the current layout has per-class origin differences).
- Preserve pixel-art rendering and integer pixel placement.
- Keep silhouettes and important outlines distinct from grass, road, and central arena values.
- Layer characters by their ground Y position; keep rings, HP bars, and nameplates on predictable overlay layers.
- Keep asset provenance and license notices with any reused or newly generated art.

## Character quality gate

At normal gameplay zoom, confirm a player can distinguish all four roles, identify a class attack direction, see whether a target is hurt/downed, and track their own character when three or more units overlap. Verify with faction palettes in both light and dark environments and with color-vision-independent symbols/shapes.
